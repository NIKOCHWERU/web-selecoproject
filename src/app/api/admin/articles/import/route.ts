import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';
import { getArticles, saveArticlesBatch } from '@/lib/articleService';
import {
  ImportedArticleRow,
  buildTagsFromReference,
  cleanArticleTitle,
  convertPlainTextToBlocks,
  extractGoogleDocId,
  getCoverImageByCategory,
  normalizeExtractedTitle,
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
      signal: AbortSignal.timeout(12000),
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
      if (!body?.skipBackup) {
        savePreImportBackup(Number(body?.totalCount) || stagedArticles.length);
      }
      const normalizedStatus =
        body?.status === 'published' || body?.status === 'draft' ? body.status : undefined;
      const toSave = stagedArticles.map((art) => ({
        ...art,
        status: normalizedStatus || art.status || 'draft',
      }));
      const savedList = saveArticlesBatch(toSave);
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

    type ImportResultRow = {
      no: string;
      title: string;
      slug: string;
      status: 'imported' | 'updated' | 'error';
      docOk: boolean;
      docStatus: string;
      blockCount: number;
      article?: Article;
      error?: string;
    };

    const prepareRow = async (
      row: ImportedArticleRow,
      idx: number
    ): Promise<{ result: ImportResultRow; preparedArticle?: Article }> => {
      const rowTitle = cleanArticleTitle(row.artikelTitle || '');
      const docId = extractGoogleDocId(row.artikelUrl);

      if (!rowTitle && !docId && !(row.artikelBody && row.artikelBody.trim().length > 30)) {
        return {
          result: {
            no: row.no || String(idx + 1),
            title: '(Tanpa Judul)',
            slug: '',
            status: 'error',
            docOk: false,
            docStatus: 'Dilewati karena judul & link Google Docs kosong',
            blockCount: 0,
            error: 'Judul artikel kosong',
          },
        };
      }

      const bidang = (row.bidang || 'Pertanahan').trim();
      const berwenang = (row.berwenang || 'Seleco Project').trim();
      const tags = buildTagsFromReference(bidang, row.jasaDitawarkan, row.targetPemasaran);

      let finalTitle = normalizeExtractedTitle(rowTitle) || 'Artikel Konsultasi SELECO';
      let blocks: GutenbergBlock[] = [];
      let excerpt = '';
      let readTime = '3 Menit Baca';
      let docOk = false;
      let docStatus = 'Kerangka artikel dibuat';

      if (row.artikelBody && row.artikelBody.trim().length > 30) {
        const parsed = convertPlainTextToBlocks(row.artikelBody, rowTitle);
        finalTitle = parsed.extractedTitle || finalTitle;
        blocks = parsed.blocks;
        excerpt = parsed.excerpt;
        readTime = parsed.readTime;
        docOk = true;
        docStatus = `Judul & isi diambil dari naskah (${blocks.length} blok)`;
      } else if (fetchGoogleDocs && docId) {
        const docRes = await fetchPublicGoogleDocText(docId);
        if (docRes.ok && docRes.text) {
          const parsed = convertPlainTextToBlocks(docRes.text, rowTitle);
          finalTitle = parsed.extractedTitle || finalTitle;
          blocks = parsed.blocks;
          excerpt = parsed.excerpt;
          readTime = parsed.readTime;
          docOk = true;
          docStatus = `Judul & isi Google Docs terambil (${blocks.length} blok)`;
        } else {
          const fallbackBody = [
            'Pendahuluan',
            `Artikel ini membahas ${finalTitle.toLowerCase()} dalam cakupan layanan ${bidang.toLowerCase()}.`,
          ].join('\n');
          const parsed = convertPlainTextToBlocks(fallbackBody, finalTitle);
          blocks = parsed.blocks;
          excerpt = row.jasaDitawarkan
            ? `Panduan ${bidang}: ${row.jasaDitawarkan.slice(0, 150)}`
            : parsed.excerpt;
          docOk = false;
          docStatus = docRes.reason || 'Google Docs tidak terbaca (kerangka dibuat)';
        }
      } else {
        const fallbackBody = [
          'Ringkasan Pembahasan',
          `Artikel ini membahas ${finalTitle.toLowerCase()} dalam lingkup layanan ${bidang}.`,
        ].join('\n');
        const parsed = convertPlainTextToBlocks(fallbackBody, finalTitle);
        blocks = parsed.blocks;
        excerpt = row.jasaDitawarkan
          ? `Panduan ${bidang}: ${row.jasaDitawarkan.slice(0, 150)}`
          : parsed.excerpt;
        docStatus = row.artikelUrl
          ? 'Link bukan format Google Docs (kerangka dibuat)'
          : 'Tanpa link Google Docs (kerangka dibuat)';
      }

      const slug = toSlug(finalTitle) || `artikel-${Date.now()}-${idx + 1}`;
      const existing = existingArticles.find((a) => a.slug === slug);
      const today = new Date().toISOString().split('T')[0];
      const customCover = parseImageCell(row.gambar);
      const nowIso = new Date().toISOString();

      const preparedArticle: Article = {
        id: existing ? existing.id : `art-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        slug,
        title: finalTitle,
        excerpt,
        coverImage: customCover || existing?.coverImage || getCoverImageByCategory(bidang, finalTitle),
        category: bidang,
        tags,
        author: berwenang,
        authorRole: `Konsultan ${bidang}`,
        publishedAt: existing?.publishedAt || today,
        readTime,
        status: defaultStatus,
        featured: existing?.featured ?? false,
        metaTitle: `${finalTitle} | SELECO`,
        metaDescription: excerpt,
        focusKeyword: tags[1] || tags[0] || bidang,
        blocks,
        createdAt: existing?.createdAt || nowIso,
        updatedAt: nowIso,
      };

      return {
        preparedArticle,
        result: {
          no: row.no || String(idx + 1),
          title: preparedArticle.title,
          slug: preparedArticle.slug,
          status: existing ? 'updated' : 'imported',
          docOk,
          docStatus,
          blockCount: preparedArticle.blocks.length,
          article: preparedArticle,
        },
      };
    };

    // Process rows in concurrent batches of 8 so large Excel sheets import quickly
    const CONCURRENCY = 8;
    const processed: Array<{ result: ImportResultRow; preparedArticle?: Article }> = new Array(rows.length);
    for (let start = 0; start < rows.length; start += CONCURRENCY) {
      const batch = rows.slice(start, start + CONCURRENCY);
      const batchOut = await Promise.all(
        batch.map((row, offset) => prepareRow(row, start + offset))
      );
      batchOut.forEach((item, offset) => {
        processed[start + offset] = item;
      });
    }

    let results: ImportResultRow[] = [];
    if (!dryRun) {
      const toSave = processed.map((p) => p.preparedArticle).filter((a): a is Article => Boolean(a));
      const savedList = saveArticlesBatch(toSave);
      const savedBySlug = new Map(savedList.map((a) => [a.slug, a]));
      results = processed.map((item) =>
        item.preparedArticle
          ? { ...item.result, article: savedBySlug.get(item.preparedArticle.slug) || item.preparedArticle }
          : item.result
      );
    } else {
      results = processed.map((item) => item.result);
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
