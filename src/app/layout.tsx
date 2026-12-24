import type { Metadata } from 'next';
import { Nunito_Sans } from 'next/font/google';
import './globals.css';
import React from 'react';
import { ContentProvider } from '@/context/ContentContext';
import { getSiteContent } from '@/lib/contentService';
import SiteWrapper from '@/components/SiteWrapper';

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  style: ['normal', 'italic'],
  display: 'swap',
  adjustFontFallback: false,
  variable: '--font-nunito-sans',
});

export async function generateMetadata(): Promise<Metadata> {
  const content = getSiteContent() as any;
  const homeSeo = content?.seo?.home || {};
  const g = content?.global || {};

  const title =
    homeSeo.metaTitle ||
    'SELECO – Konsultan Profesional untuk Legalitas dan Pertumbuhan Bisnis';
  const description =
    homeSeo.metaDescription ||
    'Percayakan kebutuhan legalitas dan pengelolaan bisnis kepada SELECO. Kami menghadirkan layanan terintegrasi untuk perizinan usaha, imigrasi, perpajakan, pertanahan, dan ketenagakerjaan bagi klien di seluruh Indonesia. #YouBetterWithUs';
  const keywords =
    homeSeo.metaKeywords ||
    'konsultan bisnis Indonesia, konsultan legalitas perusahaan, konsultan perizinan usaha, konsultan pajak korporasi, konsultan imigrasi KITAS TKA, konsultan BPN, konsultan ketenagakerjaan';
  const ogImage =
    homeSeo.ogImage ||
    'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80';

  return {
    title,
    description,
    keywords,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
    openGraph: {
      title,
      description,
      url: `https://${process.env.NEXT_PUBLIC_DOMAIN || 'selecoproject.com'}`,
      siteName: g.brandName || 'SELECO PROJECT',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: g.brandName || 'SELECO Corporate Office',
        },
      ],
      locale: 'id_ID',
      type: 'website',
    },
    icons: {
      icon: [
        { url: g.favicon || '/favicon.ico?v=20261224' },
        { url: g.logoIcon || '/logo-icon.png?v=20261224', sizes: '512x512', type: 'image/png' },
      ],
      shortcut: g.favicon || '/favicon.ico?v=20261224',
      apple: [
        { url: g.appleTouchIcon || '/apple-touch-icon.png?v=20261224', sizes: '180x180', type: 'image/png' },
      ],
    },
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialContent = getSiteContent();

  return (
    <html lang="id" className={`${nunitoSans.variable} scroll-smooth`}>
      <body className={`${nunitoSans.className} bg-gray-50 text-[#0a1420] antialiased min-h-screen flex flex-col justify-between selection:bg-[#dfa82e]/20 selection:text-[#0a1420]`}>
        <ContentProvider initialContent={initialContent}>
          <SiteWrapper>{children}</SiteWrapper>
        </ContentProvider>
      </body>
    </html>
  );
}
