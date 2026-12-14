import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, ArrowRight, BookOpen, Clock, Calendar } from 'lucide-react';
import { getArticles } from '@/lib/articleService';

export const metadata: Metadata = {
  title: 'Insight & Informasi SELECO',
  description: 'Temukan wawasan bisnis, analisis korporasi, serta perkembangan regulasi terkini untuk mendukung keputusan bisnis yang lebih terarah.',
};

export const dynamic = 'force-dynamic';

export default function InsightPage() {
  const publishedArticles = getArticles('published');

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Page Hero Banner */}
      <div className="bg-gradient-to-b from-[#142740] to-[#0a1420] text-white border-b border-[#dfa82e]/25 pt-28 pb-12">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
            <Link href="/" className="hover:text-[#dfa82e] transition-colors">Beranda</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#dfa82e] font-semibold">Insight</span>
          </div>
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/20 border border-[#dfa82e]/40 rounded-full text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-3">
              <BookOpen className="w-3.5 h-3.5" /> PUBLIKASI &amp; REGULASI
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight uppercase">
              Perspektif Strategis untuk Dinamika Bisnis
            </h1>
            <div className="w-16 h-1 bg-[#dfa82e] mt-4 mb-4" />
            <p className="text-sm md:text-base text-slate-200 max-w-2xl leading-relaxed font-light">
              Dapatkan wawasan, analisis, dan tinjauan regulasi dari tim profesional kami sebagai referensi dalam menentukan arah dan strategi bisnis.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {publishedArticles.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200 p-6">
            <BookOpen className="w-10 h-10 text-[#b88917] mx-auto mb-2.5 opacity-80" />
            <h3 className="font-serif-title text-lg font-bold text-[#0a1420]">Belum Ada Artikel yang Dipublikasikan</h3>
            <p className="text-xs text-slate-500 mt-1">Silakan tambahkan dan terbitkan artikel melalui Dashboard Admin.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedArticles.map((item) => (
              <Link
                key={item.id}
                href={`/insight/${item.slug}`}
                className="group rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-[#dfa82e]/70 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Full Thumbnail */}
                  <div className="relative h-48 overflow-hidden bg-slate-900 border-b border-slate-200">
                    <img
                      src={item.coverImage || 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80'}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a1420]/60 via-transparent to-[#0a1420]/25 pointer-events-none" />
                    <div className="absolute top-3 left-3">
                      <span className="inline-block bg-[#dfa82e] text-[#0a1420] font-bold px-2.5 py-1 rounded-md text-[11px] tracking-wide shadow-sm">
                        {item.category}
                      </span>
                    </div>
                    <div className="absolute bottom-3 right-3">
                      <span className="text-white text-[11px] bg-[#0a1420]/85 backdrop-blur-sm px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5 border border-white/20 shadow-sm">
                        <Clock className="w-3 h-3 text-[#dfa82e]" />
                        {item.readTime}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <Calendar className="w-3.5 h-3.5 text-[#b88917]" />
                      <span>{item.publishedAt}</span>
                    </div>
                    <h3 className="font-serif-title text-lg font-bold text-[#0a1420] leading-snug mb-2.5 group-hover:text-[#b88917] transition-colors line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="text-slate-600 text-xs sm:text-sm leading-relaxed font-normal line-clamp-3">
                      {item.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 pt-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0a1420] tracking-wide group-hover:text-[#b88917] transition-colors border-t border-slate-100 pt-3.5 w-full">
                    <span>Baca Insight Lengkap</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
