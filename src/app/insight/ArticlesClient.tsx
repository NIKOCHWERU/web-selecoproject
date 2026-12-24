'use client';

import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Search,
  Phone,
  BookOpen,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Article } from '@/types/article';
import { useContent } from '@/context/ContentContext';

const fadeInUp: any = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

const DEFAULT_COVER =
  'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80';

const formatDate = (dateStr: string) => {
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

interface ArticlesClientProps {
  initialArticles: Article[];
}

export default function ArticlesClient({ initialArticles }: ArticlesClientProps) {
  const { content } = useContent();
  const waNum = content?.global?.whatsappNumber || '6282211020022';
  const pageInsight = (content as any)?.pages?.insight || {};

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const articles = initialArticles;

  const categoriesWithCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    articles.forEach((a) => {
      const cat = a.category || 'Umum';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return counts;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      const cat = a.category || 'Umum';
      const matchesCat = selectedCategory === 'all' || cat === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (a.title || '').toLowerCase().includes(q) ||
        (a.excerpt || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q) ||
        (a.tags || []).some((tag) => tag.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [articles, selectedCategory, searchQuery]);

  const featuredArticle = useMemo(() => {
    if (filteredArticles.length === 0) return null;
    const explicit = filteredArticles.find((a) => a.featured);
    return explicit || filteredArticles[0];
  }, [filteredArticles]);

  const otherArticles = useMemo(() => {
    if (!featuredArticle) return [];
    return filteredArticles.filter((a) => a.id !== featuredArticle.id);
  }, [filteredArticles, featuredArticle]);

  const latestWireArticles = useMemo(() => {
    return articles.slice(0, 5);
  }, [articles]);

  const getImageUrl = (art: Article) => {
    return art.coverImage || DEFAULT_COVER;
  };

  return (
    <div className="bg-[#F8F9FA] text-[#0a1420] min-h-screen font-sans pt-14 sm:pt-16">
      {/* 1. NEWS MASTHEAD & SEARCH BAR */}
      <section className="bg-[#0f2034] text-white border-b-2 border-[#dfa82e]">
        <div className="container mx-auto px-4 max-w-6xl py-8 md:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#dfa82e] mb-2">
                <span className="w-2 h-2 rounded-full bg-[#dfa82e]" />
                <span>{pageInsight.badge || 'Sentral Edukasi & Publikasi SELECO'}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-white leading-tight">
                {pageInsight.title || (
                  <>
                    Wawasan <span className="font-sans font-bold">&amp;</span> Analisis{' '}
                    <span className="text-[#dfa82e]">
                      Bisnis <span className="font-sans font-bold">&amp;</span> Regulasi
                    </span>
                  </>
                )}
              </h1>
              <p className="text-gray-300 text-sm mt-2.5 leading-relaxed font-light">
                {pageInsight.description ||
                  'Kajian mendalam seputar legalitas korporasi, perizinan OSS RBA, keimigrasian TKA, kepatuhan pajak, hak atas tanah BPN, hingga manajemen ketenagakerjaan di Indonesia.'}
              </p>
            </div>

            <div className="w-full lg:w-96 shrink-0">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#dfa82e]/80 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari artikel (OSS RBA, HGB, BPN, Pajak, KITAS)..."
                  className="w-full pl-10 pr-9 py-3 rounded-lg bg-[#0a1420] border border-white/20 focus:border-[#dfa82e] text-white placeholder-gray-400 text-xs focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-1 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Newspaper Section / Category Strip */}
        <div className="bg-[#0a1420] border-t border-white/10">
          <div className="container mx-auto px-4 max-w-6xl flex items-center lg:flex-wrap gap-1.5 overflow-x-auto no-scrollbar py-2.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#dfa82e] text-[#0a1420]'
                  : 'text-gray-300 hover:text-[#dfa82e]'
              }`}
            >
              Semua Topik ({articles.length})
            </button>
            {Object.entries(categoriesWithCounts).map(([catName, count]) => (
              <button
                key={catName}
                type="button"
                onClick={() => setSelectedCategory(catName)}
                className={`px-3.5 py-1.5 rounded font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === catName
                    ? 'bg-[#dfa82e] text-[#0a1420]'
                    : 'text-gray-300 hover:text-[#dfa82e]'
                }`}
              >
                {catName} ({count})
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. FRONT-PAGE NEWS GRID (8 COLS MAIN + 4 COLS STICKY SIDEBAR) */}
      <section className="container mx-auto px-4 max-w-6xl py-8 md:py-12">
        {filteredArticles.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-gray-200 shadow-sm px-6">
            <BookOpen size={40} className="text-[#dfa82e]/60 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#0a1420] mb-1">
              Artikel Tidak Ditemukan
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-5">
              Tidak ada artikel yang sesuai dengan pencarian atau filter
              kategori Anda. Coba kata kunci lain atau tampilkan semua topik.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="px-5 py-2.5 rounded-lg bg-[#0f2034] text-[#dfa82e] font-bold text-xs uppercase tracking-wider hover:bg-[#dfa82e] hover:text-[#0a1420] transition-colors cursor-pointer"
            >
              Reset Filter Pencarian
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT / MAIN NEWS COLUMN (8 COLS) */}
            <div className="lg:col-span-8 space-y-8">
              {/* LEAD HEADLINE STORY */}
              {featuredArticle && (
                <motion.article
                  initial="hidden"
                  animate="visible"
                  variants={fadeInUp}
                  className="group bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg hover:border-[#dfa82e]/60 transition-all"
                >
                  <Link
                    href={`/insight/${featuredArticle.slug}`}
                    className="block"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-[#0a1420]">
                      <img
                        src={getImageUrl(featuredArticle)}
                        alt={featuredArticle.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0a1420]/95 via-[#0a1420]/35 to-transparent" />

                      <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded bg-[#dfa82e] text-[#0a1420] text-[10px] font-black uppercase tracking-widest shadow">
                          {featuredArticle.featured
                            ? 'Headline'
                            : 'Artikel Utama'}
                        </span>
                        <span className="px-3 py-1 rounded bg-[#0a1420]/90 text-[#dfa82e] border border-[#dfa82e]/40 text-[10px] font-bold uppercase tracking-wider">
                          {featuredArticle.category || 'Insight'}
                        </span>
                      </div>

                      <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 md:p-8 text-white">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-gray-300 mb-2">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} className="text-[#dfa82e]" />
                            {formatDate(featuredArticle.publishedAt)}
                          </span>
                          <span>&bull;</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} className="text-[#dfa82e]" />
                            {featuredArticle.readTime || '4 menit baca'}
                          </span>
                          <span>&bull;</span>
                          <span className="text-[#dfa82e] font-semibold">
                            {featuredArticle.author || 'Tim Redaksi SELECO'}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-serif font-bold leading-snug text-white group-hover:text-[#dfa82e] transition-colors">
                          {featuredArticle.title}
                        </h2>
                      </div>
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-gray-100">
                      <p className="text-gray-600 text-sm leading-relaxed line-clamp-3 flex-1">
                        {featuredArticle.excerpt}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-[#0a1420] group-hover:text-[#dfa82e] font-bold text-xs uppercase tracking-wider shrink-0 transition-colors">
                        Baca Selengkapnya <ArrowRight size={14} />
                      </span>
                    </div>
                  </Link>
                </motion.article>
              )}

              {/* HORIZONTAL NEWS FEED LIST */}
              {otherArticles.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-3 border-b-2 border-[#0a1420] pb-2.5 mb-5">
                    <h3 className="text-base md:text-lg font-black uppercase tracking-wider text-[#0a1420] flex items-center gap-2.5">
                      <span className="w-1.5 h-5 bg-[#dfa82e] inline-block" />
                      <span>Koleksi Artikel &amp; Kajian Regulasi</span>
                    </h3>
                    <span className="text-xs text-gray-500 font-semibold shrink-0">
                      {searchQuery
                        ? `"${searchQuery}" (${otherArticles.length})`
                        : `Menampilkan ${otherArticles.length} artikel`}
                    </span>
                  </div>

                  <div className="divide-y divide-gray-200 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    {otherArticles.map((art) => (
                      <Link
                        key={art.id}
                        href={`/insight/${art.slug}`}
                        className="group p-5 sm:p-6 flex flex-col sm:flex-row gap-5 hover:bg-gray-50/90 transition-colors block"
                      >
                        <div className="sm:w-52 md:w-56 aspect-[16/10] sm:aspect-auto sm:h-36 rounded-lg overflow-hidden shrink-0 bg-gray-100">
                          <img
                            src={getImageUrl(art)}
                            alt={art.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] mb-1.5">
                              <span className="font-extrabold uppercase tracking-wider text-[#b88917]">
                                {art.category || 'Insight'}
                              </span>
                              <span className="text-gray-300">&bull;</span>
                              <span className="text-gray-500">
                                {formatDate(art.publishedAt)}
                              </span>
                              {art.readTime && (
                                <>
                                  <span className="text-gray-300">&bull;</span>
                                  <span className="text-gray-500">
                                    {art.readTime}
                                  </span>
                                </>
                              )}
                            </div>
                            <h4 className="text-base sm:text-lg font-serif font-bold text-[#0a1420] group-hover:text-[#b88917] transition-colors leading-snug mb-2 line-clamp-2">
                              {art.title}
                            </h4>
                            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-2 mb-3">
                              {art.excerpt}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-3 text-xs pt-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <img
                                src="/logo-seleco.png"
                                alt={art.author || 'SELECO'}
                                className="h-5 w-8 rounded object-contain border border-[#dfa82e]/40 bg-[#0f2034] px-1 py-0.5 shrink-0"
                              />
                              <span className="text-gray-500 font-medium truncate">
                                {art.author || 'Tim Redaksi SELECO'}
                              </span>
                            </div>
                            <span className="text-[#0a1420] group-hover:text-[#b88917] font-bold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-colors">
                              Baca <ArrowRight size={12} />
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT NEWS SIDEBAR (4 COLS, STICKY) */}
            <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
              {/* Artikel Terbaru Numbered Wire */}
              {latestWireArticles.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                  <div className="flex items-center justify-between border-b-2 border-[#dfa82e] pb-2.5 mb-4">
                    <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[#0a1420]">
                      Artikel Terbaru
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#b88917]">
                      Update
                    </span>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {latestWireArticles.map((art, idx) => (
                      <Link
                        key={art.id}
                        href={`/insight/${art.slug}`}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3 group"
                      >
                        <span className="font-serif text-xl font-bold text-[#dfa82e]/80 leading-none w-6 shrink-0 pt-0.5">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#b88917] block mb-0.5 truncate">
                            {art.category || 'Insight'}
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0a1420] group-hover:text-[#b88917] leading-snug line-clamp-2 transition-colors">
                            {art.title}
                          </h4>
                          <span className="text-[11px] text-gray-400 mt-1 block">
                            {formatDate(art.publishedAt)}
                          </span>
                        </div>
                        <img
                          src={getImageUrl(art)}
                          alt={art.title}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 border border-gray-100"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Kategori Populer Box */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-black uppercase tracking-[0.18em] text-[#0a1420] border-b border-gray-200 pb-2.5 mb-4">
                  Kategori Topik
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-[#0f2034] text-[#dfa82e] border-[#0f2034]'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#dfa82e] hover:text-[#0a1420]'
                    }`}
                  >
                    Semua Kategori ({articles.length})
                  </button>
                  {Object.entries(categoriesWithCounts).map(
                    ([catName, count]) => (
                      <button
                        key={catName}
                        type="button"
                        onClick={() => setSelectedCategory(catName)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          selectedCategory === catName
                            ? 'bg-[#0f2034] text-[#dfa82e] border-[#0f2034]'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#dfa82e] hover:text-[#0a1420]'
                        }`}
                      >
                        {catName} ({count})
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Compact Consultation CTA Card */}
              <div className="bg-[#0f2034] text-white rounded-xl border border-[#dfa82e]/30 shadow-lg p-6">
                <span className="inline-block px-2.5 py-1 rounded bg-[#dfa82e]/15 border border-[#dfa82e]/30 text-[#dfa82e] text-[10px] font-bold uppercase tracking-widest mb-3">
                  Konsultasi Langsung
                </span>
                <h3 className="text-lg font-serif font-bold text-white mb-2 leading-snug">
                  Butuh Pendampingan Legalitas atau Perizinan Bisnis?
                </h3>
                <p className="text-gray-300 text-xs leading-relaxed mb-5">
                  Tim konsultan korporasi, perizinan OSS RBA, imigrasi, pajak,
                  dan pertanahan SELECO siap membantu kebutuhan bisnis Anda.
                </p>
                <div className="flex flex-col gap-2.5">
                  <a
                    href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                      'Halo Tim SELECO, saya ingin berkonsultasi terkait kebutuhan legalitas dan perizinan usaha.'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-lg bg-[#dfa82e] text-[#0a1420] font-bold text-xs uppercase tracking-widest text-center hover:bg-white transition-all flex items-center justify-center gap-2"
                  >
                    <Phone size={14} /> Konsultasi via WhatsApp
                  </a>
                  <Link
                    href="/kontak"
                    className="w-full py-3 rounded-lg border border-white/30 text-white font-bold text-xs uppercase tracking-widest text-center hover:bg-white hover:text-[#0a1420] transition-all"
                  >
                    Kirim Pesan Resmi
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
