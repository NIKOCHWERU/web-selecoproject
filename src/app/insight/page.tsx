import React from 'react';
import { Metadata } from 'next';
import { getArticles } from '@/lib/articleService';
import { getSiteContent } from '@/lib/contentService';
import ArticlesClient from './ArticlesClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = (getSiteContent() as any)?.seo?.insight || {};
  return {
    title: seo.metaTitle || 'Insight & Informasi SELECO',
    description:
      seo.metaDescription ||
      'Temukan wawasan bisnis, analisis korporasi, serta perkembangan regulasi terkini untuk mendukung keputusan bisnis yang lebih terarah.',
  };
}

export default function InsightPage() {
  const publishedArticles = getArticles('published');

  return <ArticlesClient initialArticles={publishedArticles} />;
}
