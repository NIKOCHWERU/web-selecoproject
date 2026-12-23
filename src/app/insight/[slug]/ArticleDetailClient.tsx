'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  User,
  Tag,
  ArrowLeft,
  Clock,
  Phone,
  ChevronRight,
  Info,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  Quote,
  ArrowRight,
  Download,
  FileText,
  MessageCircle,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { Article, GutenbergBlock } from '@/types/article';
import { useContent } from '@/context/ContentContext';

const fadeInUp: any = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80';

const formatDateLong = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

const formatDateShort = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

function RenderGutenbergBlock({
  block,
  onImageClick,
  listStart,
}: {
  block: GutenbergBlock;
  onImageClick: (src: string) => void;
  listStart?: number;
}) {
  const alignClass = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
  }[block.content.align || 'left'];

  switch (block.type) {
    case 'heading': {
      const level = block.content.level || 2;
      const text = block.content.text || '';
      if (level === 2) {
        return (
          <h2
            className={`font-sans text-xl sm:text-2xl font-bold text-[#0a1420] mt-8 mb-3 leading-snug ${alignClass}`}
          >
            {text}
          </h2>
        );
      }
      if (level === 3) {
        return (
          <h3
            className={`font-sans text-lg sm:text-xl font-bold text-[#0a1420] mt-6 mb-2.5 leading-snug ${alignClass}`}
          >
            {text}
          </h3>
        );
      }
      return (
        <h4
          className={`font-sans text-base sm:text-lg font-bold text-[#0a1420] mt-4 mb-2 ${alignClass}`}
        >
          {text}
        </h4>
      );
    }

    case 'paragraph': {
      return (
        <p
          className={`text-gray-700 text-base leading-[1.85] mb-5 font-normal ${alignClass} whitespace-pre-line`}
        >
          {block.content.text}
        </p>
      );
    }

    case 'image': {
      const imgUrl = block.content.url || '';
      return (
        <figure className="my-7">
          <div
            className="overflow-hidden rounded-xl border border-gray-200 bg-gray-100 cursor-pointer shadow-sm"
            onClick={() => imgUrl && onImageClick(imgUrl)}
          >
            <img
              src={imgUrl}
              alt={block.content.alt || 'Ilustrasi Artikel SELECO'}
              className="w-full h-auto max-h-[520px] object-cover hover:scale-[1.02] transition-transform duration-300"
            />
          </div>
          {block.content.caption && (
            <figcaption className="text-center text-xs text-gray-500 mt-2.5 italic">
              {block.content.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    case 'quote': {
      return (
        <blockquote className="my-7 px-6 py-5 bg-[#fdfbf6] border-l-4 border-[#dfa82e] rounded-r-xl">
          <Quote className="w-7 h-7 text-[#dfa82e]/60 mb-2" />
          <p className="font-serif text-lg italic text-[#0a1420] leading-relaxed">
            &ldquo;{block.content.text}&rdquo;
          </p>
          {(block.content.author || block.content.cite) && (
            <div className="mt-3 text-xs font-semibold tracking-wide text-[#0a1420]">
              &mdash; {block.content.author}{' '}
              {block.content.cite && (
                <span className="text-gray-500 font-normal">
                  ({block.content.cite})
                </span>
              )}
            </div>
          )}
        </blockquote>
      );
    }

    case 'list': {
      const items: string[] = block.content.items || [];
      if (block.content.listType === 'ordered') {
        const startNum = listStart ?? block.content.start ?? 1;
        return (
          <ol
            start={startNum}
            className="list-decimal list-outside space-y-2 my-5 pl-6 text-gray-700 text-base leading-relaxed"
          >
            {items.map((item, idx) => (
              <li key={idx} className="pl-1">
                {item}
              </li>
            ))}
          </ol>
        );
      }
      return (
        <ul className="list-disc list-outside space-y-2 my-5 pl-6 text-gray-700 text-base leading-relaxed marker:text-[#dfa82e]">
          {items.map((item, idx) => (
            <li key={idx} className="pl-1">
              {item}
            </li>
          ))}
        </ul>
      );
    }

    case 'callout': {
      const type = block.content.calloutType || 'info';
      const styles = {
        info: {
          bg: 'bg-blue-50/70 border-blue-200 text-blue-950',
          icon: <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />,
        },
        warning: {
          bg: 'bg-amber-50/70 border-amber-200 text-amber-950',
          icon: (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          ),
        },
        success: {
          bg: 'bg-emerald-50/70 border-emerald-200 text-emerald-950',
          icon: (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ),
        },
        tip: {
          bg: 'bg-[#dfa82e]/10 border-[#dfa82e]/30 text-amber-950',
          icon: <Lightbulb className="w-5 h-5 text-[#b88917] shrink-0 mt-0.5" />,
        },
      }[type];

      return (
        <div
          className={`my-6 p-5 rounded-xl border ${styles.bg} flex items-start gap-3.5`}
        >
          {styles.icon}
          <div>
            {block.content.title && (
              <h5 className="font-bold text-sm sm:text-base mb-1 text-[#0a1420]">
                {block.content.title}
              </h5>
            )}
            <p className="text-sm sm:text-base leading-relaxed opacity-90">
              {block.content.text}
            </p>
          </div>
        </div>
      );
    }

    case 'table': {
      const headers: string[] = block.content.headers || [
        'Parameter Regulasi',
        'Ketentuan / Syarat',
        'Keterangan',
      ];
      const rows: string[][] = block.content.rows || [];
      return (
        <div className="my-7 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          {block.content.title && (
            <div className="px-5 py-3 bg-gray-50 text-[#0a1420] text-xs font-bold tracking-wide border-b border-gray-200">
              {block.content.title}
            </div>
          )}
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-[#0a1420] font-bold text-xs tracking-wide">
              <tr>
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className="px-4 py-3 border-r border-gray-200 last:border-r-0"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="hover:bg-gray-50/70 transition-colors"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-4 py-3 border-r border-gray-100 last:border-r-0 text-gray-700"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case 'cta': {
      return (
        <div className="my-8 bg-gray-50 text-[#0a1420] rounded-xl p-6 sm:p-7 border border-gray-200 relative overflow-hidden">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#dfa82e]" />
          <div className="pl-3 sm:pl-4 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#b88917]">
              Konsultasi Profesional SELECO
            </span>
            <h4 className="font-serif text-xl sm:text-2xl font-bold text-[#0a1420] leading-tight">
              {block.content.ctaTitle ||
                'Butuh Pendampingan Terkait Topik Regulasi Ini?'}
            </h4>
            <p className="text-xs sm:text-sm text-gray-600 max-w-xl leading-relaxed">
              {block.content.ctaDescription ||
                'Diskusikan kebutuhan perizinan usaha, kepatuhan imigrasi TKA, pajak, atau pertanahan Anda bersama tim konsultan kami.'}
            </p>
            <div className="pt-2">
              <a
                href={block.content.ctaButtonUrl || '/kontak'}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f2034] hover:bg-[#dfa82e] hover:text-[#0a1420] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>
                  {block.content.ctaButtonText || 'Jadwalkan Konsultasi'}
                </span>
              </a>
            </div>
          </div>
        </div>
      );
    }

    case 'fileDownload': {
      return (
        <div className="my-6 p-4 sm:p-5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-4 hover:border-[#dfa82e]/60 transition-colors">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#0f2034] text-[#dfa82e] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-xs sm:text-sm text-[#0a1420] truncate">
                {block.content.fileName || 'Dokumen Regulasi Terkait.pdf'}
              </p>
              <p className="text-xs text-gray-500">
                {block.content.fileType || 'Dokumen Resmi'} &bull;{' '}
                {block.content.fileSize || 'PDF'}
              </p>
            </div>
          </div>
          {block.content.downloadUrl && (
            <a
              href={block.content.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="px-4 py-2 bg-white border border-gray-300 hover:border-[#dfa82e] hover:text-[#b88917] text-xs font-semibold rounded-lg flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </a>
          )}
        </div>
      );
    }

    case 'divider': {
      return (
        <div className="my-8 flex items-center justify-center gap-2">
          <div className="h-[1px] bg-gray-200 flex-grow" />
          <div className="w-2 h-2 rounded-full bg-[#dfa82e]" />
          <div className="h-[1px] bg-gray-200 flex-grow" />
        </div>
      );
    }

    case 'code': {
      return (
        <div className="my-6 rounded-xl bg-[#0a1420] p-4 font-mono text-xs sm:text-sm text-[#dfa82e] overflow-x-auto border border-white/10">
          <pre>{block.content.code}</pre>
        </div>
      );
    }

    default:
      return null;
  }
}

interface ArticleDetailClientProps {
  article: Article;
  relatedArticles: Article[];
}

export default function ArticleDetailClient({
  article,
  relatedArticles,
}: ArticleDetailClientProps) {
  const { content } = useContent();
  const waNum = content?.global?.whatsappNumber || '6282211020022';

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentImage, setCurrentImage] = useState('');

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen]);

  const openLightbox = (imgSrc: string) => {
    setCurrentImage(imgSrc);
    setLightboxOpen(true);
  };

  const coverUrl = article.coverImage || DEFAULT_COVER;

  return (
    <div className="pt-14 sm:pt-16 pb-16 bg-[#F8F9FA] min-h-screen font-sans text-[#0a1420]">
      {/* Breadcrumb Strip */}
      <div className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 max-w-6xl py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
          <div className="flex items-center gap-1.5 min-w-0">
            <Link href="/" className="hover:text-[#b88917] transition-colors">
              Beranda
            </Link>
            <ChevronRight size={13} className="text-gray-400 shrink-0" />
            <Link
              href="/insight"
              className="hover:text-[#b88917] transition-colors"
            >
              Insight &amp; Artikel
            </Link>
            <ChevronRight size={13} className="text-gray-400 shrink-0" />
            <span className="text-[#0a1420] font-semibold truncate">
              {article.category || 'Insight'}
            </span>
          </div>
          <Link
            href="/insight"
            className="inline-flex items-center text-[#0a1420] hover:text-[#b88917] transition-colors font-bold uppercase tracking-wider gap-1.5 shrink-0"
          >
            <ArrowLeft size={14} /> Kembali ke Artikel
          </Link>
        </div>
      </div>

      {/* Main 2-Column Editorial News Grid */}
      <div className="container mx-auto px-4 max-w-6xl py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT MAIN ARTICLE (8 COLS) */}
          <div className="lg:col-span-8 space-y-8">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeInUp}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 md:p-10"
            >
              {/* Header */}
              <header className="mb-8">
                <div className="flex flex-wrap items-center gap-3 mb-3.5">
                  <span className="bg-[#dfa82e] text-[#0a1420] text-[10px] font-black px-3 py-1 uppercase tracking-[0.2em] rounded">
                    {article.category || 'Insight'}
                  </span>
                  {article.readTime && (
                    <span className="inline-flex items-center gap-1 text-xs text-gray-400 font-medium">
                      <Clock size={13} className="text-[#dfa82e]" />
                      {article.readTime}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-[#0a1420] mb-4 leading-tight">
                  {article.title}
                </h1>

                {article.excerpt && (
                  <p className="text-gray-600 text-base leading-relaxed italic border-l-2 border-[#dfa82e] pl-4 mb-6">
                    {article.excerpt}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 border-y border-gray-100 py-3.5 text-xs text-gray-500">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#0f2034] text-[#dfa82e] flex items-center justify-center shrink-0 border border-[#dfa82e]/30">
                      <User size={16} />
                    </div>
                    <div>
                      <div className="font-bold text-[#0a1420]">
                        {article.author || 'Tim Redaksi SELECO'}
                      </div>
                      {article.authorRole && (
                        <div className="text-[11px] text-gray-400">
                          {article.authorRole}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <Calendar size={14} className="text-[#dfa82e]" />
                    <span className="font-medium text-[#0a1420]">
                      {formatDateLong(article.publishedAt)}
                    </span>
                  </div>
                </div>
              </header>

              {/* Featured Cover Image */}
              <div
                className="mb-8 rounded-xl overflow-hidden shadow-md aspect-video cursor-pointer bg-gray-100"
                onClick={() => openLightbox(coverUrl)}
              >
                <img
                  src={coverUrl}
                  alt={article.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>

              {/* Editorial Article Body */}
              <article className="max-w-none text-gray-800 leading-relaxed font-normal text-base">
                {article.blocks && article.blocks.length > 0 ? (
                  (() => {
                    let orderedCounter = 0;
                    return article.blocks.map((block) => {
                      let resolvedStart: number | undefined = undefined;
                      if (
                        block.type === 'heading' ||
                        block.type === 'divider' ||
                        block.type === 'cta'
                      ) {
                        orderedCounter = 0;
                      } else if (
                        block.type === 'list' &&
                        block.content.listType === 'ordered'
                      ) {
                        const count = (block.content.items || []).length;
                        if (typeof block.content.start === 'number' && block.content.start > 0) {
                          resolvedStart = block.content.start;
                          orderedCounter = resolvedStart + count - 1;
                        } else {
                          resolvedStart = orderedCounter + 1;
                          orderedCounter = resolvedStart + count - 1;
                        }
                      }
                      return (
                        <RenderGutenbergBlock
                          key={block.id}
                          block={block}
                          onImageClick={openLightbox}
                          listStart={resolvedStart}
                        />
                      );
                    });
                  })()
                ) : (
                  <p className="text-gray-500 italic">
                    Konten artikel belum ditambahkan.
                  </p>
                )}
              </article>

              {/* Article Footer Tags */}
              <footer className="mt-10 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-2">
                <Tag size={15} className="text-[#dfa82e] mr-1" />
                <span className="px-3 py-1 rounded-full bg-gray-100 text-[#0a1420] text-xs font-semibold">
                  {article.category || 'Insight'}
                </span>
                {Array.isArray(article.tags) &&
                  article.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-[#dfa82e]/10 text-[#0a1420] border border-[#dfa82e]/30 text-xs font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
              </footer>
            </motion.div>

            {/* Consultation CTA Banner (matching Web NH ConsultationCTA) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="relative overflow-hidden rounded-2xl shadow-xl"
            >
              <div className="absolute inset-0 bg-[#0f2034]" />
              <div className="absolute top-0 right-0 w-64 h-64 bg-[#dfa82e]/10 rounded-full blur-3xl -mr-32 -mt-32" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#dfa82e]/5 rounded-full blur-3xl -ml-32 -mb-32" />

              <div className="relative z-10 p-6 md:p-8 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-[#dfa82e]/20 rounded-xl mb-4">
                  <MessageCircle className="text-[#dfa82e] w-6 h-6" />
                </div>

                <h2 className="text-lg md:text-xl font-bold text-white mb-3 uppercase tracking-widest font-sans">
                  Butuh Konsultasi Korporasi &amp; Legalitas?
                </h2>

                <p className="text-gray-300 text-xs md:text-sm max-w-2xl mx-auto mb-6 leading-relaxed">
                  Jangan biarkan perizinan, keimigrasian, perpajakan, atau
                  urusan pertanahan menghambat bisnis Anda. Tim ahli SELECO siap
                  membantu memberikan solusi strategis dan terpercaya.
                </p>

                <a
                  href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                    `Halo Tim SELECO, saya ingin berkonsultasi mengenai permasalahan bisnis/legalitas setelah membaca artikel: ${article.title}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-[#dfa82e] hover:bg-white text-[#0a1420] font-bold py-3 px-6 text-sm rounded-lg transition-all duration-300 transform hover:scale-105 shadow-md group"
                >
                  Konsultasi Sekarang
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>

                <div className="mt-6 flex items-center justify-center gap-2 text-gray-400 text-xs sm:text-sm">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  Tersedia untuk Konsultasi Online &amp; Tatap Muka
                </div>
              </div>
            </motion.div>
          </div>

          {/* RIGHT STICKY NEWS SIDEBAR (4 COLS) */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            {relatedArticles.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-center justify-between border-b-2 border-[#dfa82e] pb-2.5 mb-4">
                  <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[#0a1420]">
                    Artikel Terkait
                  </h3>
                  <Link
                    href="/insight"
                    className="text-[11px] font-bold text-[#b88917] hover:underline"
                  >
                    Semua &rarr;
                  </Link>
                </div>
                <div className="divide-y divide-gray-100">
                  {relatedArticles.map((relArt, idx) => (
                    <Link
                      href={`/insight/${relArt.slug}`}
                      key={relArt.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3 group"
                    >
                      <span className="font-serif text-xl font-bold text-[#dfa82e]/80 leading-none w-6 shrink-0 pt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#b88917] block mb-0.5 truncate">
                          {relArt.category || 'Insight'}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-[#0a1420] group-hover:text-[#b88917] leading-snug line-clamp-2 transition-colors">
                          {relArt.title}
                        </h4>
                        <span className="text-[11px] text-gray-400 mt-1 block">
                          {formatDateShort(relArt.publishedAt)}
                        </span>
                      </div>
                      <img
                        src={relArt.coverImage || DEFAULT_COVER}
                        alt={relArt.title}
                        className="w-14 h-14 rounded-lg object-cover shrink-0 border border-gray-100"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#0f2034] text-white rounded-xl border border-[#dfa82e]/30 shadow-lg p-6">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#dfa82e] block mb-2">
                Sentral Edukasi &amp; Regulasi
              </span>
              <h3 className="text-lg font-serif font-bold text-white mb-2">
                Butuh Pendampingan Profesional?
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed mb-5">
                Konsultasikan kebutuhan legalitas perusahaan, perizinan OSS RBA,
                pajak, imigrasi, dan pertanahan bersama tim konsultan SELECO.
              </p>
              <a
                href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                  `Halo Tim SELECO, saya ingin berkonsultasi terkait artikel: ${article.title}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-lg bg-[#dfa82e] text-[#0a1420] font-bold text-xs uppercase tracking-widest text-center hover:bg-white transition-all flex items-center justify-center gap-2"
              >
                <Phone size={14} /> Konsultasi via WhatsApp
              </a>
            </div>
          </aside>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 text-white/70 hover:text-white transition-colors cursor-pointer p-2"
            aria-label="Tutup gambar"
          >
            <X size={28} />
          </button>
          <img
            src={currentImage}
            alt="Pratinjau gambar artikel"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
