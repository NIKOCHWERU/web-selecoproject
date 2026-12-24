import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { verifyAdminRequest } from '@/lib/authService';

export const dynamic = 'force-dynamic';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg']);
const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const VIDEO_EXTENSIONS = new Set(['.mp4', '.webm', '.mov']);
const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada file yang diunggah.' },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    const mimeType = (file.type || '').toLowerCase();

    const isImage = IMAGE_EXTENSIONS.has(ext) && (!mimeType || IMAGE_MIME_TYPES.has(mimeType));
    const isVideo = VIDEO_EXTENSIONS.has(ext) && (!mimeType || VIDEO_MIME_TYPES.has(mimeType));

    if (!isImage && !isVideo) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Format file tidak didukung. Gunakan gambar (.jpg, .png, .webp, .gif, .svg) atau video (.mp4, .webm, .mov).',
        },
        { status: 400 }
      );
    }

    if (isImage && file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'Ukuran gambar maksimal 5MB.' },
        { status: 400 }
      );
    }

    if (isVideo && file.size > MAX_VIDEO_SIZE) {
      return NextResponse.json(
        { success: false, error: 'Ukuran video maksimal 50MB.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const cleanBaseName = path.basename(file.name, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${cleanBaseName}_${Date.now()}${ext}`;
    const filePath = path.join(uploadsDir, filename);

    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/uploads/${filename}`;
    const mediaType = isVideo ? 'video' : 'image';

    return NextResponse.json({
      success: true,
      url: publicUrl,
      localUrl: publicUrl,
      filename,
      originalName: file.name,
      mediaType,
      size: file.size,
      format: ext.replace('.', '').toUpperCase(),
      uploadedAt: new Date().toISOString(),
      message: isVideo ? 'Video berhasil diunggah!' : 'Gambar berhasil diunggah!',
    });
  } catch (error: any) {
    console.error('Error in upload route:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal mengunggah file media.' },
      { status: 500 }
    );
  }
}
