import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { verifyAdminRequest } from '@/lib/authService';
import { getArticles } from '@/lib/articleService';
import {
  ImportedArticleRow,
  cleanArticleTitle,
  parseArtikelCell,
  parseImageCell,
  unwrapGoogleUrl,
} from '@/lib/articleImportParser';

export const dynamic = 'force-dynamic';

function extractCellTextAndLink(cell: ExcelJS.Cell): { text: string; hyperlink?: string } {
  const val: any = cell.value;
  let text = '';
  let hyperlink = cell.hyperlink ? unwrapGoogleUrl(String(cell.hyperlink)) : undefined;

  if (val === null || val === undefined) {
    text = '';
  } else if (typeof val === 'object') {
    if ('hyperlink' in val && val.hyperlink) {
      hyperlink = unwrapGoogleUrl(String(val.hyperlink));
      text = String(val.text ?? val.result ?? '').trim();
    } else if ('richText' in val && Array.isArray(val.richText)) {
      text = val.richText.map((rt: any) => rt.text || '').join('').trim();
    } else if ('result' in val && val.result !== undefined && val.result !== null && String(val.result).trim()) {
      text = String(val.result).trim();
    } else if ('formula' in val && val.formula) {
      text = `=${String(val.formula).trim()}`;
    } else if ('text' in val && val.text !== undefined) {
      text = String(val.text).trim();
    } else {
      text = String(cell.text || '').trim();
    }
  } else {
    text = String(val).trim();
  }

  return { text, hyperlink };
}

export async function GET(request: Request) {
  try {
    if (!verifyAdminRequest(request)) {
      return NextResponse.json(
        { success: false, error: 'Akses ditolak: Autentikasi admin diperlukan.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || 'export';

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SELECO Project';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(mode === 'template' ? 'Template Artikel' : 'Daftar Artikel SELECO');

    if (mode === 'template') {
      sheet.columns = [
        { header: 'NO', key: 'no', width: 6 },
        { header: 'TARGET PEMASARAN', key: 'target', width: 40 },
        { header: 'BIDANG', key: 'bidang', width: 18 },
        { header: 'BERWENANG', key: 'berwenang', width: 18 },
        { header: 'JASA YANG DITAWARKAN', key: 'jasa', width: 45 },
        { header: 'ARTIKEL', key: 'artikel', width: 48 },
        { header: 'GAMBAR', key: 'gambar', width: 40 },
      ];

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A1420' } };

      const row = sheet.addRow({
        no: 1,
        target: 'Developer properti, perusahaan pemegang HGB, investor properti, pemilik ruko',
        bidang: 'Pertanahan',
        berwenang: 'Seleco Project',
        jasa: 'Konsultasi status tanah HGB, pemeriksaan masa berlaku HGB, pendampingan perpanjangan HGB',
        artikel: {
          text: '1. BENARKAH SAAT HGB HABIS, TANAH LANGSUNG JADI MILIK NEGARA?',
          hyperlink: 'https://docs.google.com/document/d/1FoFTFe8cElu_W9iewW32y1s9W2pKrEwPCTdS29DD5rg/edit',
        },
        gambar: 'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80',
      });
      row.getCell('artikel').font = { color: { argb: 'FF1D4ED8' }, underline: true };

      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(Buffer.from(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': 'attachment; filename="template-artikel-seleco.xlsx"',
        },
      });
    }

    // Export mode: export all articles into Excel table
    const articles = getArticles('all');
    const domain = process.env.NEXT_PUBLIC_DOMAIN || 'selecoproject.com';

    sheet.columns = [
      { header: 'NO', key: 'no', width: 6 },
      { header: 'TARGET PEMASARAN', key: 'target', width: 34 },
      { header: 'BIDANG', key: 'bidang', width: 20 },
      { header: 'BERWENANG', key: 'berwenang', width: 20 },
      { header: 'JASA YANG DITAWARKAN', key: 'jasa', width: 42 },
      { header: 'ARTIKEL', key: 'artikel', width: 48 },
      { header: 'GAMBAR', key: 'gambar', width: 42 },
      { header: 'STATUS', key: 'status', width: 12 },
      { header: 'TANGGAL', key: 'tanggal', width: 14 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A1420' } };

    articles.forEach((art, idx) => {
      const calloutTarget = art.blocks?.find(
        (b) => b.type === 'callout' && /relevan/i.test(b.content?.title || '')
      )?.content?.text;

      const jasaBlock = art.blocks?.find(
        (b) => b.type === 'list' && Array.isArray(b.content?.items)
      )?.content?.items;

      const added = sheet.addRow({
        no: idx + 1,
        target: calloutTarget || (art.tags || []).slice(-2).join(', '),
        bidang: art.category || '',
        berwenang: art.author || 'Seleco Project',
        jasa: jasaBlock ? jasaBlock.join(', ') : (art.tags || []).join(', '),
        artikel: {
          text: `${idx + 1}. ${art.title}`,
          hyperlink: `https://${domain}/insight/${art.slug}`,
        },
        gambar: art.coverImage?.startsWith('data:') ? '(Foto Upload)' : art.coverImage || '',
        status: art.status === 'published' ? 'Terbit' : 'Draft',
        tanggal: art.publishedAt || '',
      });
      added.getCell('artikel').font = { color: { argb: 'FF1D4ED8' }, underline: true };
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="tabel-artikel-seleco.xlsx"',
      },
    });
  } catch (error: any) {
    console.error('Excel GET error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal membuat file Excel' },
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

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ success: false, error: 'File Excel tidak ditemukan.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    // Find the worksheet that contains the article table headers (supports multi-sheet workbooks)
    let worksheet = workbook.worksheets[0];
    let headerRowIndex = -1;
    let colMap: Record<string, number> = {};

    const inspectSheet = (ws: ExcelJS.Worksheet) => {
      let foundHeaderRow = -1;
      const foundColMap: Record<string, number> = {};
      ws.eachRow((row, rowNumber) => {
        if (foundHeaderRow !== -1 || rowNumber > 15) return;
        const cellTexts: Record<number, string> = {};
        row.eachCell((cell, colNumber) => {
          const { text } = extractCellTextAndLink(cell);
          cellTexts[colNumber] = text.toUpperCase();
        });

        const allText = Object.values(cellTexts).join(' ');
        if (
          allText.includes('ARTIKEL') ||
          allText.includes('TARGET PEMASARAN') ||
          (allText.includes('BIDANG') && allText.includes('JASA'))
        ) {
          foundHeaderRow = rowNumber;
          for (const [colStr, txt] of Object.entries(cellTexts)) {
            const colNum = Number(colStr);
            if (txt === 'NO' || txt.startsWith('NO.')) foundColMap.no = colNum;
            else if (txt.includes('TARGET')) foundColMap.target = colNum;
            else if (txt.includes('BIDANG') || txt.includes('KATEGORI')) foundColMap.bidang = colNum;
            else if (txt.includes('BERWENANG') || txt.includes('PENULIS')) foundColMap.berwenang = colNum;
            else if (txt.includes('JASA')) foundColMap.jasa = colNum;
            else if (txt.includes('ARTIKEL') || txt.includes('JUDUL')) foundColMap.artikel = colNum;
            else if (txt.includes('GAMBAR') || txt.includes('FOTO') || txt.includes('IMAGE')) foundColMap.gambar = colNum;
            else if (txt.includes('ISI') || txt.includes('KONTEN')) foundColMap.isi = colNum;
          }
        }
      });
      return { foundHeaderRow, foundColMap };
    };

    for (const ws of workbook.worksheets) {
      const { foundHeaderRow, foundColMap } = inspectSheet(ws);
      if (foundHeaderRow !== -1 && (foundColMap.artikel || foundColMap.bidang)) {
        worksheet = ws;
        headerRowIndex = foundHeaderRow;
        colMap = foundColMap;
        break;
      }
    }

    if (!worksheet) {
      return NextResponse.json({ success: false, error: 'Sheet Excel kosong.' }, { status: 400 });
    }

    // Map any embedded images placed inside the GAMBAR column (0-indexed row & col in ExcelJS)
    const embeddedByRow = new Map<number, string>();
    const gambarColIdx = colMap.gambar || 7;
    try {
      const sheetImages = typeof worksheet.getImages === 'function' ? worksheet.getImages() : [];
      if (sheetImages.length > 0) {
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        for (const imgRef of sheetImages) {
          const tl = (imgRef.range as any)?.tl;
          if (!tl) continue;
          const imgRowNum = Math.round(tl.nativeRow ?? tl.row ?? -1) + 1;
          const imgColNum = Math.round(tl.nativeCol ?? tl.col ?? -1) + 1;
          if (imgRowNum <= headerRowIndex || imgColNum !== gambarColIdx) continue;
          const media = workbook.getImage(Number(imgRef.imageId));
          if (!media || !media.buffer) continue;
          const ext = (media.extension || 'png').replace(/[^a-z0-9]/gi, '') || 'png';
          const filename = `excel-cover-${Date.now()}-${imgRowNum}.${ext}`;
          fs.writeFileSync(path.join(uploadDir, filename), Buffer.from(media.buffer as ArrayBuffer));
          embeddedByRow.set(imgRowNum, `/uploads/${filename}`);
        }
      }
    } catch (imgErr) {
      console.warn('Could not extract embedded Excel images:', imgErr);
    }

    const parsedRows: ImportedArticleRow[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (headerRowIndex !== -1 && rowNumber <= headerRowIndex) return;

      const getCol = (idx: number) => {
        const cell = row.getCell(idx);
        return extractCellTextAndLink(cell);
      };

      const noCell = getCol(colMap.no || 1);
      const targetCell = getCol(colMap.target || 2);
      const bidangCell = getCol(colMap.bidang || 3);
      const berwenangCell = getCol(colMap.berwenang || 4);
      const jasaCell = getCol(colMap.jasa || 5);
      const artikelCell = getCol(colMap.artikel || 6);
      const gambarCell = getCol(gambarColIdx);
      const isiCell = colMap.isi ? getCol(colMap.isi) : { text: '', hyperlink: undefined };

      const parsedArt = artikelCell.hyperlink
        ? {
            title: cleanArticleTitle(artikelCell.text) || 'Artikel SELECO',
            url: artikelCell.hyperlink,
          }
        : parseArtikelCell(artikelCell.text);

      if (!parsedArt.title && !parsedArt.url) return;

      const rawImg = gambarCell.hyperlink || gambarCell.text;
      const gambar = parseImageCell(rawImg) || embeddedByRow.get(rowNumber) || undefined;

      parsedRows.push({
        no: noCell.text || String(parsedRows.length + 1),
        targetPemasaran: targetCell.text,
        bidang: bidangCell.text || 'Umum',
        berwenang: berwenangCell.text || 'Seleco Project',
        jasaDitawarkan: jasaCell.text,
        artikelTitle: parsedArt.title,
        artikelUrl: parsedArt.url,
        gambar,
        artikelBody: isiCell.text || undefined,
      });
    });

    if (parsedRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Tidak ada baris artikel yang terdeteksi di file Excel. Pastikan terdapat kolom ARTIKEL.',
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      rows: parsedRows,
      message: `${parsedRows.length} baris berhasil dibaca dari file Excel.`,
    });
  } catch (error: any) {
    console.error('Excel POST parse error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal membaca file Excel (.xlsx)' },
      { status: 500 }
    );
  }
}
