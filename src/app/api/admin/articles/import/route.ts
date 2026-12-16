import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';
import { getArticles, saveArticle } from '@/lib/articleService';
import {
  ImportedArticleRow,
  cleanArticleTitle,
  convertPlainTextToBlocks,
  extractGoogleDocId,
  getCoverImageByCategory,
  parseImageCell,
  toSlug,
} from '@/lib/articleImportParser';
import { Article, GutenbergBlock } from '@/types/article';

export const dynamic = 'force-dynamic';

const articlesFilePath = path.join(process.cwd(), 'src', 'data', 'articles.json');
const backupFilePath = path.join(process.cwd(), 'src', 'data', 'articlesImportBackup.json');

function savePreImportBackup(importedCount: number) {
  try {
    const current = fs.existsSync(articlesFilePath)
      ? JSON.parse(fs.readFileSync(articlesFilePath, 'utf8'))
      : [];
    fs.writeFileSync(
      backupFilePath,
      JSON.stringify(
        {
          createdAt: new Date().toISOString(),
          importedCount,
          articles: current,
        },
        null,
        2
      ),
      'utf8'
    );
  } catch (err) {
    console.error('Failed to write import backup:', err);
  }
}

async function fetchPublicGoogleDocText(
  docId: string
): Promise<{ ok: boolean; text?: string; reason?: string }> {
  try {
    const url = `https://docs.google.com/document/d/${docId}/export?format=txt`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/plain,text/html,*/*;q=0.8',
      },
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        reason: `Google Docs terkunci (HTTP ${res.status}): ubah Share ke "Anyone with the link"`,
      };
    }

    if (!res.ok || !contentType.includes('text/plain')) {
      return {
        ok: false,
        reason: `Google Docs belum publik (HTTP ${res.status}): ubah Share ke "Siapa saja yang memiliki link"`,
      };
    }

    const text = await res.text();
    if (!text || text.trim().length < 20 || /<html|<body|accounts\.google\.com/i.test(text.slice(0, 300))) {
      return {
        ok: false,
        reason: 'Isi Google Docs tidak bisa dibaca (periksa pengaturan berbagi dokumen)',
      };
    }

    return { ok: true, text };
  } catch (err: any) {
    return { ok: false, reason: err?.message || 'Gagal menghubungi Google Docs' };
  }
}

export async function POST(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const dryRun: boolean = Boolean(body?.dryRun);
    const stagedArticles: Partial<Article>[] | null = Array.isArray(body?.articles) ? body.articles : null;
    const rows: ImportedArticleRow[] = Array.isArray(body?.rows) ? body.rows : [];
    const defaultStatus: 'published' | 'draft' = body?.status === 'published' ? 'published' : 'draft';
    const fetchGoogleDocs: boolean = body?.fetchGoogleDocs !== false;

    const existingArticles = getArticles('all');

    // Mode A: Commit pre-staged articles ("Simpan Semua Perubahan")
    if (!dryRun && stagedArticles && stagedArticles.length > 0) {
      savePreImportBackup(stagedArticles.length);
      const savedList: Article[] = [];
      for (const art of stagedArticles) {
        const saved = saveArticle({
          ...art,
          status: body?.status === 'published' || body?.status === 'draft' ? body.status : art.status || 'draft',
        });
        savedList.push(saved);
      }
      return NextResponse.json({
        success: true,
        importedCount: savedList.length,
        canUndo: true,
        articles: savedList,
        message: `${savedList.length} artikel berhasil disimpan.`,
      });
    }

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada baris artikel yang valid untuk di-import.' },
        { status: 400 }
      );
    }

    if (!dryRun) {
      savePreImportBackup(rows.length);
    }

    const results: Array<{
      no: string;
      title: string;
      slug: string;
      status: 'imported' | 'updated' | 'error';
      docOk: boolean;
      docStatus: string;
      blockCount: number;
      article?: Article;
      error?: string;
    }> = [];

    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx];
      const title = cleanArticleTitle(row.artikelTitle || '');
      if (!title) {
        results.push({
          no: row.no || String(idx + 1),
          title: '(Tanpa Judul)',
          slug: '',
          status: 'error',
          docOk: false,
          docStatus: 'Dilewati karena judul kosong',
          blockCount: 0,
          error: 'Judul artikel kosong',
        });
        continue;
      }

      const slug = toSlug(title) || `artikel-${Date.now()}-${idx + 1}`;
      const bidang = (row.bidang || 'Pertanahan').trim();
      const berwenang = (row.berwenang || 'Seleco Project').trim();
      const jasaList = (row.jasaDitawarkan || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const targetList = (row.targetPemasaran || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const tags = Array.from(new Set([bidang, ...jasaList.slice(0, 4), ...targetList.slice(0, 2)])).slice(0, 6);

      let blocks: GutenbergBlock[] = [];
      let excerpt = '';
      let readTime = '3 Menit Baca';
      let docOk = false;
      let docStatus = 'Kerangka artikel dibuat';

      const docId = extractGoogleDocId(row.artikelUrl);

      if (row.artikelBody && row.artikelBody.trim().length > 30) {
        const parsed = convertPlainTextToBlocks(row.artikelBody, title, {
          targetPemasaran: row.targetPemasaran,
          jasaDitawarkan: row.jasaDitawarkan,
          bidang,
        });
        blocks = parsed.blocks;
        excerpt = parsed.excerpt;
        readTime = parsed.readTime;
        docOk = true;
        docStatus = 'Isi diambil dari kolom naskah';
      } else if (fetchGoogleDocs && docId) {
        const docRes = await fetchPublicGoogleDocText(docId);
        if (docRes.ok && docRes.text) {
          const parsed = convertPlainTextToBlocks(docRes.text, title, {
            targetPemasaran: row.targetPemasaran,
            jasaDitawarkan: row.jasaDitawarkan,
            bidang,
          });
          blocks = parsed.blocks;
          excerpt = parsed.excerpt;
          readTime = parsed.readTime;
          docOk = true;
          docStatus = `Isi Google Docs terambil (${blocks.length} blok)`;
        } else {
          const fallbackBody = [
            `Pendahuluan`,
            `Artikel ini membahas ${title.toLowerCase()} untuk mendukung kepastian hukum dan pengelolaan aspek ${bidang.toLowerCase()}.`,
          ].join('\n');
          const parsed = convertPlainTextToBlocks(fallbackBody, title, {
            targetPemasaran: row.targetPemasaran,
            jasaDitawarkan: row.jasaDitawarkan,
            bidang,
          });
          blocks = parsed.blocks;
          excerpt = row.jasaDitawarkan
            ? `Panduan ${bidang}: ${row.jasaDitawarkan.slice(0, 150)}`
            : parsed.excerpt;
          docOk = false;
          docStatus = docRes.reason || 'Google Docs tidak terbaca (kerangka dibuat)';
        }
      } else {
        const fallbackBody = [
          `Ringkasan Pembahasan`,
          `Artikel ini membahas ${title.toLowerCase()} dalam lingkup layanan ${bidang}.`,
        ].join('\n');
        const parsed = convertPlainTextToBlocks(fallbackBody, title, {
          targetPemasaran: row.targetPemasaran,
          jasaDitawarkan: row.jasaDitawarkan,
          bidang,
        });
        blocks = parsed.blocks;
        excerpt = row.jasaDitawarkan
          ? `Panduan ${bidang}: ${row.jasaDitawarkan.slice(0, 150)}`
          : parsed.excerpt;
        docStatus = row.artikelUrl
          ? 'Link bukan format Google Docs (kerangka dibuat)'
          : 'Tanpa link Google Docs (kerangka dibuat)';
      }

      const existing = existingArticles.find((a) => a.slug === slug);
      const today = new Date().toISOString().split('T')[0];
      const customCover = parseImageCell(row.gambar);
      const nowIso = new Date().toISOString();

      const preparedArticle: Article = {
        id: existing ? existing.id : `art-${Date.now()}-${idx}`,
        slug,
        title,
        excerpt,
        coverImage: customCover || existing?.coverImage || getCoverImageByCategory(bidang),
        category: bidang,
        tags,
        author: berwenang,
        authorRole: `Konsultan ${bidang}`,
        publishedAt: existing?.publishedAt || today,
        readTime,
        status: defaultStatus,
        featured: existing?.featured ?? false,
        metaTitle: `${title} | SELECO`,
        metaDescription: excerpt,
        focusKeyword: tags[0] || bidang,
        blocks,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      const finalArticle = dryRun ? preparedArticle : saveArticle(preparedArticle);

      results.push({
        no: row.no || String(idx + 1),
        title: finalArticle.title,
        slug: finalArticle.slug,
        status: existing ? 'updated' : 'imported',
        docOk,
        docStatus,
        blockCount: finalArticle.blocks.length,
        article: finalArticle,
      });
    }

    const successCount = results.filter((r) => r.status !== 'error').length;

    return NextResponse.json({
      success: true,
      dryRun,
      canUndo: !dryRun,
      importedCount: successCount,
      results,
      message: dryRun
        ? `${successCount} artikel berhasil diproses untuk pratinjau. Klik "Simpan Semua Perubahan" untuk menyimpan.`
        : `${successCount} artikel berhasil disimpan.`,
    });
  } catch (error: any) {
    console.error('Import articles error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal mengimport artikel' },
      { status: 500 }
    );
  }
}
