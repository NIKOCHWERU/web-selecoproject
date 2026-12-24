import Link from 'next/link';
import { Calendar, ArrowRight } from 'lucide-react';
import HomeDynamicSections from '@/components/HomeDynamicSections';
import { getSiteContent } from '@/lib/contentService';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const content = getSiteContent();
  const homeCta = (content as any).homeCta || {};

  return (
    <>
      {/* Dynamic Sections from User Customization & Canva Editor */}
      <HomeDynamicSections />

      {/* Call to Action Banner to Contact Page */}
      <section className="py-12 sm:py-16 bg-[#0a1420] border-t border-[#dfa82e]/30 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/15 border border-[#dfa82e]/35 rounded text-[#dfa82e] text-xs font-bold tracking-wide mb-3">
            <Calendar className="w-3.5 h-3.5 text-[#dfa82e]" /> {homeCta.badge || 'Konsultasi Profesional'}
          </div>
          <h2 className="font-serif-title text-2xl sm:text-3xl lg:text-3xl font-bold mb-3 leading-tight text-white">
            {homeCta.title || 'Wujudkan Kepastian Hukum dan Legalitas bagi Bisnis Anda'}
          </h2>
          <div className="w-12 h-0.5 bg-[#dfa82e] mx-auto mb-4 rounded-full" />
          <p className="text-slate-300 text-xs sm:text-sm max-w-2xl mx-auto mb-6 leading-relaxed font-normal">
            {homeCta.description ||
              'SELECO menghadirkan pendampingan profesional untuk membantu Anda memahami dan memenuhi kebutuhan legalitas usaha, perizinan OSS RBA, serta layanan retainer korporasi melalui solusi yang terarah dan terintegrasi.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Link
              href="/kontak"
              className="w-full sm:w-auto px-5 py-2.5 sm:px-6 sm:py-3 bg-[#dfa82e] hover:bg-white text-[#0a1420] font-bold text-xs tracking-wide rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" /> {homeCta.primaryButtonText || 'Jadwalkan Konsultasi'}
            </Link>
            <Link
              href="/tentang"
              className="w-full sm:w-auto px-5 py-2.5 sm:px-6 sm:py-3 bg-transparent border border-white/25 text-white hover:bg-white hover:text-[#0a1420] font-bold text-xs tracking-wide rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {homeCta.secondaryButtonText || 'Kenali Profil SELECO'} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
