'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface GrapesPageRendererProps {
  html: string;
  css?: string;
}

/**
 * Renders HTML & CSS saved from the GrapesJS studio editor on public routes,
 * preserving SPA navigation for internal links and video autoplay.
 */
export default function GrapesPageRenderer({ html, css }: GrapesPageRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    root.querySelectorAll('video').forEach((video) => {
      video.muted = true;
      video.play().catch(() => {});
    });

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('/') && !href.startsWith('//') && anchor.target !== '_blank') {
        e.preventDefault();
        router.push(href);
      }
    };

    root.addEventListener('click', handleClick);
    return () => root.removeEventListener('click', handleClick);
  }, [html, router]);

  return (
    <div className="grapes-live-page w-full">
      {css ? <style dangerouslySetInnerHTML={{ __html: css }} /> : null}
      <div ref={containerRef} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
