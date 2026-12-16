import { GutenbergBlock } from '@/types/article';

export interface ImportedArticleRow {
  no?: string;
  targetPemasaran: string;
  bidang: string;
  berwenang: string;
  jasaDitawarkan: string;
  artikelTitle: string;
  artikelUrl?: string;
  gambar?: string;
  artikelBody?: string;
}

export function unwrapGoogleUrl(rawUrl: string): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  try {
    if (url.includes('google.com/url')) {
      const parsed = new URL(url);
      const q = parsed.searchParams.get('q') || parsed.searchParams.get('url');
      if (q && q.startsWith('http')) return q.trim();
    }
  } catch {
    // ignore invalid URL
  }
  return url;
}

export function cleanArticleTitle(raw: string): string {
  if (!raw) return '';
  let t = raw.replace(/\s+/g, ' ').trim();
  // Extract from Markdown link [Title](url) if passed raw
  const mdMatch = t.match(/^\[([^\]]+)\]\((https?:\/\/[^\)]+)\)$/);
  if (mdMatch) {
    t = mdMatch[1].trim();
  }
  // Remove leading numbering like "1. " or "12) "
  t = t.replace(/^\d+[\.\)]\s*/, '').trim();
  return t;
}

export function parseArtikelCell(rawCell: string): { title: string; url?: string } {
  const cell = (rawCell || '').replace(/\s+/g, ' ').trim();
  if (!cell) return { title: '' };

  const mdMatch = cell.match(/^\[([\s\S]+?)\]\((https?:\/\/[^\)]+)\)/);
  if (mdMatch) {
    return {
      title: cleanArticleTitle(mdMatch[1]),
      url: unwrapGoogleUrl(mdMatch[2]),
    };
  }

  const urlMatch = cell.match(/(https?:\/\/\S+)/);
  if (urlMatch) {
    const url = unwrapGoogleUrl(urlMatch[1]);
    const rest = cell.replace(urlMatch[1], '').replace(/[\[\]\(\)]/g, '').trim();
    return {
      title: cleanArticleTitle(rest) || 'Artikel Konsultasi SELECO',
      url,
    };
  }

  return { title: cleanArticleTitle(cell) };
}

export function parseImageCell(rawCell?: string): string {
  const cell = (rawCell || '').trim();
  if (!cell) return '';

  let url = cell;
  const mdMatch = cell.match(/^\[[^\]]*\]\((https?:\/\/[^\)]+)\)/);
  if (mdMatch) {
    url = mdMatch[1].trim();
  } else {
    const formulaMatch = cell.match(/^=IMAGE\(\s*"([^"]+)"/i);
    if (formulaMatch) {
      url = formulaMatch[1].trim();
    } else {
      const urlMatch = cell.match(/(https?:\/\/\S+|\/uploads\/\S+|data:image\/\S+)/);
      if (urlMatch) {
        url = urlMatch[1].trim();
      }
    }
  }

  // Convert Google Drive sharing link to direct embeddable image URL
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}`;
  }
  const driveOpenMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveOpenMatch) {
    return `https://lh3.googleusercontent.com/d/${driveOpenMatch[1]}`;
  }

  return url;
}

export function extractGoogleDocId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/i);
  return match ? match[1] : null;
}

export function getCoverImageByCategory(bidang?: string): string {
  const cat = (bidang || '').toLowerCase();
  if (cat.includes('tanah') || cat.includes('properti') || cat.includes('bpn')) {
    return 'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80';
  }
  if (cat.includes('pajak') || cat.includes('tax')) {
    return 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80';
  }
  if (cat.includes('imigrasi') || cat.includes('tka') || cat.includes('visa')) {
    return 'https://images.unsplash.com/photo-1589994965851-a8f479c573a9?auto=format&fit=crop&w=1200&q=80';
  }
  if (cat.includes('sdm') || cat.includes('tenaga') || cat.includes('hr')) {
    return 'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80';
  }
  return 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80';
}

export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

/**
 * Parse clipboard HTML table (from Google Sheets / Excel) so hyperlinks in ARTIKEL column are preserved.
 */
export function parseHtmlTableToTsv(html: string): string | null {
  if (!html || !/<table|<tr/i.test(html)) return null;
  if (typeof DOMParser === 'undefined') return null;

  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const rows = Array.from(doc.querySelectorAll('tr'));
    if (rows.length === 0) return null;

    const lines: string[] = [];
    for (const tr of rows) {
      const cells = Array.from(tr.querySelectorAll('th, td')).map((td) => {
        const anchor = td.querySelector('a[href]');
        const img = td.querySelector('img[src]');
        const text = (td.textContent || '').replace(/\s+/g, ' ').trim();
        if (anchor) {
          const href = unwrapGoogleUrl(anchor.getAttribute('href') || '');
          if (href.startsWith('http')) {
            return text ? `[${text}](${href})` : href;
          }
        }
        if (img && !text) {
          const src = img.getAttribute('src') || '';
          if (src) return src;
        }
        return text;
      });
      if (cells.some((c) => c.length > 0)) {
        lines.push(cells.join('\t'));
      }
    }
    return lines.length > 0 ? lines.join('\n') : null;
  } catch {
    return null;
  }
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

/**
 * Parses pasted spreadsheet data in format:
 * NO | TARGET PEMASARAN | BIDANG | BERWENANG | JASA YANG DITAWARKAN | ARTIKEL | GAMBAR | (opsional: ISI ARTIKEL)
 * Supports:
 * 1) Tab-separated (Google Sheets / Excel copy-paste)
 * 2) Comma-separated (CSV file)
 * 3) Vertical line-by-line paste (like pasting table cells from chat/docs)
 */
export function parseSpreadsheetRows(rawInput: string): ImportedArticleRow[] {
  const text = (rawInput || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  // Detect Tab-Separated (TSV) or CSV with multiple columns
  const hasTabs = lines.some((l) => l.includes('\t'));
  const hasPipes = !hasTabs && lines.some((l) => l.includes('|') && l.split('|').length >= 5);
  const firstCommaCols = splitCsvLine(lines[0], ',').length;
  const hasCsv = !hasTabs && !hasPipes && firstCommaCols >= 5;

  if (hasTabs || hasPipes || hasCsv) {
    const delimiter = hasTabs ? '\t' : hasPipes ? '|' : ',';
    const parsedRows: ImportedArticleRow[] = [];

    for (let i = 0; i < lines.length; i++) {
      let cols = splitCsvLine(lines[i], delimiter);
      if (hasPipes && cols[0] === '' && cols[cols.length - 1] === '') {
        cols = cols.slice(1, -1);
      }
      if (cols.length < 2) continue;

      // Skip header row
      const joinedHeader = cols.join(' ').toUpperCase();
      if (
        i === 0 &&
        (joinedHeader.includes('TARGET PEMASARAN') ||
          joinedHeader.includes('BIDANG') ||
          joinedHeader.includes('JASA YANG DITAWARKAN') ||
          joinedHeader.includes('GAMBAR'))
      ) {
        continue;
      }
      // Skip markdown separator row |---|---|
      if (cols.every((c) => /^[-:\s]+$/.test(c))) continue;

      // Map columns: NO, TARGET PEMASARAN, BIDANG, BERWENANG, JASA YANG DITAWARKAN, ARTIKEL, GAMBAR, [ISI ARTIKEL]
      let no = '';
      let targetPemasaran = '';
      let bidang = '';
      let berwenang = '';
      let jasaDitawarkan = '';
      let artikelCell = '';
      let gambarCell = '';
      let artikelBody = '';

      if (cols.length >= 8) {
        [no, targetPemasaran, bidang, berwenang, jasaDitawarkan, artikelCell, gambarCell, artikelBody = ''] = cols;
      } else if (cols.length === 7) {
        [no, targetPemasaran, bidang, berwenang, jasaDitawarkan, artikelCell, gambarCell] = cols;
      } else if (cols.length === 6) {
        [no, targetPemasaran, bidang, berwenang, jasaDitawarkan, artikelCell] = cols;
      } else if (cols.length === 5) {
        [targetPemasaran, bidang, berwenang, jasaDitawarkan, artikelCell] = cols;
      } else {
        artikelCell = cols[cols.length - 1];
        bidang = cols[0];
      }

      const parsedArt = parseArtikelCell(artikelCell);
      if (!parsedArt.title && !parsedArt.url) continue;

      parsedRows.push({
        no: no || String(parsedRows.length + 1),
        targetPemasaran: targetPemasaran || '',
        bidang: bidang || 'Umum',
        berwenang: berwenang || 'Seleco Project',
        jasaDitawarkan: jasaDitawarkan || '',
        artikelTitle: parsedArt.title,
        artikelUrl: parsedArt.url,
        gambar: parseImageCell(gambarCell) || undefined,
        artikelBody: artikelBody || undefined,
      });
    }

    return parsedRows;
  }

  // Fallback: Vertical cell-by-cell paste (6 or 7 lines per row)
  const hasGambarHeader = lines.some((l) => l.toUpperCase() === 'GAMBAR');
  const headerKeywords = new Set([
    'NO',
    'TARGET PEMASARAN',
    'BIDANG',
    'BERWENANG',
    'JASA YANG DITAWARKAN',
    'ARTIKEL',
    'GAMBAR',
  ]);
  const cleanLines = lines.filter((l) => !headerKeywords.has(l.toUpperCase()));
  const colStep = hasGambarHeader ? 7 : 6;
  const parsedRows: ImportedArticleRow[] = [];

  for (let i = 0; i < cleanLines.length; i += colStep) {
    const chunk = cleanLines.slice(i, i + colStep);
    if (chunk.length >= 6) {
      const parsedArt = parseArtikelCell(chunk[5]);
      parsedRows.push({
        no: chunk[0],
        targetPemasaran: chunk[1],
        bidang: chunk[2],
        berwenang: chunk[3],
        jasaDitawarkan: chunk[4],
        artikelTitle: parsedArt.title,
        artikelUrl: parsedArt.url,
        gambar: chunk[6] ? parseImageCell(chunk[6]) || undefined : undefined,
      });
    } else if (chunk.length >= 2) {
      const parsedArt = parseArtikelCell(chunk[chunk.length - 1]);
      if (parsedArt.title) {
        parsedRows.push({
          no: String(parsedRows.length + 1),
          targetPemasaran: chunk[1] || '',
          bidang: chunk[2] || 'Umum',
          berwenang: chunk[3] || 'Seleco Project',
          jasaDitawarkan: chunk[4] || '',
          artikelTitle: parsedArt.title,
          artikelUrl: parsedArt.url,
        });
      }
    }
  }

  return parsedRows;
}

/**
 * Converts plain text (e.g. Google Docs export) into GutenbergBlocks,
 * while cleanly skipping duplicate top title and optional raw footer phone/contact clutter.
 */
export function convertPlainTextToBlocks(
  rawText: string,
  titleToSkip?: string,
  meta?: { targetPemasaran?: string; jasaDitawarkan?: string; bidang?: string }
): { blocks: GutenbergBlock[]; excerpt: string; readTime: string } {
  const normalized = (rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const rawLines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  // Trim trailing boilerplate contact block if doc ends with "Layanan Kami" / "Hubungi Kami"
  const lines: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    // Skip duplicate title on first line
    if (
      i === 0 &&
      titleToSkip &&
      line.replace(/^\d+[\.\)]\s*/, '').toLowerCase() === titleToSkip.toLowerCase()
    ) {
      continue;
    }
    // Stop before raw contact card inside doc if we'll append structured SELECO CTA
    if (/^hubungi kami$/i.test(line) && i >= rawLines.length - 8) {
      break;
    }
    if (/^layanan kami$/i.test(line) && i >= rawLines.length - 15) {
      break;
    }
    lines.push(line);
  }

  const blocks: GutenbergBlock[] = [];
  let blockSeq = 1;
  const nextId = () => `imp-${Date.now()}-${blockSeq++}`;

  let pendingListItems: string[] = [];
  let pendingListType: 'bullet' | 'ordered' | null = null;

  const flushList = () => {
    if (pendingListItems.length > 0 && pendingListType) {
      blocks.push({
        id: nextId(),
        type: 'list',
        content: {
          listType: pendingListType,
          items: pendingListItems,
        },
      });
    }
    pendingListItems = [];
    pendingListType = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Bullet item: * ..., • ..., - ...
    const bulletMatch = line.match(/^(?:\*|•|-)\s+(.+)$/);
    if (bulletMatch) {
      if (pendingListType === 'ordered') flushList();
      pendingListType = 'bullet';
      pendingListItems.push(bulletMatch[1].trim());
      continue;
    }

    // Ordered item: 1. ..., 1) ...
    const orderedMatch = line.match(/^\d+[\.\)]\s+(.+)$/);
    if (orderedMatch && line.length > 10) {
      if (pendingListType === 'bullet') flushList();
      pendingListType = 'ordered';
      pendingListItems.push(orderedMatch[1].trim());
      continue;
    }

    flushList();

    // Detect Heading: short line (<= 95 chars), 2-14 words, no trailing period/comma/semicolon, or ends with ?
    const wordCount = line.split(/\s+/).length;
    const isPhoneOrNumber = /^[\d\s+\-().]+$/.test(line);
    const endsWithSentencePunct = /[.,;]$/.test(line);
    const isHeading =
      !isPhoneOrNumber &&
      wordCount >= 2 &&
      wordCount <= 15 &&
      line.length <= 95 &&
      (line.endsWith('?') || (!endsWithSentencePunct && i < lines.length - 1));

    if (isHeading) {
      blocks.push({
        id: nextId(),
        type: 'heading',
        content: {
          level: 2,
          text: line,
          align: 'left',
        },
      });
    } else {
      blocks.push({
        id: nextId(),
        type: 'paragraph',
        content: {
          text: line,
          align: 'justify',
        },
      });
    }
  }

  flushList();

  // Add structured SELECO Services callout if JASA YANG DITAWARKAN was provided
  if (meta?.jasaDitawarkan) {
    const jasaList = meta.jasaDitawarkan
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (jasaList.length > 0) {
      blocks.push({
        id: nextId(),
        type: 'heading',
        content: {
          level: 3,
          text: `Layanan Pendampingan ${meta.bidang || 'SELECO'} yang Kami Sediakan`,
          align: 'left',
        },
      });
      blocks.push({
        id: nextId(),
        type: 'list',
        content: {
          listType: 'bullet',
          items: jasaList,
        },
      });
    }
  }

  if (meta?.targetPemasaran) {
    blocks.push({
      id: nextId(),
      type: 'callout',
      content: {
        calloutType: 'info',
        title: 'Relevan Bagi',
        text: meta.targetPemasaran,
      },
    });
  }

  // Always add structured Consultation CTA
  blocks.push({
    id: nextId(),
    type: 'cta',
    content: {
      ctaTitle: `Butuh Konsultasi ${meta?.bidang || 'Bisnis & Legalitas'}?`,
      ctaDescription:
        'Konsultasikan kebutuhan legalitas, perizinan, dan pendampingan Anda bersama tim konsultan SELECO.',
      ctaButtonText: 'Jadwalkan Konsultasi',
      ctaButtonUrl: '/kontak',
    },
  });

  // Compute excerpt from first substantive paragraph
  const firstPara = blocks.find((b) => b.type === 'paragraph' && (b.content.text || '').length > 40);
  const rawExcerpt = firstPara?.content.text || meta?.jasaDitawarkan || '';
  const excerpt = rawExcerpt.length > 175 ? `${rawExcerpt.slice(0, 172).trim()}...` : rawExcerpt;

  // Estimate readTime
  const allWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(2, Math.ceil(allWords / 180));
  const readTime = `${minutes} Menit Baca`;

  return { blocks, excerpt, readTime };
}
