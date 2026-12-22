import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getArticleBySlug, getArticles } from '@/lib/articleService';
import ArticleDetailClient from './ArticleDetailClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return {
      title: 'Artikel Tidak Ditemukan | SELECO',
    };
  }

  return {
    title: article.metaTitle || `${article.title} | SELECO Insight`,
    description: article.metaDescription || article.excerpt || article.title,
    keywords: article.focusKeyword
      ? [article.focusKeyword, ...(article.tags || [])]
      : article.tags,
    openGraph: {
      title: article.metaTitle || article.title,
      description: article.metaDescription || article.excerpt,
      images: article.coverImage ? [article.coverImage] : [],
      type: 'article',
      publishedTime: article.publishedAt,
      authors: [article.author],
    },
  };
}

export default async function ArticleDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const allArticles = getArticles('published');
  const relatedArticles = allArticles
    .filter((a) => a.id !== article.id && a.slug !== article.slug)
    .slice(0, 5);

  return (
    <ArticleDetailClient
      article={article}
      relatedArticles={relatedArticles}
    />
  );
}
