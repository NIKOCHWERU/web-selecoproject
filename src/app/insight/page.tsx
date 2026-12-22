import React from 'react';
import { Metadata } from 'next';
import { getArticles } from '@/lib/articleService';
import ArticlesClient from './ArticlesClient';

export const metadata: Metadata = {
  title: 'Insight & Informasi SELECO',
  description:
    'Temukan wawasan bisnis, analisis korporasi, serta perkembangan regulasi terkini untuk mendukung keputusan bisnis yang lebih terarah.',
};

export const dynamic = 'force-dynamic';

export default function InsightPage() {
  const publishedArticles = getArticles('published');

  return <ArticlesClient initialArticles={publishedArticles} />;
}
