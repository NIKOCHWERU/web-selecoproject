'use client';

import React from 'react';
import { RefreshCw } from 'lucide-react';
import { DeviceMode, PAGE_LABELS, PreviewPageId } from './types';

interface MainCanvasProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  activePage: PreviewPageId;
  deviceMode: DeviceMode;
  isLoading: boolean;
  onIframeLoad: () => void;
}

const DEVICE_WIDTHS: Record<DeviceMode, string> = {
  desktop: 'w-full max-w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

export default function MainCanvas({
  iframeRef,
  activePage,
  deviceMode,
  isLoading,
  onIframeLoad,
}: MainCanvasProps) {
  const pageTitle = PAGE_LABELS[activePage]?.label || 'Beranda';

  return (
    <main className="flex-1 min-w-0 h-full bg-slate-100 overflow-auto p-3 sm:p-5 flex justify-center relative">
      <div
        className={`${DEVICE_WIDTHS[deviceMode]} h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all duration-200 flex flex-col`}
      >
        {/* Minimal Device Frame Bar */}
        <div className="h-8 px-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-semibold text-slate-700 truncate">
              Kanvas Langsung: {pageTitle}
            </span>
          </div>
          <span className="uppercase tracking-wider font-medium text-[10px] shrink-0">
            {deviceMode === 'desktop'
              ? 'Desktop (100%)'
              : deviceMode === 'tablet'
              ? 'Tablet (768px)'
              : 'Mobile (390px)'}
          </span>
        </div>

        {/* Live Website Preview Iframe */}
        <div className="flex-1 relative bg-white">
          <iframe
            ref={iframeRef}
            src={`/admin/preview?page=${activePage}&mode=visual_cms`}
            onLoad={onIframeLoad}
            title={`Pratinjau ${pageTitle}`}
            className="w-full h-full border-0 block"
          />

          {isLoading && (
            <div className="absolute inset-0 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-slate-600 text-xs z-20">
              <RefreshCw className="w-5 h-5 animate-spin text-[#0f2034]" />
              <span className="font-medium">Memuat pratinjau halaman {pageTitle}...</span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
