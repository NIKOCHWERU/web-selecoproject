import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { SiteContent } from '@/data/defaultSiteContent';
import { Article } from '@/types/article';

export const SITE_CONTENT_TEMPLATE_PATH = path.join(
  process.cwd(),
  'src',
  'data',
  'siteContentExcelTemplate.xlsx'
);

export const SHEET_CONTENT = 'Konten & Gambar Website';
export const SHEET_SEO = 'Title & SEO Halaman';

export interface ExcelImportChange {
  sheet: string;
  row: number;
  no: string;
  item: string;
  targetPath: string;
  before: string;
  after: string;
  type: 'text' | 'image' | 'article' | 'seo';
}

export interface ParsedSiteContentExcel {
  updatedContent: SiteContent;
  updatedArticles: Article[];
  articlesModified: boolean;
  changes: ExcelImportChange[];
  totalRowsScanned: number;
  skippedUnchanged: number;
}

interface MapperContext {
  content: any;
  articles: Article[];
}

interface FieldRule {
  sheet: typeof SHEET_CONTENT | typeof SHEET_SEO;
  item: string;
  targetPath: string;
  type?: ExcelImportChange['type'];
  get: (ctx: MapperContext) => string;
  set: (ctx: MapperContext, value: string, embeddedImageUrl?: string) => void;
}

function getByPath(obj: any, dotPath: string): any {
  const parts = dotPath.split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

function setByPath(obj: any, dotPath: string, value: any): void {
  const parts = dotPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    const nextIsIndex = /^\d+$/.test(parts[i + 1]);
    if (cur[key] === null || cur[key] === undefined || typeof cur[key] !== 'object') {
      cur[key] = nextIsIndex ? [] : {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function simpleTextRule(
  sheet: typeof SHEET_CONTENT | typeof SHEET_SEO,
  item: string,
  dotPath: string,
  fallback = '',
  type: ExcelImportChange['type'] = 'text'
): FieldRule {
  return {
    sheet,
    item,
    targetPath: dotPath,
    type,
    get: (ctx) => {
      const val = getByPath(ctx.content, dotPath);
      return val !== undefined && val !== null ? String(val) : fallback;
    },
    set: (ctx, value, embeddedImageUrl) => {
      const nextVal = embeddedImageUrl || value;
      if (nextVal !== '') setByPath(ctx.content, dotPath, nextVal);
    },
  };
}

function cleanExcelValue(raw: string): string {
  return raw.replace(/^\t+|\t+$/g, '').trim();
}

function normalizeImageInput(raw: string, embeddedImageUrl?: string): string {
  if (embeddedImageUrl) return embeddedImageUrl;
  const cleaned = cleanExcelValue(raw);
  // Strip helper suffix like "/logo-seleco.png (File: public/logo-seleco.png)"
  const parenMatch = cleaned.match(/^([^\s(]+)\s*\(File:\s*[^)]+\)$/i);
  if (parenMatch) return parenMatch[1];
  return cleaned;
}

function imageRule(
  sheet: typeof SHEET_CONTENT | typeof SHEET_SEO,
  item: string,
  dotPath: string,
  fallback = ''
): FieldRule {
  return {
    sheet,
    item,
    targetPath: dotPath,
    type: 'image',
    get: (ctx) => {
      const val = getByPath(ctx.content, dotPath);
      return val !== undefined && val !== null ? String(val) : fallback;
    },
    set: (ctx, value, embeddedImageUrl) => {
      const nextImg = normalizeImageInput(value, embeddedImageUrl);
      if (nextImg) setByPath(ctx.content, dotPath, nextImg);
    },
  };
}

function splitCleanList(raw: string): string[] {
  return cleanExcelValue(raw)
    .split(/[\r\n;|]+/)
    .map((s) => s.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
}

function articleFieldRule(
  item: string,
  articleIndex: number,
  field: 'title' | 'metaLine' | 'excerpt' | 'coverImage' | 'metaTitle' | 'metaDescription',
  sheet: typeof SHEET_CONTENT | typeof SHEET_SEO = SHEET_CONTENT
): FieldRule {
  return {
    sheet,
    item,
    targetPath: `articles[${articleIndex}].${field}`,
    type: sheet === SHEET_SEO ? 'seo' : 'article',
    get: (ctx) => {
      const art = ctx.articles[articleIndex];
      if (!art) return '';
      if (field === 'metaLine') {
        const parts = [art.category, art.author, art.publishedAt, art.readTime ? `${art.readTime}` : ''].filter(Boolean);
        return parts.join(' | ');
      }
      return String((art as any)[field] || '');
    },
    set: (ctx, value, embeddedImageUrl) => {
      const art = ctx.articles[articleIndex];
      if (!art) return;
      const cleaned = cleanExcelValue(value);
      if (field === 'coverImage') {
        const nextImg = normalizeImageInput(cleaned, embeddedImageUrl);
        if (nextImg) {
          art.coverImage = nextImg;
          if (ctx.content.insights?.articles?.[articleIndex]) {
            ctx.content.insights.articles[articleIndex].image = nextImg;
          }
        }
        return;
      }
      if (field === 'metaLine') {
        const parts = cleaned.split('|').map((s) => s.trim());
        if (parts[0]) art.category = parts[0];
        if (parts[1]) art.author = parts[1];
        if (parts[2]) art.publishedAt = parts[2];
        if (parts[3]) art.readTime = parts[3];
        if (parts[0] && ctx.content.insights?.articles?.[articleIndex]) {
          ctx.content.insights.articles[articleIndex].category = parts[0];
        }
        return;
      }
      (art as any)[field] = cleaned;
      if (field === 'title' && ctx.content.insights?.articles?.[articleIndex]) {
        ctx.content.insights.articles[articleIndex].title = cleaned;
      }
      if (field === 'excerpt' && ctx.content.insights?.articles?.[articleIndex]) {
        ctx.content.insights.articles[articleIndex].excerpt = cleaned;
      }
    },
  };
}

export const FIELD_RULES: FieldRule[] = [
  // === 1. IDENTITAS GLOBAL ===
  simpleTextRule(SHEET_CONTENT, '[Global] Nama Brand', 'global.brandName', 'SELECO PROJECT'),
  simpleTextRule(SHEET_CONTENT, '[Global] Tagline Brand', 'global.brandTagline', 'PT. SELECO SWAKARYA NUSANTARA'),
  simpleTextRule(SHEET_CONTENT, '[Global] Nama Badan Hukum (PT)', 'global.companyName', 'PT. SELECO SWAKARYA NUSANTARA'),
  {
    sheet: SHEET_CONTENT,
    item: '[Global] Logo Utama (Navbar & Footer)',
    targetPath: 'global.logo',
    type: 'image',
    get: (ctx) => String(getByPath(ctx.content, 'global.logo') || '/logo-seleco.png'),
    set: (ctx, value, embeddedImageUrl) => {
      const nextImg = normalizeImageInput(value, embeddedImageUrl);
      if (nextImg) {
        setByPath(ctx.content, 'global.logo', nextImg);
        setByPath(ctx.content, 'navbar.logoUrl', nextImg);
      }
    },
  },
  imageRule(SHEET_CONTENT, '[Global] Logo Icon (App Icon)', 'global.logoIcon', '/logo-icon.png'),
  imageRule(SHEET_CONTENT, '[Global] Favicon Browser', 'global.favicon', '/favicon.ico'),
  imageRule(SHEET_CONTENT, '[Global] Apple Touch Icon', 'global.appleTouchIcon', '/apple-touch-icon.png'),
  simpleTextRule(SHEET_CONTENT, '[Global] Nomor WhatsApp (Tujuan Link)', 'global.whatsappNumber', '6282211020022'),
  {
    sheet: SHEET_CONTENT,
    item: '[Global] Nomor Telepon / WA (Tampilan Teks)',
    targetPath: 'global.phone',
    type: 'text',
    get: (ctx) => String(getByPath(ctx.content, 'global.phone') || '+62 822-1102-0022'),
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      if (!v) return;
      setByPath(ctx.content, 'global.phone', v);
      setByPath(ctx.content, 'global.whatsappDisplay', v);
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Global] Email Resmi', 'global.email', 'hello@selecoproject.com'),
  {
    sheet: SHEET_CONTENT,
    item: '[Global] Alamat Kantor Utama',
    targetPath: 'global.address',
    type: 'text',
    get: (ctx) =>
      String(
        getByPath(ctx.content, 'global.address') ||
          getByPath(ctx.content, 'contact.offices.0.address') ||
          ''
      ),
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      if (!v) return;
      setByPath(ctx.content, 'global.address', v);
      setByPath(ctx.content, 'contact.offices.0.address', v);
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Global] Link Google Maps Kantor', 'global.mapsUrl', 'https://maps.google.com/?q=Jl.+M.H.+Thamrin+No.+9+Jakarta+Pusat'),
  simpleTextRule(SHEET_CONTENT, '[Global] Jam Operasional', 'global.workingHours', 'Senin – Jumat | 09:00 – 17:00 WIB'),

  // === 2. NAVBAR ===
  {
    sheet: SHEET_CONTENT,
    item: '[Navbar] Logo Kiri',
    targetPath: 'navbar.logoUrl',
    type: 'image',
    get: (ctx) => String(getByPath(ctx.content, 'navbar.logoUrl') || getByPath(ctx.content, 'global.logo') || '/logo-seleco.png'),
    set: (ctx, value, embeddedImageUrl) => {
      const nextImg = normalizeImageInput(value, embeddedImageUrl);
      if (nextImg) {
        setByPath(ctx.content, 'navbar.logoUrl', nextImg);
        setByPath(ctx.content, 'global.logo', nextImg);
      }
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Navbar] Menu 1', 'navbar.links.0.label', 'Beranda'),
  simpleTextRule(SHEET_CONTENT, '[Navbar] Menu 2', 'navbar.links.1.label', 'Profile Perusahaan'),
  simpleTextRule(SHEET_CONTENT, '[Navbar] Menu 3', 'navbar.links.2.label', 'Layanan Profesional'),
  simpleTextRule(SHEET_CONTENT, '[Navbar] Menu 4', 'navbar.links.3.label', 'Pusat Informasi'),
  simpleTextRule(SHEET_CONTENT, '[Navbar] Menu 5', 'navbar.links.4.label', 'Hubungi Kami'),
  simpleTextRule(SHEET_CONTENT, '[Navbar] Tombol CTA Kanan', 'navbar.ctaText', 'Konsultasi Sekarang'),

  // === 3. HERO SECTION ===
  {
    sheet: SHEET_CONTENT,
    item: '[Hero] Video Background',
    targetPath: 'hero.videoUrl',
    type: 'image',
    get: (ctx) => String(getByPath(ctx.content, 'hero.videoUrl') || '/bg_hero.mp4'),
    set: (ctx, value, embeddedImageUrl) => {
      const nextVal = normalizeImageInput(value, embeddedImageUrl);
      if (!nextVal) return;
      if (/\.(mp4|webm|mov)(\?|$)/i.test(nextVal)) {
        setByPath(ctx.content, 'hero.videoUrl', nextVal);
        setByPath(ctx.content, 'hero.backgroundType', 'video');
      } else {
        setByPath(ctx.content, 'hero.bgImage', nextVal);
        setByPath(ctx.content, 'hero.backgroundType', 'image');
      }
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Hero] Badge Atas', 'hero.topBadge', 'Satu Mitra untuk Beragam Kebutuhan Profesional'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Judul Utama (Baris Putih)', 'hero.headlinePart1'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Judul Utama (Aksen Gold)', 'hero.headlineItalic'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Subjudul / Deskripsi', 'hero.subheadline'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Tombol CTA 1 (Gold)', 'hero.cta1Text'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Tombol CTA 2 (Outline Putih)', 'hero.cta2Text'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Strip Pilar 01', 'hero.pillars.0.label'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Strip Pilar 02', 'hero.pillars.1.label'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Strip Pilar 03', 'hero.pillars.2.label'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Strip Pilar 04', 'hero.pillars.3.label'),
  simpleTextRule(SHEET_CONTENT, '[Hero] Strip Pilar 05', 'hero.pillars.4.label'),

  // === 4. STATISTIK KEPERCAYAAN ===
  simpleTextRule(SHEET_CONTENT, '[Statistik 1] Angka', 'global.totalServices', '445+'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 1] Label', 'global.litigationLabel', 'Solusi Layanan Terintegrasi'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 2] Angka', 'global.ossLicenseCount', '441+'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 2] Label', 'global.ossLicenseLabel', 'Klasifikasi Izin OSS RBA'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 3] Angka', 'global.trustStat3Number', '100%'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 3] Label', 'global.trustStat3Label', 'Komitmen Kerahasiaan Klien.'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 4] Angka', 'global.trustStat4Number', 'Nasional'),
  simpleTextRule(SHEET_CONTENT, '[Statistik 4] Label', 'global.trustStat4Label', 'Jangkauan Seluruh Indonesia'),

  // === 5. TENTANG KAMI ===
  imageRule(SHEET_CONTENT, '[Tentang] Gambar Utama (Kiri)', 'about.image1'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Badge', 'about.badge'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Judul Utama', 'about.title'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Aksen Judul (Gold)', 'about.titleAccent'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Paragraf 1', 'about.paragraph1'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Paragraf 2', 'about.paragraph2'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 01 — Judul', 'about.values.0.title'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 01 — Deskripsi', 'about.values.0.description'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 02 — Judul', 'about.values.1.title'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 02 — Deskripsi', 'about.values.1.description'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 03 — Judul', 'about.values.2.title'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 03 — Deskripsi', 'about.values.2.description'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 04 — Judul', 'about.values.3.title'),
  simpleTextRule(SHEET_CONTENT, '[Tentang] Nilai Kerja 04 — Deskripsi', 'about.values.3.description'),

  // === 6. 5 PILAR LAYANAN & BANNER PENCARIAN ===
  simpleTextRule(SHEET_CONTENT, '[Layanan] Badge', 'services.badge'),
  simpleTextRule(SHEET_CONTENT, '[Layanan] Judul Section', 'services.title'),
  simpleTextRule(SHEET_CONTENT, '[Layanan] Subjudul Section', 'services.subtitle'),
  simpleTextRule(SHEET_CONTENT, '[Layanan] Tombol Atas', 'services.viewAllButtonText', 'Lihat Semua Layanan'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 1] Nama Layanan', 'services.pillars.0.name'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 1] Badge Jumlah', 'services.pillars.0.count'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 1] Deskripsi', 'services.pillars.0.description'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 1] Teks Link', 'services.pillars.0.linkText'),
  imageRule(SHEET_CONTENT, '[Pilar 1] Gambar Background Card', 'services.pillars.0.image'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 2] Nama Layanan', 'services.pillars.1.name'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 2] Badge Jumlah', 'services.pillars.1.count'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 2] Deskripsi', 'services.pillars.1.description'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 2] Teks Link', 'services.pillars.1.linkText'),
  imageRule(SHEET_CONTENT, '[Pilar 2] Gambar Background Card', 'services.pillars.1.image'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 3] Nama Layanan', 'services.pillars.2.name'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 3] Badge Jumlah', 'services.pillars.2.count'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 3] Deskripsi', 'services.pillars.2.description'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 3] Teks Link', 'services.pillars.2.linkText'),
  imageRule(SHEET_CONTENT, '[Pilar 3] Gambar Background Card', 'services.pillars.2.image'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 4] Nama Layanan', 'services.pillars.3.name'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 4] Badge Jumlah', 'services.pillars.3.count'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 4] Deskripsi', 'services.pillars.3.description'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 4] Teks Link', 'services.pillars.3.linkText'),
  imageRule(SHEET_CONTENT, '[Pilar 4] Gambar Background Card', 'services.pillars.3.image'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 5] Nama Layanan', 'services.pillars.4.name'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 5] Badge Jumlah', 'services.pillars.4.count'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 5] Deskripsi', 'services.pillars.4.description'),
  simpleTextRule(SHEET_CONTENT, '[Pilar 5] Teks Link', 'services.pillars.4.linkText'),
  imageRule(SHEET_CONTENT, '[Pilar 5] Gambar Background Card', 'services.pillars.4.image'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Badge', 'services.searchBadge', 'Direktori Layanan Terintegrasi'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Judul', 'services.ctaBannerTitle'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Subjudul', 'services.ctaBannerSubtitle'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Placeholder Kolom Search', 'services.searchPlaceholder', 'Cari layanan berdasarkan kebutuhan Anda (misalnya: OSS, KITAS, SPT, PBG, atau PKB)...'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Tombol Cari', 'services.searchButtonText', 'Temukan Layanan'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Teks Ringkasan Bawah', 'services.searchSummaryText', 'Tersedia 445+ Layanan dalam 5 Bidang Keahlian (242 Perizinan · 36 Keimigrasian · 86 Perpajakan · 45 Pertanahan · 36 SDM)'),
  simpleTextRule(SHEET_CONTENT, '[Banner Pencarian] Tombol WhatsApp', 'services.ctaBannerButtonText'),

  // === 7. PROGRAM RETAINER ===
  imageRule(SHEET_CONTENT, '[Retainer] Gambar Samping Kanan', 'retainer.image'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Badge', 'retainer.badge'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Judul Utama', 'retainer.title'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Subjudul', 'retainer.subtitle'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 1', 'retainer.serviceItems.0'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 2', 'retainer.serviceItems.1'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 3', 'retainer.serviceItems.2'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 4', 'retainer.serviceItems.3'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 5', 'retainer.serviceItems.4'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Poin Layanan 6', 'retainer.serviceItems.5'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Judul Keterangan Bawah Gambar', 'retainer.ctaTitle'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Deskripsi Bawah Gambar', 'retainer.ctaSubtitle'),
  simpleTextRule(SHEET_CONTENT, '[Retainer] Tombol CTA', 'retainer.ctaButtonText'),

  // === 8. INSIGHTS BERANDA ===
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda] Badge', 'insights.badge'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda] Judul Section', 'insights.title'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda] Subjudul Section', 'insights.subtitle'),
  ...[0, 1, 2].map((idx): FieldRule => ({
    sheet: SHEET_CONTENT,
    item: `[Insight Beranda ${idx + 1}] Kategori / Tag`,
    targetPath: `insights.articles.${idx}.tag`,
    get: (ctx) =>
      String(
        getByPath(ctx.content, `insights.articles.${idx}.tag`) ||
          getByPath(ctx.content, `insights.articles.${idx}.category`) ||
          ''
      ),
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      if (!v) return;
      setByPath(ctx.content, `insights.articles.${idx}.category`, v);
      setByPath(ctx.content, `insights.articles.${idx}.tag`, v);
    },
  })),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 1] Judul Card', 'insights.articles.0.title'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 1] Ringkasan (Excerpt)', 'insights.articles.0.excerpt'),
  imageRule(SHEET_CONTENT, '[Insight Beranda 1] Gambar Cover', 'insights.articles.0.image'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 2] Judul Card', 'insights.articles.1.title'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 2] Ringkasan (Excerpt)', 'insights.articles.1.excerpt'),
  imageRule(SHEET_CONTENT, '[Insight Beranda 2] Gambar Cover', 'insights.articles.1.image'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 3] Judul Card', 'insights.articles.2.title'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda 3] Ringkasan (Excerpt)', 'insights.articles.2.excerpt'),
  imageRule(SHEET_CONTENT, '[Insight Beranda 3] Gambar Cover', 'insights.articles.2.image'),
  simpleTextRule(SHEET_CONTENT, '[Insight Beranda] Tombol Bawah', 'insights.viewAllText', 'Jelajahi Seluruh Publikasi.'),

  // === 9. FAQ ===
  simpleTextRule(SHEET_CONTENT, '[FAQ] Badge', 'faq.badge'),
  simpleTextRule(SHEET_CONTENT, '[FAQ] Judul Section', 'faq.title'),
  simpleTextRule(SHEET_CONTENT, '[FAQ] Subjudul Section', 'faq.subtitle'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 1] Pertanyaan', 'faq.items.0.question'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 1] Jawaban', 'faq.items.0.answer'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 2] Pertanyaan', 'faq.items.1.question'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 2] Jawaban', 'faq.items.1.answer'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 3] Pertanyaan', 'faq.items.2.question'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 3] Jawaban', 'faq.items.2.answer'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 4] Pertanyaan', 'faq.items.3.question'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 4] Jawaban', 'faq.items.3.answer'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 5] Pertanyaan', 'faq.items.4.question'),
  simpleTextRule(SHEET_CONTENT, '[FAQ 5] Jawaban', 'faq.items.4.answer'),

  // === 10. KONTAK & FORMULIR ===
  simpleTextRule(SHEET_CONTENT, '[Kontak] Badge', 'contact.badge'),
  simpleTextRule(SHEET_CONTENT, '[Kontak] Judul Section', 'contact.title'),
  simpleTextRule(SHEET_CONTENT, '[Kontak] Subjudul Section', 'contact.subtitle'),
  simpleTextRule(SHEET_CONTENT, '[Kontak] Link Profil', 'contact.profileLinkText', 'Kenali Profil Perusahaan'),
  {
    sheet: SHEET_CONTENT,
    item: '[Kontak] Card Info 1 — Telepon/WA',
    targetPath: 'global.phone',
    get: (ctx) => {
      const label = getByPath(ctx.content, 'contact.phoneCardLabel') || 'Telepon dan WhatsApp';
      const val = getByPath(ctx.content, 'global.phone') || '+62 822-1102-0022';
      return `${label}: ${val}`;
    },
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      const colonIdx = v.indexOf(':');
      if (colonIdx !== -1) {
        const lbl = v.slice(0, colonIdx).trim();
        const phoneVal = v.slice(colonIdx + 1).trim();
        if (lbl) setByPath(ctx.content, 'contact.phoneCardLabel', lbl);
        if (phoneVal) setByPath(ctx.content, 'global.phone', phoneVal);
      } else if (v) {
        setByPath(ctx.content, 'global.phone', v);
      }
    },
  },
  {
    sheet: SHEET_CONTENT,
    item: '[Kontak] Card Info 2 — Alamat',
    targetPath: 'contact.offices.0.address',
    get: (ctx) => {
      const label = getByPath(ctx.content, 'contact.addressCardLabel') || 'Kantor Pusat';
      const val = getByPath(ctx.content, 'contact.offices.0.address') || getByPath(ctx.content, 'global.address') || '';
      return `${label}: ${val}`;
    },
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      const colonIdx = v.indexOf(':');
      if (colonIdx !== -1) {
        const lbl = v.slice(0, colonIdx).trim();
        const addr = v.slice(colonIdx + 1).trim();
        if (lbl) setByPath(ctx.content, 'contact.addressCardLabel', lbl);
        if (addr) setByPath(ctx.content, 'contact.offices.0.address', addr);
      } else if (v) {
        setByPath(ctx.content, 'contact.offices.0.address', v);
      }
    },
  },
  {
    sheet: SHEET_CONTENT,
    item: '[Kontak] Card Info 3 — Email',
    targetPath: 'global.email',
    get: (ctx) => {
      const label = getByPath(ctx.content, 'contact.emailCardLabel') || 'Email Resmi';
      const val = getByPath(ctx.content, 'global.email') || 'hello@selecoproject.com';
      return `${label}: ${val}`;
    },
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      const colonIdx = v.indexOf(':');
      if (colonIdx !== -1) {
        const lbl = v.slice(0, colonIdx).trim();
        const emailVal = v.slice(colonIdx + 1).trim();
        if (lbl) setByPath(ctx.content, 'contact.emailCardLabel', lbl);
        if (emailVal) setByPath(ctx.content, 'global.email', emailVal);
      } else if (v) {
        setByPath(ctx.content, 'global.email', v);
      }
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Kontak] Field Form', 'contact.formFieldsSummary'),
  {
    sheet: SHEET_CONTENT,
    item: '[Kontak] Opsi Dropdown Layanan',
    targetPath: 'contact.serviceOptions',
    get: (ctx) => {
      const opts = getByPath(ctx.content, 'contact.serviceOptions');
      return Array.isArray(opts) ? opts.join('\n') : '';
    },
    set: (ctx, value) => {
      const items = splitCleanList(value);
      if (items.length > 0) setByPath(ctx.content, 'contact.serviceOptions', items);
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Kontak] Teks Checkbox Persetujuan', 'contact.consentText'),
  simpleTextRule(SHEET_CONTENT, '[Kontak] Tombol Kirim Form', 'contact.submitButtonText', 'Kirim Permohonan Konsultasi'),

  // === 11. BANNER CTA PENUTUP ===
  simpleTextRule(SHEET_CONTENT, '[CTA Penutup] Badge', 'homeCta.badge', 'Konsultasi Profesional'),
  simpleTextRule(SHEET_CONTENT, '[CTA Penutup] Judul', 'homeCta.title', 'Wujudkan Kepastian Hukum dan Legalitas bagi Bisnis Anda'),
  simpleTextRule(SHEET_CONTENT, '[CTA Penutup] Deskripsi', 'homeCta.description', 'SELECO menghadirkan pendampingan profesional untuk membantu Anda memahami dan memenuhi kebutuhan legalitas usaha, perizinan OSS RBA, serta layanan retainer korporasi melalui solusi yang terarah dan terintegrasi.'),
  simpleTextRule(SHEET_CONTENT, '[CTA Penutup] Tombol 1 (Gold)', 'homeCta.primaryButtonText', 'Jadwalkan Konsultasi'),
  simpleTextRule(SHEET_CONTENT, '[CTA Penutup] Tombol 2 (Outline)', 'homeCta.secondaryButtonText', 'Kenali Profil SELECO'),

  // === 12. FOOTER ===
  {
    sheet: SHEET_CONTENT,
    item: '[Footer] Logo',
    targetPath: 'global.logo',
    type: 'image',
    get: (ctx) => String(getByPath(ctx.content, 'global.logo') || '/logo-seleco.png'),
    set: (ctx, value, embeddedImageUrl) => {
      const nextImg = normalizeImageInput(value, embeddedImageUrl);
      if (nextImg) setByPath(ctx.content, 'global.logo', nextImg);
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Footer] Deskripsi Perusahaan', 'footer.description'),
  {
    sheet: SHEET_CONTENT,
    item: '[Footer] Kolom Layanan Kami',
    targetPath: 'footer.links',
    get: (ctx) => {
      const links = getByPath(ctx.content, 'footer.links') || [];
      return links.map((l: any) => l.name).filter(Boolean).join(' | ');
    },
    set: (ctx, value) => {
      const names = cleanExcelValue(value)
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!names.length) return;
      const existing: any[] = Array.isArray(getByPath(ctx.content, 'footer.links'))
        ? getByPath(ctx.content, 'footer.links')
        : [];
      const updated = names.map((name, idx) => ({
        name,
        href: existing[idx]?.href || '/layanan',
      }));
      setByPath(ctx.content, 'footer.links', updated);
    },
  },
  {
    sheet: SHEET_CONTENT,
    item: '[Footer] Kolom Kantor Pusat',
    targetPath: 'footer.officeSummary',
    get: (ctx) => {
      const co = getByPath(ctx.content, 'global.companyName') || 'PT SELECO SWAKARYA NUSANTARA';
      const addr = getByPath(ctx.content, 'global.address') || '';
      const hrs = getByPath(ctx.content, 'global.workingHours') || '';
      return `${co} — ${addr} | ${hrs}`;
    },
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      setByPath(ctx.content, 'footer.officeSummary', v);
    },
  },
  {
    sheet: SHEET_CONTENT,
    item: '[Footer] Kolom Kontak',
    targetPath: 'footer.contactSummary',
    get: (ctx) => {
      const phone = getByPath(ctx.content, 'global.phone') || '+62 822-1102-0022';
      const email = getByPath(ctx.content, 'global.email') || 'hello@selecoproject.com';
      return `Telepon / WhatsApp: ${phone} | Email Resmi: ${email}`;
    },
    set: (ctx, value) => {
      const v = cleanExcelValue(value);
      setByPath(ctx.content, 'footer.contactSummary', v);
    },
  },
  simpleTextRule(SHEET_CONTENT, '[Footer] Teks Copyright', 'footer.copyrightText'),

  // === 13. HALAMAN /tentang ===
  simpleTextRule(SHEET_CONTENT, '[/tentang] Badge Header', 'pages.tentang.badge', 'Mengenal SELECO'),
  simpleTextRule(SHEET_CONTENT, '[/tentang] Judul Utama (H1)', 'pages.tentang.title', 'Integritas Profesional, Komitmen terhadap Kepastian'),
  simpleTextRule(SHEET_CONTENT, '[/tentang] Deskripsi Header', 'pages.tentang.description', 'Kenali visi, nilai, standar profesional, dan tim di balik PT SELECO SWAKARYA NUSANTARA. Sebagai mitra layanan terintegrasi, kami mendukung kebutuhan dan pertumbuhan bisnis Anda melalui berbagai bidang keahlian di seluruh Indonesia.'),
  simpleTextRule(SHEET_CONTENT, '[/tentang] CTA Bawah — Judul', 'pages.tentang.ctaTitle', 'Mari Diskusikan Kebutuhan Bisnis Anda'),
  simpleTextRule(SHEET_CONTENT, '[/tentang] CTA Bawah — Subjudul', 'pages.tentang.ctaSubtitle', 'Dapatkan pendampingan profesional melalui konsultasi awal secara langsung maupun virtual. #YouBetterWithUs'),
  simpleTextRule(SHEET_CONTENT, '[/tentang] CTA Bawah — Tombol', 'pages.tentang.ctaButtonText', 'Hubungi Kami'),

  // === 14. HALAMAN /layanan ===
  simpleTextRule(SHEET_CONTENT, '[/layanan] Badge Header', 'pages.layanan.badge', 'Satu Direktori untuk Beragam Kebutuhan Bisnis'),
  simpleTextRule(SHEET_CONTENT, '[/layanan] Judul Utama (H1)', 'pages.layanan.title', 'Temukan 445+ Layanan Legal dan Korporasi'),
  simpleTextRule(SHEET_CONTENT, '[/layanan] Deskripsi Header', 'pages.layanan.description', 'Temukan solusi yang relevan melalui lima kategori layanan utama, yaitu Perizinan OSS RBA, Keimigrasian & TKA, Perpajakan, Pertanahan, serta Ketenagakerjaan & SDM. Apabila kebutuhan Anda belum tercantum, tim kami siap membantu mengidentifikasi solusi yang tepat.'),
  simpleTextRule(SHEET_CONTENT, '[/layanan] Kotak Statistik Kanan', 'pages.layanan.statLabel', 'Pilihan Layanan Profesional'),

  // === 15. HALAMAN /insight ===
  simpleTextRule(SHEET_CONTENT, '[/insight] Badge Header', 'pages.insight.badge', 'Sentral Edukasi & Publikasi SELECO'),
  simpleTextRule(SHEET_CONTENT, '[/insight] Judul Utama (H1)', 'pages.insight.title', 'Wawasan & Analisis Bisnis & Regulasi'),
  simpleTextRule(SHEET_CONTENT, '[/insight] Deskripsi Header', 'pages.insight.description', 'Kajian mendalam seputar legalitas korporasi, perizinan OSS RBA, keimigrasian TKA, kepatuhan pajak, hak atas tanah BPN, hingga manajemen ketenagakerjaan di Indonesia.'),
  articleFieldRule('[Artikel 1] Judul Artikel', 0, 'title'),
  articleFieldRule('[Artikel 1] Kategori & Penulis', 0, 'metaLine'),
  articleFieldRule('[Artikel 1] Ringkasan (Excerpt)', 0, 'excerpt'),
  articleFieldRule('[Artikel 1] Gambar Cover', 0, 'coverImage'),
  articleFieldRule('[Artikel 2] Judul Artikel', 1, 'title'),
  articleFieldRule('[Artikel 2] Kategori & Penulis', 1, 'metaLine'),
  articleFieldRule('[Artikel 2] Ringkasan (Excerpt)', 1, 'excerpt'),
  articleFieldRule('[Artikel 2] Gambar Cover', 1, 'coverImage'),
  articleFieldRule('[Artikel 3] Judul Artikel', 2, 'title'),
  articleFieldRule('[Artikel 3] Kategori & Penulis', 2, 'metaLine'),
  articleFieldRule('[Artikel 3] Ringkasan (Excerpt)', 2, 'excerpt'),
  articleFieldRule('[Artikel 3] Gambar Cover', 2, 'coverImage'),

  // === 16. HALAMAN /kontak ===
  simpleTextRule(SHEET_CONTENT, '[/kontak] Badge Header', 'pages.kontak.badge', 'LAYANAN KONSULTASI'),
  simpleTextRule(SHEET_CONTENT, '[/kontak] Judul Utama (H1)', 'pages.kontak.title', 'Pendampingan Strategis untuk Kebutuhan Bisnis'),
  simpleTextRule(SHEET_CONTENT, '[/kontak] Deskripsi Header', 'pages.kontak.description', 'Dapatkan arahan profesional terkait aspek perizinan, keimigrasian, perpajakan, pertanahan, dan pengelolaan SDM perusahaan. Seluruh kebutuhan Anda didampingi melalui satu kemitraan layanan terpadu.'),

  // === 17. MODE MAINTENANCE & TEAM ===
  simpleTextRule(SHEET_CONTENT, '[Maintenance] Badge', 'siteMode.badgeText'),
  simpleTextRule(SHEET_CONTENT, '[Maintenance] Judul', 'siteMode.title'),
  simpleTextRule(SHEET_CONTENT, '[Maintenance] Subjudul', 'siteMode.subtitle'),
  {
    sheet: SHEET_CONTENT,
    item: '[Maintenance] Estimasi & Tombol',
    targetPath: 'siteMode.estimatedDate',
    get: (ctx) => {
      const est = getByPath(ctx.content, 'siteMode.estimatedDate') || '';
      const btn = getByPath(ctx.content, 'siteMode.whatsappText') || '';
      return `${est} | ${btn}`;
    },
    set: (ctx, value) => {
      const parts = cleanExcelValue(value).split('|').map((s) => s.trim());
      if (parts[0]) setByPath(ctx.content, 'siteMode.estimatedDate', parts[0]);
      if (parts[1]) {
        const cleanBtn = parts[1].replace(/^Tombol:\s*/i, '').trim();
        if (cleanBtn) setByPath(ctx.content, 'siteMode.whatsappText', cleanBtn);
      }
    },
  },
  ...[0, 1, 2].map((idx): FieldRule => ({
    sheet: SHEET_CONTENT,
    item: `[Section Tim — HIDDEN] Profil ${idx + 1} (Dummy)`,
    targetPath: `team.members.${idx}`,
    get: (ctx) => {
      const m = getByPath(ctx.content, `team.members.${idx}`);
      return m ? `${m.name || ''} — ${m.role || ''}` : '';
    },
    set: (ctx, value, embeddedImageUrl) => {
      const cleaned = cleanExcelValue(value);
      if (embeddedImageUrl) {
        setByPath(ctx.content, `team.members.${idx}.image`, embeddedImageUrl);
      }
      if (!cleaned) return;
      const parts = cleaned.split(/\s+[—-]\s+/);
      if (parts[0]) setByPath(ctx.content, `team.members.${idx}.name`, parts[0].trim());
      if (parts[1]) setByPath(ctx.content, `team.members.${idx}.role`, parts.slice(1).join(' — ').trim());
    },
  })),

  // === SHEET 2: TITLE & SEO HALAMAN ===
  simpleTextRule(SHEET_SEO, '[Beranda] Meta Title', 'seo.home.metaTitle', 'SELECO – Konsultan Profesional untuk Legalitas dan Pertumbuhan Bisnis', 'seo'),
  simpleTextRule(SHEET_SEO, '[Beranda] Meta Description', 'seo.home.metaDescription', 'Percayakan kebutuhan legalitas dan pengelolaan bisnis kepada SELECO. Kami menghadirkan layanan terintegrasi untuk perizinan usaha, imigrasi, perpajakan, pertanahan, dan ketenagakerjaan bagi klien di seluruh Indonesia. #YouBetterWithUs', 'seo'),
  simpleTextRule(SHEET_SEO, '[Beranda] Meta Keywords', 'seo.home.metaKeywords', 'konsultan bisnis Indonesia, konsultan legalitas perusahaan, konsultan perizinan usaha, konsultan pajak korporasi, konsultan imigrasi KITAS TKA, konsultan BPN, konsultan ketenagakerjaan', 'seo'),
  imageRule(SHEET_SEO, '[Beranda] OpenGraph Image (OG Image)', 'seo.home.ogImage', 'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80'),
  simpleTextRule(SHEET_SEO, '[Tentang Kami] Meta Title', 'seo.about.metaTitle', 'Tentang SELECO | PT SELECO SWAKARYA NUSANTARA', 'seo'),
  simpleTextRule(SHEET_SEO, '[Tentang Kami] Meta Description', 'seo.about.metaDescription', 'Kenali PT SELECO SWAKARYA NUSANTARA, perusahaan konsultan bisnis korporasi yang menghadirkan layanan terintegrasi di bidang hukum, perizinan, perpajakan, keimigrasian, pertanahan, dan ketenagakerjaan di seluruh Indonesia.', 'seo'),
  simpleTextRule(SHEET_SEO, '[Layanan] Meta Title', 'seo.services.metaTitle', 'SELECO | Konsultan Legalitas, Perizinan, Pajak & Korporasi Indonesia', 'seo'),
  simpleTextRule(SHEET_SEO, '[Layanan] Meta Description', 'seo.services.metaDescription', 'PT SELECO SWAKARYA NUSANTARA melalui SELECO menghadirkan layanan konsultasi terintegrasi di bidang perizinan OSS RBA, keimigrasian, perpajakan, pertanahan, dan ketenagakerjaan bagi klien di seluruh Indonesia. #YouBetterWithUs', 'seo'),
  simpleTextRule(SHEET_SEO, '[Insight] Meta Title', 'seo.insight.metaTitle', 'Insight & Informasi SELECO', 'seo'),
  simpleTextRule(SHEET_SEO, '[Insight] Meta Description', 'seo.insight.metaDescription', 'Temukan wawasan bisnis, analisis korporasi, serta perkembangan regulasi terkini untuk mendukung keputusan bisnis yang lebih terarah.', 'seo'),
  simpleTextRule(SHEET_SEO, '[Kontak] Meta Title', 'seo.contact.metaTitle', 'Hubungi SELECO | Konsultasi Profesional untuk Kebutuhan Bisnis', 'seo'),
  simpleTextRule(SHEET_SEO, '[Kontak] Meta Description', 'seo.contact.metaDescription', 'Bangun kemitraan strategis bersama SELECO melalui konsultasi profesional di bidang hukum, perizinan, keimigrasian, perpajakan, pertanahan, dan SDM.', 'seo'),
  articleFieldRule('[Artikel 1] Meta Title', 0, 'metaTitle', SHEET_SEO),
  articleFieldRule('[Artikel 1] Meta Description', 0, 'metaDescription', SHEET_SEO),
  articleFieldRule('[Artikel 2] Meta Title', 1, 'metaTitle', SHEET_SEO),
  articleFieldRule('[Artikel 2] Meta Description', 1, 'metaDescription', SHEET_SEO),
  articleFieldRule('[Artikel 3] Meta Title', 2, 'metaTitle', SHEET_SEO),
  articleFieldRule('[Artikel 3] Meta Description', 2, 'metaDescription', SHEET_SEO),
];

function findRule(sheetName: string, itemLabel: string): FieldRule | undefined {
  const norm = itemLabel.trim().toLowerCase();
  return FIELD_RULES.find(
    (r) => r.sheet === sheetName && r.item.trim().toLowerCase() === norm
  );
}

function readCellString(cell: ExcelJS.Cell): string {
  const val = cell.value;
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    const fmt = String(cell.numFmt || '');
    if (fmt.includes('%')) {
      return `${Math.round(val * 100)}%`;
    }
    return String(val);
  }
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  if (typeof val === 'object') {
    if ('richText' in val && Array.isArray((val as any).richText)) {
      return (val as any).richText.map((rt: any) => rt.text || '').join('');
    }
    if ('text' in val && typeof (val as any).text === 'string') {
      return (val as any).text;
    }
    if ('result' in val) {
      return String((val as any).result ?? '');
    }
    if ('hyperlink' in val && typeof (val as any).hyperlink === 'string') {
      return String((val as any).text || (val as any).hyperlink);
    }
  }
  return String(val);
}

/**
 * Generates an .xlsx buffer using the exact original template design (`siteContentExcelTemplate.xlsx`),
 * updating Column E (`Before`) with the live website values and clearing Column F (`After`) so admins
 * only need to fill the cells they want to change (or edit right in Excel and re-import).
 */
export async function exportSiteContentToExcelBuffer(
  content: SiteContent,
  articles: Article[] = [],
  options: { prefillAfter?: boolean } = {}
): Promise<Buffer> {
  if (!fs.existsSync(SITE_CONTENT_TEMPLATE_PATH)) {
    throw new Error('Template Excel konten web tidak ditemukan di src/data/siteContentExcelTemplate.xlsx.');
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(SITE_CONTENT_TEMPLATE_PATH);

  const ctx: MapperContext = {
    content,
    articles,
  };

  for (const sheetName of [SHEET_CONTENT, SHEET_SEO] as const) {
    const sheet = workbook.getWorksheet(sheetName);
    if (!sheet) continue;

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const itemText = readCellString(row.getCell(2)).trim();
      if (!itemText) return;
      const rule = findRule(sheetName, itemText);
      if (!rule) return;

      const currentVal = rule.get(ctx);
      const beforeCell = row.getCell(5);
      const afterCell = row.getCell(6);

      if (currentVal !== '') {
        beforeCell.value = currentVal;
      }

      if (options.prefillAfter) {
        afterCell.value = currentVal || null;
      } else {
        // Leave After blank (preserving exact cell styling/fill/borders) so empty After = keep existing
        afterCell.value = null;
      }
    });
  }

  const arrBuf = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrBuf);
}

function saveEmbeddedExcelImage(
  image: ExcelJS.Image,
  itemLabel: string,
  rowNumber: number
): string | undefined {
  if (!image.buffer) return undefined;
  const uploadDir = path.join(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const ext = (image.extension || 'png').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'png';
  const slug = itemLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const fileName = `excel-${slug}-r${rowNumber}-${Date.now()}.${ext}`;
  const filePath = path.join(uploadDir, fileName);
  fs.writeFileSync(filePath, Buffer.from(image.buffer as any));
  return `/uploads/${fileName}`;
}

/**
 * Parses an uploaded Excel workbook (`Konten & Gambar Website` & `Title & SEO Halaman`),
 * detects all populated changes in Column F (`After`) or embedded images in Column F,
 * and returns a preview diff + updated SiteContent & Article[].
 */
export async function parseSiteContentExcelBuffer(
  fileBuffer: Buffer | ArrayBuffer,
  currentContent: SiteContent,
  currentArticles: Article[] = [],
  saveImagesToDisk = false
): Promise<ParsedSiteContentExcel> {
  const workbook = new ExcelJS.Workbook();
  const buf = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);
  await workbook.xlsx.load(buf as any);

  const updatedContent: SiteContent = JSON.parse(JSON.stringify(currentContent));
  const updatedArticles: Article[] = JSON.parse(JSON.stringify(currentArticles));

  const readCtx: MapperContext = { content: currentContent, articles: currentArticles };
  const writeCtx: MapperContext = { content: updatedContent, articles: updatedArticles };

  const changes: ExcelImportChange[] = [];
  let totalRowsScanned = 0;
  let skippedUnchanged = 0;
  let articlesModified = false;

  for (const sheetName of [SHEET_CONTENT, SHEET_SEO] as const) {
    const sheet = workbook.getWorksheet(sheetName);
    if (!sheet) continue;

    // Index embedded images placed inside Column F (nativeCol === 5, 0-based)
    const colFImages = new Map<number, ExcelJS.Image>();
    for (const imgPlacement of sheet.getImages()) {
      const col = Math.round(imgPlacement.range?.tl?.nativeCol ?? -1);
      const row0 = Math.round(imgPlacement.range?.tl?.nativeRow ?? -1);
      if (col === 5 && row0 >= 1) {
        const media = workbook.getImage(Number(imgPlacement.imageId));
        if (media) colFImages.set(row0 + 1, media);
      }
    }

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const noText = readCellString(row.getCell(1)).trim();
      const itemText = readCellString(row.getCell(2)).trim();
      if (!itemText) return;

      const rule = findRule(sheetName, itemText);
      if (!rule) return;

      totalRowsScanned++;

      const afterRaw = readCellString(row.getCell(6));
      const afterCleaned = cleanExcelValue(afterRaw);
      const embeddedImg = colFImages.get(rowNumber);

      if (!afterCleaned && !embeddedImg) return;

      let embeddedImageUrl: string | undefined;
      if (embeddedImg) {
        if (saveImagesToDisk) {
          embeddedImageUrl = saveEmbeddedExcelImage(embeddedImg, itemText, rowNumber);
        } else {
          embeddedImageUrl = `[Gambar Baru dari Excel Baris ${rowNumber}]`;
        }
      }

      const currentVal = cleanExcelValue(rule.get(readCtx));
      const effectiveAfter = embeddedImageUrl
        ? embeddedImageUrl
        : rule.type === 'image'
        ? normalizeImageInput(afterCleaned)
        : afterCleaned;

      if (!effectiveAfter) return;
      if (effectiveAfter === currentVal) {
        skippedUnchanged++;
        return;
      }

      rule.set(writeCtx, effectiveAfter, embeddedImageUrl);
      if (rule.type === 'article' || rule.targetPath.startsWith('articles[')) {
        articlesModified = true;
      }

      changes.push({
        sheet: sheetName,
        row: rowNumber,
        no: noText,
        item: rule.item,
        targetPath: rule.targetPath,
        before: currentVal || '(kosong)',
        after: effectiveAfter,
        type: rule.type || 'text',
      });
    });
  }

  return {
    updatedContent,
    updatedArticles,
    articlesModified,
    changes,
    totalRowsScanned,
    skippedUnchanged,
  };
}
