import { NextResponse } from 'next/server';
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

async function fetchPublicGoogleDocText(docId: string): Promise<{ ok: boolean; text?: string; reason?: string }> {
  try {
    const url = `https://docs.google.com/document/d/${docId}/export?format=txt`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('text/plain')) {
      return {
        ok: false,
        reason: 'Dokumen Google Docs bersifat privat / perlu akses publik ("Anyone with the link")',
      };
    }

    const text = await res.text();
    if (!text || text.trim().length < 20 || /<html|<body|accounts\.google\.com/i.test(text.slice(0, 300))) {
      return {
        ok: false,
        reason: 'Tidak dapat membaca isi teks Google Docs (pastikan akses diset ke Siapa saja yang memiliki link)',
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
    const rows: ImportedArticleRow[] = Array.isArray(body?.rows) ? body.rows : [];
    const defaultStatus: 'published' | 'draft' = body?.status === 'published' ? 'published' : 'draft';
    const fetchGoogleDocs: boolean = body?.fetchGoogleDocs !== false;

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada baris artikel yang valid untuk di-import.' },
        { status: 400 }
      );
    }

    const existingArticles = getArticles('all');
    const results: Array<{
      no: string;
      title: string;
      slug: string;
      status: 'imported' | 'updated' | 'error';
      docStatus: string;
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
          docStatus: 'Dilewati karena judul kosong',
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
          docStatus = 'Isi diambil otomatis dari Google Docs';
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
          docStatus = docRes.reason || 'Google Docs belum publik (kerangka dibuat)';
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
      }

      const existing = existingArticles.find((a) => a.slug === slug);
      const today = new Date().toISOString().split('T')[0];

      const customCover = parseImageCell(row.gambar);

      const saved = saveArticle({
        ...(existing ? { id: existing.id } : {}),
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
      });

      results.push({
        no: row.no || String(idx + 1),
        title: saved.title,
        slug: saved.slug,
        status: existing ? 'updated' : 'imported',
        docStatus,
        article: saved,
      });
    }

    const successCount = results.filter((r) => r.status !== 'error').length;

    return NextResponse.json({
      success: true,
      importedCount: successCount,
      results,
      message: `${successCount} artikel berhasil diproses.`,
    });
  } catch (error: any) {
    console.error('Import articles error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal mengimport artikel' },
      { status: 500 }
    );
  }
}
