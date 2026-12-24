import { Suspense } from 'react';
import { Metadata } from 'next';
import { getSiteContent } from '@/lib/contentService';

export async function generateMetadata(): Promise<Metadata> {
  const seo = (getSiteContent() as any)?.seo?.services || {};
  return {
    title: seo.metaTitle || 'SELECO | Konsultan Legalitas, Perizinan, Pajak & Korporasi Indonesia',
    description:
      seo.metaDescription ||
      'PT SELECO SWAKARYA NUSANTARA melalui SELECO menghadirkan layanan konsultasi terintegrasi di bidang perizinan OSS RBA, keimigrasian, perpajakan, pertanahan, dan ketenagakerjaan bagi klien di seluruh Indonesia. #YouBetterWithUs',
  };
}

export default function LayananLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-navy-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-gold-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-white/60 font-semibold">Memuat direktori layanan...</p>
        </div>
      </div>
    }>
      {children}
    </Suspense>
  );
}
