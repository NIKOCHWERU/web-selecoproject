import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';
import { getSiteContent, saveSiteContent } from '@/lib/contentService';
import { getArticles, saveArticlesBatch } from '@/lib/articleService';
import { defaultSiteContent } from '@/data/defaultSiteContent';
import {
  exportSiteContentToExcelBuffer,
  parseSiteContentExcelBuffer,
} from '@/lib/siteContentExcel';

export const dynamic = 'force-dynamic';

const BACKUP_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'siteContentBackup.json');
const INITIAL_SNAPSHOT_PATH = path.join(process.cwd(), 'src', 'data', 'initialSiteContent.json');

export async function GET(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get('backupStatus') === 'true') {
      const hasInitialSnapshot = fs.existsSync(INITIAL_SNAPSHOT_PATH);
      if (!fs.existsSync(BACKUP_FILE_PATH)) {
        return NextResponse.json({
          success: true,
          hasBackup: false,
          hasInitialSnapshot,
        });
      }
      try {
        const raw = JSON.parse(fs.readFileSync(BACKUP_FILE_PATH, 'utf8'));
        return NextResponse.json({
          success: true,
          hasBackup: Boolean(raw?.content),
          backupTimestamp: raw?.timestamp || null,
          backupChangeCount: raw?.changeCount || 0,
          hasInitialSnapshot,
        });
      } catch {
        return NextResponse.json({
          success: true,
          hasBackup: false,
          hasInitialSnapshot,
        });
      }
    }

    const prefillAfter = searchParams.get('prefill') === 'after';
    const content = getSiteContent();
    const articles = getArticles('published');

    const buffer = await exportSiteContentToExcelBuffer(content, articles, {
      prefillAfter,
    });

    const dateTag = new Date().toISOString().split('T')[0];
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Isi_Web_SELECO_${dateTag}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Error exporting site content Excel:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Gagal mengekspor Excel konten website.' },
      { status: 500 }
    );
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

    const contentType = request.headers.get('content-type') || '';

    // Handle Undo Last Import or Reset to Initial Design
    if (contentType.includes('application/json')) {
      const body = await request.json();
      if (body?.action === 'undo') {
        if (!fs.existsSync(BACKUP_FILE_PATH)) {
          return NextResponse.json(
            { success: false, error: 'Tidak ada cadangan import yang tersedia.' },
            { status: 404 }
          );
        }

        const backup = JSON.parse(fs.readFileSync(BACKUP_FILE_PATH, 'utf8'));
        if (!backup?.content) {
          return NextResponse.json(
            { success: false, error: 'File cadangan tidak valid.' },
            { status: 400 }
          );
        }

        saveSiteContent(backup.content);
        if (Array.isArray(backup.articles) && backup.articles.length > 0) {
          saveArticlesBatch(backup.articles);
        }

        fs.unlinkSync(BACKUP_FILE_PATH);

        return NextResponse.json({
          success: true,
          message: 'Konten website berhasil dikembalikan ke kondisi sebelum perubahan terakhir.',
          content: backup.content,
        });
      }

      if (body?.action === 'resetToInitial') {
        const currentContent = getSiteContent();
        let initialContent = defaultSiteContent;
        if (fs.existsSync(INITIAL_SNAPSHOT_PATH)) {
          initialContent = JSON.parse(fs.readFileSync(INITIAL_SNAPSHOT_PATH, 'utf8'));
        }

        // Save pre-reset backup so admin can undo if clicked accidentally
        const backupPayload = {
          timestamp: new Date().toISOString(),
          changeCount: 0,
          content: currentContent,
          articles: [],
        };
        fs.writeFileSync(BACKUP_FILE_PATH, JSON.stringify(backupPayload, null, 2), 'utf8');

        const savedOk = saveSiteContent(initialContent);
        if (!savedOk) {
          return NextResponse.json(
            { success: false, error: 'Gagal memulihkan konten awal ke server.' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'Seluruh isi website berhasil dikembalikan seperti desain awal!',
          content: initialContent,
          hasBackup: true,
          backupTimestamp: backupPayload.timestamp,
          backupChangeCount: 0,
        });
      }

      return NextResponse.json({ success: false, error: 'Aksi tidak dikenali.' }, { status: 400 });
    }

    // Handle Multipart Excel Upload (preview or apply)
    const formData = await request.formData();
    const file = formData.get('file');
    const mode = String(formData.get('mode') || 'preview');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'File Excel (.xlsx) wajib dipilih.' },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      return NextResponse.json(
        { success: false, error: 'Format file harus .xlsx (Excel Workbook).' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const currentContent = getSiteContent();
    const publishedArticles = getArticles('published');

    const saveImages = mode === 'apply';
    const parsed = await parseSiteContentExcelBuffer(
      arrayBuffer,
      currentContent,
      publishedArticles,
      saveImages
    );

    if (mode === 'preview') {
      return NextResponse.json({
        success: true,
        preview: true,
        changes: parsed.changes,
        totalRowsScanned: parsed.totalRowsScanned,
        skippedUnchanged: parsed.skippedUnchanged,
        articlesModified: parsed.articlesModified,
      });
    }

    // Save pre-import backup
    const backupPayload = {
      timestamp: new Date().toISOString(),
      changeCount: parsed.changes.length,
      content: currentContent,
      articles: parsed.articlesModified ? publishedArticles.slice(0, 3) : [],
    };
    fs.writeFileSync(BACKUP_FILE_PATH, JSON.stringify(backupPayload, null, 2), 'utf8');

    const savedOk = saveSiteContent(parsed.updatedContent);
    if (!savedOk) {
      return NextResponse.json(
        { success: false, error: 'Gagal menyimpan pembaruan konten ke server.' },
        { status: 500 }
      );
    }

    if (parsed.articlesModified && parsed.updatedArticles.length > 0) {
      saveArticlesBatch(parsed.updatedArticles.slice(0, 3));
    }

    return NextResponse.json({
      success: true,
      message: `Berhasil memperbarui ${parsed.changes.length} item konten website dari Excel!`,
      changes: parsed.changes,
      totalRowsScanned: parsed.totalRowsScanned,
      skippedUnchanged: parsed.skippedUnchanged,
      articlesModified: parsed.articlesModified,
      content: parsed.updatedContent,
      hasBackup: true,
      backupTimestamp: backupPayload.timestamp,
      backupChangeCount: backupPayload.changeCount,
    });
  } catch (error: any) {
    console.error('Error importing site content Excel:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Gagal membaca atau memproses file Excel.' },
      { status: 500 }
    );
  }
}
