import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';

export const dynamic = 'force-dynamic';

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video';
  format: string;
  size: number;
  uploadedAt: string;
  source: 'uploads' | 'system';
}

function collectMediaFromDir(
  dirPath: string,
  urlPrefix: string,
  source: 'uploads' | 'system',
  allowedNames?: Set<string>
): MediaItem[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const items: MediaItem[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (allowedNames && !allowedNames.has(entry.name)) continue;

    const ext = path.extname(entry.name).toLowerCase();
    const isVideo = VIDEO_EXTS.has(ext);
    const isImage = IMAGE_EXTS.has(ext);
    if (!isVideo && !isImage) continue;

    const fullPath = path.join(dirPath, entry.name);
    const stat = fs.statSync(fullPath);

    items.push({
      id: `${source}:${entry.name}`,
      name: entry.name,
      url: `${urlPrefix}${entry.name}`,
      type: isVideo ? 'video' : 'image',
      format: ext.replace('.', '').toUpperCase(),
      size: stat.size,
      uploadedAt: stat.mtime.toISOString(),
      source,
    });
  }

  return items;
}

export async function GET(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    const publicDir = path.join(process.cwd(), 'public');

    const uploadedItems = collectMediaFromDir(uploadsDir, '/uploads/', 'uploads').sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
    );

    const systemAllowed = new Set(['bg_hero.mp4', 'logo-seleco.png', 'logo-icon.png']);
    const systemItems = collectMediaFromDir(publicDir, '/', 'system', systemAllowed);

    return NextResponse.json({
      success: true,
      items: [...uploadedItems, ...systemItems],
    });
  } catch (error: any) {
    console.error('Error listing media:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal memuat daftar media.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const rawName = String(body?.name || '');
    const safeName = path.basename(rawName);

    if (!safeName || safeName !== rawName) {
      return NextResponse.json({ success: false, error: 'Nama file tidak valid.' }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), 'public', 'uploads', safeName);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json(
        { success: false, error: 'File tidak ditemukan di perpustakaan unggahan.' },
        { status: 404 }
      );
    }

    fs.unlinkSync(filePath);
    return NextResponse.json({ success: true, message: 'Media berhasil dihapus.' });
  } catch (error: any) {
    console.error('Error deleting media:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal menghapus media.' },
      { status: 500 }
    );
  }
}
