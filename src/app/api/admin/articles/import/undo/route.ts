import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';

export const dynamic = 'force-dynamic';

const articlesFilePath = path.join(process.cwd(), 'src', 'data', 'articles.json');
const backupFilePath = path.join(process.cwd(), 'src', 'data', 'articlesImportBackup.json');

export async function GET(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (!fs.existsSync(backupFilePath)) {
      return NextResponse.json({ success: true, canUndo: false });
    }

    const raw = JSON.parse(fs.readFileSync(backupFilePath, 'utf8'));
    return NextResponse.json({
      success: true,
      canUndo: true,
      createdAt: raw.createdAt,
      importedCount: raw.importedCount || 0,
      previousCount: Array.isArray(raw.articles) ? raw.articles.length : 0,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 });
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

    if (!fs.existsSync(backupFilePath)) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada data import terakhir yang dapat dibatalkan.' },
        { status: 404 }
      );
    }

    const backupData = JSON.parse(fs.readFileSync(backupFilePath, 'utf8'));
    if (!Array.isArray(backupData.articles)) {
      return NextResponse.json({ success: false, error: 'File backup tidak valid.' }, { status: 400 });
    }

    fs.writeFileSync(articlesFilePath, JSON.stringify(backupData.articles, null, 2), 'utf8');
    fs.unlinkSync(backupFilePath);

    return NextResponse.json({
      success: true,
      restoredCount: backupData.articles.length,
      message: 'Import terakhir berhasil dibatalkan (Undo). Data artikel dikembalikan seperti semula.',
    });
  } catch (error: any) {
    console.error('Undo import error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal membatalkan import' },
      { status: 500 }
    );
  }
}
