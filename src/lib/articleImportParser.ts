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

const COVER_IMAGE_POOLS: Record<string, string[]> = {
  property: [
    'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
  ],
  legal: [
    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1589994965851-a8f479c573a9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=1200&q=80',
  ],
  tax: [
    'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
  ],
  licensing: [
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
  ],
  immigration: [
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
  ],
  hr: [
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=80',
  ],
  general: [
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=80',
  ],
};

function hashText(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getCoverImageByCategory(bidang?: string, title?: string): string {
  const combined = `${title || ''} ${bidang || ''}`.toLowerCase();
  const titleLower = (title || '').toLowerCase();
  const catLower = (bidang || '').toLowerCase();

  let poolKey: keyof typeof COVER_IMAGE_POOLS = 'general';

  if (/(tanah|hgb|hgu|shm|properti|apartemen|bangunan|ruko|bpn|ppat|slf|pbg|imb|konstruksi|sertifikat tanah)/.test(titleLower)) {
    poolKey = 'property';
  } else if (/(pajak|pph|ppn|npwp|pkp|spt|audit|bea|cukai|keuangan|fiskal|tax)/.test(titleLower)) {
    poolKey = 'tax';
  } else if (/(imigrasi|visa|kitas|kitap|paspor|tka|ekspatriat|wna|imta|rptka)/.test(titleLower)) {
    poolKey = 'immigration';
  } else if (/(karyawan|sdm|hr|pkwt|pkwtt|phk|tenaga kerja|ketenagakerjaan|upah|bpjs|pesangon|pelatihan)/.test(titleLower)) {
    poolKey = 'hr';
  } else if (/(kontrak|perjanjian|akta|sengketa|gugatan|pengadilan|pidana|perdata|arbitrase|mou|wanprestasi|hukum)/.test(titleLower)) {
    poolKey = 'legal';
  } else if (/(oss|nib|izin|perizinan|kbli|pendirian|pt|cv|pma|akuisisi|investasi|merek|hki|bpom|halal)/.test(titleLower)) {
    poolKey = 'licensing';
  } else if (catLower.includes('tanah') || catLower.includes('properti') || catLower.includes('bpn')) {
    poolKey = 'property';
  } else if (catLower.includes('pajak') || catLower.includes('tax')) {
    poolKey = 'tax';
  } else if (catLower.includes('imigrasi') || catLower.includes('tka') || catLower.includes('visa')) {
    poolKey = 'immigration';
  } else if (catLower.includes('sdm') || catLower.includes('tenaga') || catLower.includes('hr')) {
    poolKey = 'hr';
  } else if (catLower.includes('hukum') || catLower.includes('legal') || catLower.includes('sengketa')) {
    poolKey = 'legal';
  } else if (catLower.includes('izin') || catLower.includes('oss')) {
    poolKey = 'licensing';
  }

  const pool = COVER_IMAGE_POOLS[poolKey];
  const idx = hashText(combined || 'seleco') % pool.length;
  return pool[idx];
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

const UPPERCASE_ACRONYMS = new Set([
  'HGB', 'HGU', 'SHM', 'SHMSRS', 'BPN', 'ATR', 'OSS', 'RBA', 'PT', 'CV', 'UD',
  'NIB', 'KBLI', 'NPWP', 'PKP', 'PPH', 'PPN', 'PBB', 'BPHTB', 'KITAS', 'KITAP',
  'TKA', 'IMTA', 'RPTKA', 'DKI', 'SLF', 'PBG', 'IMB', 'AMDAL', 'UKL', 'UPL',
  'BPOM', 'SNI', 'TKDN', 'IUJK', 'SBU', 'PKWT', 'PKWTT', 'UMKM', 'KPR', 'AJB',
  'PPJB', 'RUPS', 'MOU', 'NDA', 'HR', 'SDM', 'UU', 'PP', 'RI', 'SPT', 'LKPM',
  'PMA', 'PMDN', 'HKI', 'M&A', 'IT', 'SELECO', 'SLC', 'P3SRS', 'BPJS', 'CSR',
  'IPO', 'SKKNI', 'K3', 'ISO', 'SK', 'BUMN', 'BUMD', 'VAT', 'TAX', 'HRD',
]);

const LOWERCASE_WORDS = new Set([
  'di', 'ke', 'dari', 'dan', 'atau', 'yang', 'untuk', 'dengan', 'pada',
  'dalam', 'sebagai', 'terhadap', 'atas', 'tentang', 'hingga', 'sampai',
  'saat', 'jika', 'bila', 'oleh', 'karena', 'serta', 'bagi', 'agar',
]);

/**
 * Normalizes an extracted document title: removes leading numbering and,
 * only if the title is written in ALL CAPS, formats it into readable Title Case
 * while preserving legal/business acronyms.
 */
export function normalizeExtractedTitle(rawTitle: string): string {
  const cleaned = cleanArticleTitle(rawTitle);
  if (!cleaned) return '';

  const letters = cleaned.replace(/[^a-zA-Z]/g, '');
  const upperLetters = cleaned.replace(/[^A-Z]/g, '');
  const isAllCaps = letters.length >= 5 && upperLetters.length / letters.length >= 0.85;
  if (!isAllCaps) {
    return cleaned;
  }

  const words = cleaned.split(/\s+/);
  return words
    .map((word, idx) => {
      const match = word.match(/^([^a-zA-Z0-9&]*)([a-zA-Z0-9&-]+)([^a-zA-Z0-9&]*)$/);
      if (!match) return word;
      const [, prefix, core, suffix] = match;
      const upperCore = core.toUpperCase();
      if (UPPERCASE_ACRONYMS.has(upperCore)) {
        return `${prefix}${upperCore}${suffix}`;
      }
      const lowerCore = core.toLowerCase();
      if (idx > 0 && LOWERCASE_WORDS.has(lowerCore)) {
        return `${prefix}${lowerCore}${suffix}`;
      }
      return `${prefix}${lowerCore.charAt(0).toUpperCase()}${lowerCore.slice(1)}${suffix}`;
    })
    .join(' ');
}

/**
 * Builds concise hashtag/tag references purely from spreadsheet metadata columns
 * (BIDANG, JASA YANG DITAWARKAN, TARGET PEMASARAN) without touching article body.
 */
export function buildTagsFromReference(
  bidang?: string,
  jasaDitawarkan?: string,
  targetPemasaran?: string
): string[] {
  const candidates: string[] = [];
  if (bidang && bidang.trim()) {
    candidates.push(bidang.trim());
  }

  const splitField = (val?: string) =>
    (val || '')
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2 && s.length <= 50);

  candidates.push(...splitField(jasaDitawarkan));
  candidates.push(...splitField(targetPemasaran));

  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of candidates) {
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length >= 8) break;
  }
  return result;
}

/**
 * Converts plain text (e.g. Google Docs / Word export) purely into GutenbergBlocks.
 * Extracts the article title from line 1 when present and preserves the entire
 * body of the document without injecting external spreadsheet sections.
 */
export function convertPlainTextToBlocks(
  rawText: string,
  titleToSkip?: string
): { extractedTitle?: string; blocks: GutenbergBlock[]; excerpt: string; readTime: string } {
  const normalized = (rawText || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const rawLines = normalized.split('\n').map((l) => l.trim()).filter(Boolean);

  let extractedTitle: string | undefined;
  let startIndex = 0;

  if (rawLines.length > 0) {
    const firstLine = rawLines[0];
    const cleanFirst = cleanArticleTitle(firstLine);
    const matchesSkip =
      Boolean(titleToSkip) &&
      cleanFirst.toLowerCase() === cleanArticleTitle(titleToSkip || '').toLowerCase();
    const looksLikeDocTitle =
      rawLines.length > 1 &&
      cleanFirst.length >= 5 &&
      cleanFirst.length <= 180 &&
      !/\.\s+[A-Z]/.test(cleanFirst) &&
      !/^(?:\*|•|-|\d+[\.\)])\s+/.test(firstLine) &&
      (!cleanFirst.endsWith('.') || matchesSkip);

    if (looksLikeDocTitle || matchesSkip) {
      extractedTitle = normalizeExtractedTitle(cleanFirst);
      startIndex = 1;
    }
  }

  const bodyLines = rawLines.slice(startIndex);
  const lines: string[] = [];

  for (let i = 0; i < bodyLines.length; i++) {
    const line = bodyLines[i];
    // Hapus blok boilerplate penutup ("Layanan Kami ... Hubungi Kami ... Melayani konsultasi ...")
    if (
      i >= Math.max(1, bodyLines.length - 25) &&
      /^(layanan kami|hubungi kami)\s*:?$/i.test(line)
    ) {
      break;
    }
    lines.push(line);
  }

  // Bersihkan sisa baris kontak di ujung jika muncul tanpa judul "Hubungi Kami"
  while (lines.length > 0) {
    const last = lines[lines.length - 1];
    if (
      /^(admin|advisor)\s*:?$/i.test(last) ||
      /^[\d\s+\-().]{7,20}$/.test(last) ||
      /^melayani\s+konsultasi\b/i.test(last)
    ) {
      lines.pop();
    } else {
      break;
    }
  }

  const blocks: GutenbergBlock[] = [];
  let blockSeq = 1;
  const nextId = () => `imp-${Date.now()}-${blockSeq++}`;

  let pendingListItems: string[] = [];
  let pendingListType: 'bullet' | 'ordered' | null = null;
  let pendingListStart: number | undefined = undefined;
  let sectionOrderedCounter = 0;

  const flushList = () => {
    if (pendingListItems.length > 0 && pendingListType) {
      let resolvedStart = pendingListStart;
      if (pendingListType === 'ordered') {
        if ((!resolvedStart || resolvedStart === 1) && sectionOrderedCounter > 0) {
          resolvedStart = sectionOrderedCounter + 1;
        }
        const effectiveStart = resolvedStart || 1;
        sectionOrderedCounter = effectiveStart + pendingListItems.length - 1;
        resolvedStart = effectiveStart;
      }
      blocks.push({
        id: nextId(),
        type: 'list',
        content: {
          listType: pendingListType,
          items: pendingListItems,
          ...(pendingListType === 'ordered' && resolvedStart
            ? { start: resolvedStart }
            : {}),
        },
      });
    }
    pendingListItems = [];
    pendingListType = null;
    pendingListStart = undefined;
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
    const orderedMatch = line.match(/^(\d+)[\.\)]\s+(.+)$/);
    if (orderedMatch && orderedMatch[2].trim().length >= 2) {
      if (pendingListType === 'bullet') flushList();
      const itemNum = parseInt(orderedMatch[1], 10);
      if (pendingListType !== 'ordered') {
        pendingListStart = Number.isFinite(itemNum) && itemNum > 0 ? itemNum : 1;
      }
      pendingListType = 'ordered';
      pendingListItems.push(orderedMatch[2].trim());
      continue;
    }

    flushList();

    // Detect Heading: short line (<= 110 chars), 2-15 words, not phone/schedule/sentence
    const wordCount = line.split(/\s+/).length;
    const isPhoneOrNumber = /^[\d\s+\-().]+$/.test(line);
    const isScheduleOrContactLine =
      /^(melayani|admin|advisor|cs|kontak|whatsapp|telp|telepon|email)\b/i.test(line) ||
      /\d{2}[.:]\d{2}/.test(line) ||
      /^\+?[\d\s-]{7,}$/.test(line);
    const endsWithSentencePunct = /[.,;]$/.test(line);
    const isHeading =
      !isPhoneOrNumber &&
      !isScheduleOrContactLine &&
      wordCount >= 2 &&
      wordCount <= 15 &&
      line.length <= 110 &&
      (line.endsWith('?') || (!endsWithSentencePunct && i < lines.length - 1));

    if (isHeading) {
      sectionOrderedCounter = 0;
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

  // Compute excerpt from first substantive paragraph of the Google Doc
  const firstPara = blocks.find((b) => b.type === 'paragraph' && (b.content.text || '').length > 40);
  const rawExcerpt = firstPara?.content.text || blocks.find((b) => b.type === 'paragraph')?.content.text || '';
  const excerpt = rawExcerpt.length > 175 ? `${rawExcerpt.slice(0, 172).trim()}...` : rawExcerpt;

  // Estimate readTime
  const allWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(2, Math.ceil(allWords / 180));
  const readTime = `${minutes} Menit Baca`;

  return { extractedTitle, blocks, excerpt, readTime };
}
