'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import type { Editor } from 'grapesjs';
import 'grapesjs/dist/css/grapes.min.css';
import './grapes-studio.css';
import {
  ArrowLeft,
  CheckCircle2,
  Code,
  Eye,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Monitor,
  Palette,
  PanelLeft,
  PanelRight,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Sliders,
  Smartphone,
  SquareDashedBottomCode,
  Tablet,
  Undo2,
  X,
} from 'lucide-react';
import { defaultSiteContent, SiteContent } from '@/data/defaultSiteContent';

export type PreviewPageOption = 'home' | 'about' | 'services' | 'insight' | 'contact';

const PAGE_OPTIONS: Array<{ id: PreviewPageOption; label: string; route: string }> = [
  { id: 'home', label: 'Beranda', route: '/' },
  { id: 'about', label: 'Tentang Kami', route: '/tentang' },
  { id: 'services', label: 'Layanan', route: '/layanan' },
  { id: 'insight', label: 'Pusat Informasi', route: '/insight' },
  { id: 'contact', label: 'Kontak', route: '/kontak' },
];

const DEFAULT_ASSETS = [
  '/logo-seleco.png',
  '/logo-icon.png',
  'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1479142506502-19b3a3b7ff33?auto=format&fit=crop&w=1200&q=80',
];

function registerSelecoBlocks(editor: Editor) {
  const bm = editor.BlockManager;

  bm.add('seleco-hero', {
    label: 'Hero Korporat',
    category: 'SELECO Blok',
    media: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="10" x2="18" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/></svg>`,
    content: `
      <section class="py-20 px-6 bg-[#0a1420] text-white border-b border-[#dfa82e]/30">
        <div class="max-w-5xl mx-auto text-center">
          <span class="inline-block px-3.5 py-1 rounded-full bg-[#dfa82e]/20 border border-[#dfa82e]/40 text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-4">
            Konsultan Terpadu
          </span>
          <h1 class="text-3xl md:text-5xl font-bold leading-tight mb-4">
            Solusi Legalitas &amp; Perizinan Bisnis Terpercaya
          </h1>
          <p class="text-slate-300 text-sm md:text-base max-w-2xl mx-auto mb-8 leading-relaxed">
            Pendampingan profesional untuk perizinan OSS RBA, keimigrasian, perpajakan, pertanahan, dan pengelolaan SDM di seluruh Indonesia.
          </p>
          <div class="flex flex-wrap justify-center gap-3">
            <a href="/kontak" class="px-6 py-3 bg-[#dfa82e] text-[#0a1420] font-bold text-xs uppercase tracking-wider rounded-lg">
              Jadwalkan Konsultasi
            </a>
            <a href="/layanan" class="px-6 py-3 border border-white/30 text-white font-bold text-xs uppercase tracking-wider rounded-lg">
              Lihat Layanan
            </a>
          </div>
        </div>
      </section>
    `,
  });

  bm.add('seleco-3-cards', {
    label: '3 Kartu Layanan',
    category: 'SELECO Blok',
    media: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="5.5" height="14" rx="1"/><rect x="9.25" y="5" width="5.5" height="14" rx="1"/><rect x="16.5" y="5" width="5.5" height="14" rx="1"/></svg>`,
    content: `
      <section class="py-16 px-6 bg-gray-50 text-[#0a1420]">
        <div class="max-w-6xl mx-auto">
          <div class="text-center mb-10">
            <h2 class="text-2xl md:text-3xl font-bold mb-2">Keunggulan Pendampingan Kami</h2>
            <div class="w-16 h-1 bg-[#dfa82e] mx-auto"></div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div class="text-xs font-bold text-[#b88917] uppercase tracking-wider mb-2">01. Legalitas</div>
              <h3 class="text-lg font-bold mb-2">Kepatuhan Regulasi</h3>
              <p class="text-sm text-gray-600 leading-relaxed">Analisis hukum menyeluruh sesuai ketentuan peraturan perundang-undangan terbaru.</p>
            </div>
            <div class="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div class="text-xs font-bold text-[#b88917] uppercase tracking-wider mb-2">02. Terintegrasi</div>
              <h3 class="text-lg font-bold mb-2">Satu Pintu Layanan</h3>
              <p class="text-sm text-gray-600 leading-relaxed">Menggabungkan perizinan, pajak, imigrasi, pertanahan, dan SDM dalam satu koordinasi.</p>
            </div>
            <div class="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <div class="text-xs font-bold text-[#b88917] uppercase tracking-wider mb-2">03. Transparan</div>
              <h3 class="text-lg font-bold mb-2">Terukur &amp; Akurat</h3>
              <p class="text-sm text-gray-600 leading-relaxed">Pelaporan progres berkala dengan komitmen penuh menjaga kerahasiaan data klien.</p>
            </div>
          </div>
        </div>
      </section>
    `,
  });

  bm.add('seleco-cta', {
    label: 'Banner CTA Konsultasi',
    category: 'SELECO Blok',
    media: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="6" width="20" height="12" rx="2"/><rect x="8" y="13" width="8" height="3" rx="1"/></svg>`,
    content: `
      <section class="py-14 px-6 bg-[#0f2034] text-white text-center border-t border-[#dfa82e]/30">
        <div class="max-w-3xl mx-auto">
          <h2 class="text-2xl md:text-3xl font-bold mb-3">Butuh Konsultasi Bisnis &amp; Legalitas?</h2>
          <p class="text-sm text-slate-300 mb-6 leading-relaxed">
            Konsultasikan kebutuhan perusahaan Anda bersama tim profesional PT SELECO SWAKARYA NUSANTARA.
          </p>
          <a href="/kontak" class="inline-block px-7 py-3 bg-[#dfa82e] text-[#0a1420] font-bold text-xs uppercase tracking-widest rounded-lg">
            Hubungi Kami Sekarang
          </a>
        </div>
      </section>
    `,
  });

  bm.add('seleco-split', {
    label: 'Gambar + Teks',
    category: 'SELECO Blok',
    media: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="5" width="9" height="14" rx="1"/><line x1="14" y1="8" x2="22" y2="8"/><line x1="14" y1="12" x2="22" y2="12"/><line x1="14" y1="16" x2="19" y2="16"/></svg>`,
    content: `
      <section class="py-14 px-6 bg-white text-[#0a1420]">
        <div class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <img src="https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=1200&q=80" alt="SELECO Office" class="w-full h-72 object-cover rounded-xl border border-gray-200" />
          <div>
            <span class="inline-block px-3 py-1 rounded-full bg-[#dfa82e]/15 text-[#b88917] text-xs font-bold uppercase tracking-wider mb-3">Profil Perusahaan</span>
            <h2 class="text-2xl md:text-3xl font-bold mb-4">Mitra Strategis Pertumbuhan Korporasi</h2>
            <p class="text-sm text-gray-600 leading-relaxed mb-5">
              Kami membantu pelaku usaha menavigasi regulasi bisnis secara terarah agar operasional perusahaan berjalan aman dan efisien.
            </p>
            <a href="/tentang" class="inline-block px-5 py-2.5 bg-[#0a1420] text-white text-xs font-bold uppercase tracking-wider rounded-lg">
              Selengkapnya
            </a>
          </div>
        </div>
      </section>
    `,
  });

  bm.add('seleco-callout', {
    label: 'Kotak Info / Catatan',
    category: 'SELECO Blok',
    media: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    content: `
      <div class="max-w-4xl mx-auto my-6 p-6 rounded-xl bg-amber-50 border-l-4 border-[#dfa82e] text-[#0a1420]">
        <h3 class="text-base font-bold mb-1">Informasi Penting</h3>
        <p class="text-sm text-slate-700 leading-relaxed">Tambahkan catatan, kutipan regulasi, atau pengumuman penting di bagian ini.</p>
      </div>
    `,
  });
}

function sanitizeExtractedHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${rawHtml}</div>`, 'text/html');
  const root = doc.body.firstElementChild as HTMLElement | null;
  if (!root) return rawHtml;

  root.querySelectorAll('[data-canva-bar], [data-canva-action], script').forEach((el) => el.remove());

  root.querySelectorAll<HTMLElement>('*').forEach((el) => {
    if (el.style.opacity === '0') {
      el.style.opacity = '1';
    }
    if (el.style.transform && el.style.transform !== 'none') {
      el.style.transform = '';
    }
    el.removeAttribute('data-canva-bar');
  });

  return root.innerHTML;
}

export default function GrapesEditorClient() {
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const snapshotIframeRef = useRef<HTMLIFrameElement>(null);

  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const contentRef = useRef<SiteContent>(defaultSiteContent);

  const [activePage, setActivePage] = useState<PreviewPageOption>('home');
  const activePageRef = useRef<PreviewPageOption>('home');

  const [device, setDevice] = useState<'Desktop' | 'Tablet' | 'Mobile portrait'>('Desktop');
  const [leftTab, setLeftTab] = useState<'blocks' | 'layers'>('blocks');
  const [rightTab, setRightTab] = useState<'styles' | 'traits' | 'selectors'>('styles');
  const [showLeftDock, setShowLeftDock] = useState<boolean>(true);
  const [showRightDock, setShowRightDock] = useState<boolean>(true);
  const [showGridOutline, setShowGridOutline] = useState<boolean>(true);
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);

  const [isEditorReady, setIsEditorReady] = useState<boolean>(false);
  const [isPageLoading, setIsPageLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [snapshotUrl, setSnapshotUrl] = useState<string>('');
  const [showGlobalModal, setShowGlobalModal] = useState<boolean>(false);

  const dirtyPagesRef = useRef<Set<PreviewPageOption>>(new Set());
  const isHydratingPageRef = useRef<boolean>(false);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    activePageRef.current = activePage;
  }, [activePage]);

  // Auth check & load current server content
  useEffect(() => {
    const auth =
      sessionStorage.getItem('seleco_admin_auth_editor') ||
      sessionStorage.getItem('seleco_admin_auth');
    if (auth !== 'true') {
      window.location.href = '/admin';
      return;
    }
    setIsAuthorized(true);

    (async () => {
      try {
        const res = await fetch('/api/admin/content', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.content) {
            setContent(data.content);
            contentRef.current = data.content;
            localStorage.setItem('seleco_site_content', JSON.stringify(data.content));
          }
        }
      } catch (err) {
        console.error('Gagal mengambil data konten:', err);
      }
    })();
  }, []);

  // Inject host page CSS stylesheets into GrapesJS Canvas head
  const syncCanvasStyles = useCallback((editor: Editor, extraDoc?: Document | null) => {
    try {
      const frame = editor.Canvas.getFrameEl();
      const head = frame?.contentDocument?.head;
      if (!head) return;

      const sourceDocs = extraDoc ? [extraDoc, document] : [document];
      const existingHrefs = new Set(
        Array.from(head.querySelectorAll('link[rel="stylesheet"]')).map((l) => (l as HTMLLinkElement).href)
      );

      for (const srcDoc of sourceDocs) {
        srcDoc.querySelectorAll('link[rel="stylesheet"]').forEach((linkEl) => {
          const href = (linkEl as HTMLLinkElement).href;
          if (!href || existingHrefs.has(href) || href.includes('grapes')) return;
          const clone = head.ownerDocument.createElement('link');
          clone.rel = 'stylesheet';
          clone.href = href;
          head.appendChild(clone);
          existingHrefs.add(href);
        });
      }

      if (!head.querySelector('#seleco-canvas-base')) {
        const styleEl = head.ownerDocument.createElement('style');
        styleEl.id = 'seleco-canvas-base';
        styleEl.textContent = `
          @import url('https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,wght@0,300;0,400;0,600;0,700;0,800;1,400&display=swap');
          body {
            font-family: 'Nunito Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            margin: 0;
            background: #ffffff;
            color: #0a1420;
            overflow-x: hidden;
          }
          .font-serif-title {
            font-family: 'Nunito Sans', sans-serif;
            font-weight: 700;
          }
        `;
        head.appendChild(styleEl);
      }
    } catch (err) {
      console.warn('Could not sync canvas styles:', err);
    }
  }, []);

  // Load selected page into GrapesJS (either saved projectData or clean snapshot iframe)
  const loadPageIntoEditor = useCallback(
    (pageId: PreviewPageOption, forceSnapshot = false) => {
      const editor = editorRef.current;
      if (!editor) return;

      const savedPage = contentRef.current?.grapesPages?.[pageId];
      isHydratingPageRef.current = true;
      setIsPageLoading(true);

      if (!forceSnapshot && savedPage?.projectData) {
        try {
          editor.loadProjectData(savedPage.projectData);
          syncCanvasStyles(editor);
          setTimeout(() => {
            isHydratingPageRef.current = false;
            setIsPageLoading(false);
          }, 150);
          return;
        } catch (err) {
          console.warn('Fallback to snapshot because projectData failed:', err);
        }
      }

      if (!forceSnapshot && savedPage?.html) {
        editor.Css.clear();
        editor.setComponents(savedPage.html);
        if (savedPage.css) {
          editor.setStyle(savedPage.css);
        }
        syncCanvasStyles(editor);
        setTimeout(() => {
          isHydratingPageRef.current = false;
          setIsPageLoading(false);
        }, 150);
        return;
      }

      // Trigger hidden snapshot iframe load for clean initial HTML
      setSnapshotUrl(`/admin/preview?page=${pageId}&clean=1&_t=${Date.now()}`);
    },
    [syncCanvasStyles]
  );

  // Handle snapshot iframe load -> copy real HTML + CSS into GrapesJS
  const handleSnapshotLoaded = useCallback(() => {
    const iframe = snapshotIframeRef.current;
    const editor = editorRef.current;
    if (!iframe || !editor) return;

    setTimeout(() => {
      try {
        const doc = iframe.contentDocument;
        const mainEl = doc?.getElementById('preview-main-content');
        if (doc && mainEl && mainEl.innerHTML.trim().length > 30) {
          const cleanHtml = sanitizeExtractedHtml(mainEl.innerHTML);
          syncCanvasStyles(editor, doc);
          editor.Css.clear();
          editor.setComponents(cleanHtml);
          editor.UndoManager.clear();
        }
      } catch (err) {
        console.error('Gagal mengekstrak HTML halaman:', err);
        showToast('Gagal memuat template halaman awal.', 'error');
      } finally {
        setSnapshotUrl('');
        setTimeout(() => {
          isHydratingPageRef.current = false;
          setIsPageLoading(false);
        }, 150);
      }
    }, 550);
  }, [syncCanvasStyles, showToast]);

  // Capture current editor state into local contentRef before switching or saving
  const captureActivePageToMemory = useCallback((markEnabled: boolean) => {
    const editor = editorRef.current;
    if (!editor) return;
    const pageId = activePageRef.current;
    const wasDirty = dirtyPagesRef.current.has(pageId);
    const prevPage = contentRef.current?.grapesPages?.[pageId];

    if (!markEnabled && !wasDirty && !prevPage?.enabled) return;

    const html = editor.getHtml();
    const css = editor.getCss() || '';
    const projectData = editor.getProjectData();

    const nextPages = {
      ...(contentRef.current.grapesPages || {}),
      [pageId]: {
        html,
        css,
        projectData,
        enabled: markEnabled ? true : Boolean(wasDirty || prevPage?.enabled),
        updatedAt: new Date().toISOString(),
      },
    };

    const updated: SiteContent = {
      ...contentRef.current,
      grapesPages: nextPages,
    };
    contentRef.current = updated;
    setContent(updated);
  }, []);

  // Initialize GrapesJS once authorized & container is mounted
  useEffect(() => {
    if (!isAuthorized || !editorContainerRef.current || editorRef.current) return;

    let mounted = true;
    let instance: Editor | null = null;

    (async () => {
      const grapesjs = (await import('grapesjs')).default;
      const blocksBasic = (await import('grapesjs-blocks-basic')).default;
      if (!mounted || !editorContainerRef.current) return;

      const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .map((l) => (l as HTMLLinkElement).href)
        .filter((href) => href && !href.includes('grapes'));

      instance = grapesjs.init({
        container: editorContainerRef.current,
        height: '100%',
        width: 'auto',
        fromElement: false,
        storageManager: false,
        panels: { defaults: [] },
        plugins: [blocksBasic],
        pluginsOpts: {
          [blocksBasic as unknown as string]: {
            flexGrid: true,
            category: 'Blok Dasar',
          },
        },
        blockManager: {
          appendTo: '#gjs-blocks-host',
        },
        layerManager: {
          appendTo: '#gjs-layers-host',
        },
        styleManager: {
          appendTo: '#gjs-styles-host',
          sectors: [
            {
              name: 'Tata Letak & Ukuran',
              open: true,
              properties: [
                'display',
                'flex-direction',
                'justify-content',
                'align-items',
                'width',
                'max-width',
                'min-height',
                'padding',
                'margin',
              ],
            },
            {
              name: 'Tipografi & Teks',
              open: false,
              properties: [
                'font-family',
                'font-size',
                'font-weight',
                'letter-spacing',
                'color',
                'line-height',
                'text-align',
                'text-decoration',
              ],
            },
            {
              name: 'Latar & Warna',
              open: false,
              properties: ['background-color', 'opacity'],
            },
            {
              name: 'Garis & Sudut',
              open: false,
              properties: ['border-radius', 'border', 'box-shadow'],
            },
          ],
        },
        traitManager: {
          appendTo: '#gjs-traits-host',
        },
        selectorManager: {
          appendTo: '#gjs-selectors-host',
        },
        deviceManager: {
          devices: [
            { id: 'Desktop', name: 'Desktop', width: '' },
            { id: 'Tablet', name: 'Tablet', width: '768px', widthMedia: '992px' },
            { id: 'Mobile portrait', name: 'Mobile', width: '375px', widthMedia: '480px' },
          ],
        },
        assetManager: {
          assets: DEFAULT_ASSETS,
          uploadName: 'file',
          multiUpload: false,
          uploadFile: async (e: any) => {
            const files: FileList | File[] = e.dataTransfer ? e.dataTransfer.files : e.target.files;
            const file = files?.[0];
            if (!file) return;

            const formData = new FormData();
            formData.append('file', file);

            try {
              const res = await fetch('/api/admin/upload', {
                method: 'POST',
                body: formData,
              });
              const data = await res.json();
              if (res.ok && data.success) {
                const imgUrl = data.localUrl || data.url;
                instance?.AssetManager.add(imgUrl);
                showToast('Gambar berhasil diunggah!');
              } else {
                showToast(data.error || 'Gagal mengunggah gambar', 'error');
              }
            } catch {
              showToast('Kesalahan jaringan saat mengunggah gambar', 'error');
            }
          },
        },
        canvas: {
          styles,
        },
      });

      registerSelecoBlocks(instance);

      instance.on('load', () => {
        if (!mounted || !instance) return;
        syncCanvasStyles(instance);
        instance.Commands.run('sw-visibility');
        setIsEditorReady(true);
        loadPageIntoEditor('home');
      });

      const markDirty = () => {
        if (isHydratingPageRef.current) return;
        dirtyPagesRef.current.add(activePageRef.current);
        setHasUnsavedChanges(true);
      };

      instance.on('component:add', markDirty);
      instance.on('component:remove', markDirty);
      instance.on('component:update', markDirty);
      instance.on('style:add', markDirty);
      instance.on('style:update', markDirty);

      instance.on('component:selected', () => {
        // Keep Style tab easy to inspect when selecting an element
        setShowRightDock(true);
      });

      instance.on('stop:preview', () => {
        setIsPreviewing(false);
      });

      editorRef.current = instance;
    })();

    return () => {
      mounted = false;
      if (editorRef.current) {
        editorRef.current.destroy();
        editorRef.current = null;
      }
    };
  }, [isAuthorized, loadPageIntoEditor, showToast, syncCanvasStyles]);

  const handleSwitchPage = (nextPage: PreviewPageOption) => {
    if (nextPage === activePage || isPageLoading) return;
    captureActivePageToMemory(false);
    setActivePage(nextPage);
    activePageRef.current = nextPage;
    loadPageIntoEditor(nextPage);
  };

  const handleDeviceChange = (dev: 'Desktop' | 'Tablet' | 'Mobile portrait') => {
    setDevice(dev);
    editorRef.current?.setDevice(dev);
  };

  const handleToggleOutline = () => {
    const editor = editorRef.current;
    if (!editor) return;
    if (showGridOutline) {
      editor.Commands.stop('sw-visibility');
      setShowGridOutline(false);
    } else {
      editor.Commands.run('sw-visibility');
      setShowGridOutline(true);
    }
  };

  const handleTogglePreview = () => {
    const editor = editorRef.current;
    if (!editor) return;
    if (isPreviewing) {
      editor.Commands.stop('preview');
      setIsPreviewing(false);
    } else {
      editor.Commands.run('preview');
      setIsPreviewing(true);
    }
  };

  const persistToServer = async (publishLive: boolean) => {
    if (!editorRef.current) return;
    setIsSaving(true);
    captureActivePageToMemory(true);

    const payloadContent: SiteContent = publishLive
      ? {
          ...contentRef.current,
          siteMode: {
            badgeText: contentRef.current.siteMode?.badgeText ?? defaultSiteContent.siteMode?.badgeText ?? '',
            title: contentRef.current.siteMode?.title ?? defaultSiteContent.siteMode?.title ?? '',
            subtitle: contentRef.current.siteMode?.subtitle ?? defaultSiteContent.siteMode?.subtitle ?? '',
            estimatedDate:
              contentRef.current.siteMode?.estimatedDate ?? defaultSiteContent.siteMode?.estimatedDate ?? '',
            whatsappText:
              contentRef.current.siteMode?.whatsappText ?? defaultSiteContent.siteMode?.whatsappText ?? '',
            status: 'live',
          },
        }
      : contentRef.current;

    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: payloadContent }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        contentRef.current = payloadContent;
        setContent(payloadContent);
        localStorage.setItem('seleco_site_content', JSON.stringify(payloadContent));
        window.dispatchEvent(new CustomEvent('seleco_content_updated', { detail: payloadContent }));
        dirtyPagesRef.current.clear();
        setHasUnsavedChanges(false);
        showToast(
          publishLive
            ? 'Halaman berhasil disimpan & ditayangkan langsung ke website!'
            : 'Perubahan halaman berhasil disimpan ke server!'
        );
      } else {
        showToast(data.error || 'Gagal menyimpan perubahan ke server.', 'error');
      }
    } catch {
      showToast('Terjadi kesalahan jaringan saat menyimpan.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPageToDefault = async () => {
    const label = PAGE_OPTIONS.find((p) => p.id === activePage)?.label || activePage;
    if (
      !confirm(
        `Kembalikan halaman "${label}" ke template asli bawaan? Semua perubahan kustom di halaman ini akan direset.`
      )
    ) {
      return;
    }

    const nextPages = { ...(contentRef.current.grapesPages || {}) };
    delete nextPages[activePage];

    const updated: SiteContent = {
      ...contentRef.current,
      grapesPages: nextPages,
    };
    contentRef.current = updated;
    setContent(updated);
    dirtyPagesRef.current.delete(activePage);

    try {
      await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: updated }),
      });
      localStorage.setItem('seleco_site_content', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('seleco_content_updated', { detail: updated }));
      showToast(`Halaman "${label}" berhasil dikembalikan ke template bawaan.`);
    } catch {
      showToast('Template dimuat ulang (klik Simpan untuk menyimpan reset).');
    }

    loadPageIntoEditor(activePage, true);
  };

  if (!isAuthorized) {
    return (
      <div className="h-screen w-screen bg-[#090d16] flex items-center justify-center text-slate-300 text-sm">
        Memeriksa sesi admin...
      </div>
    );
  }

  const activePageMeta = PAGE_OPTIONS.find((p) => p.id === activePage) || PAGE_OPTIONS[0];
  const isCurrentPageCustomized = Boolean(content.grapesPages?.[activePage]?.enabled);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#090d16] text-slate-100 select-none">
      {/* Hidden clean snapshot iframe used only when initializing uncustomized pages */}
      {snapshotUrl && (
        <iframe
          ref={snapshotIframeRef}
          src={snapshotUrl}
          onLoad={handleSnapshotLoaded}
          title="Snapshot Loader"
          className="fixed -left-[9999px] top-0 w-[1280px] h-[900px] opacity-0 pointer-events-none"
        />
      )}

      {/* TOP STUDIO TOOLBAR */}
      <header className="h-13 min-h-[52px] px-3 bg-[#0e1320] border-b border-[#25304a] flex items-center justify-between gap-2 z-30">
        {/* Left: Back + Brand + Page Selector */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161e31] hover:bg-[#1e2942] border border-[#25304a] text-xs font-semibold text-slate-200 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#dfa82e]" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          <div className="hidden md:flex items-center gap-2 px-2 border-l border-[#25304a]">
            <img src="/logo-icon.png" alt="SELECO" className="w-5 h-5 object-contain" />
            <span className="text-xs font-bold tracking-wide text-white">GrapesJS Builder</span>
          </div>

          <div className="flex items-center gap-1.5 pl-1">
            <select
              value={activePage}
              onChange={(e) => handleSwitchPage(e.target.value as PreviewPageOption)}
              disabled={!isEditorReady || isPageLoading}
              className="h-8 rounded-lg bg-[#161e31] border border-[#2a3654] px-2.5 text-xs font-bold text-white focus:outline-none focus:border-[#dfa82e] cursor-pointer"
            >
              {PAGE_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  Halaman: {p.label} {content.grapesPages?.[p.id]?.enabled ? '(Diedit)' : ''}
                </option>
              ))}
            </select>

            <span
              className={`hidden xl:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                isCurrentPageCustomized
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {isCurrentPageCustomized ? 'Kustom Aktif' : 'Template Bawaan'}
            </span>
          </div>
        </div>

        {/* Center: Device Switcher & Canvas Tools */}
        <div className="hidden lg:flex items-center gap-1 bg-[#090d16] p-1 rounded-lg border border-[#25304a]">
          <button
            type="button"
            onClick={() => handleDeviceChange('Desktop')}
            title="Tampilan Desktop"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              device === 'Desktop' ? 'bg-[#dfa82e] text-[#0a1420]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDeviceChange('Tablet')}
            title="Tampilan Tablet"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              device === 'Tablet' ? 'bg-[#dfa82e] text-[#0a1420]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDeviceChange('Mobile portrait')}
            title="Tampilan HP / Mobile"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              device === 'Mobile portrait' ? 'bg-[#dfa82e] text-[#0a1420]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[#25304a] mx-1" />

          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.undo()}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-[#161e31] cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.UndoManager.redo()}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-[#161e31] cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-4 bg-[#25304a] mx-1" />

          <button
            type="button"
            onClick={handleToggleOutline}
            title="Tampilkan Garis Bantu Elemen"
            className={`p-1.5 rounded-md cursor-pointer ${
              showGridOutline ? 'bg-[#1b253b] text-[#dfa82e]' : 'text-slate-400 hover:text-white'
            }`}
          >
            <SquareDashedBottomCode className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.Commands.run('core:open-assets')}
            title="Galeri & Upload Gambar"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-[#161e31] cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleTogglePreview}
            title="Mode Pratinjau Penuh"
            className={`p-1.5 rounded-md cursor-pointer ${
              isPreviewing ? 'bg-[#dfa82e] text-[#0a1420]' : 'text-slate-300 hover:text-white hover:bg-[#161e31]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editorRef.current?.Commands.run('core:open-code')}
            title="Lihat Kode HTML / CSS"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-[#161e31] cursor-pointer"
          >
            <Code className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowLeftDock((v) => !v)}
            title="Buka/Tutup Panel Blok Kiri"
            className={`hidden md:inline-flex p-1.5 rounded-lg border border-[#25304a] cursor-pointer ${
              showLeftDock ? 'bg-[#161e31] text-[#dfa82e]' : 'bg-[#090d16] text-slate-400'
            }`}
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowRightDock((v) => !v)}
            title="Buka/Tutup Panel Gaya Kanan"
            className={`hidden md:inline-flex p-1.5 rounded-lg border border-[#25304a] cursor-pointer ${
              showRightDock ? 'bg-[#161e31] text-[#dfa82e]' : 'bg-[#090d16] text-slate-400'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowGlobalModal(true)}
            title="Info Perusahaan & Status Website"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161e31] hover:bg-[#1f2942] border border-[#25304a] text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#dfa82e]" />
            <span className="hidden xl:inline">Info Global</span>
          </button>

          {isCurrentPageCustomized && (
            <button
              type="button"
              onClick={handleResetPageToDefault}
              title="Reset halaman ini kembali ke template bawaan"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => persistToServer(false)}
            disabled={isSaving || isPageLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2338] hover:bg-[#232f4b] border border-[#2f3d60] text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#dfa82e]" />
            <span>{isSaving ? 'Menyimpan...' : hasUnsavedChanges ? 'Simpan*' : 'Simpan'}</span>
          </button>

          <button
            type="button"
            onClick={() => persistToServer(true)}
            disabled={isSaving || isPageLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] text-xs font-extrabold disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Publikasikan</span>
          </button>

          <Link
            href={`${activePageMeta.route}?preview=true`}
            target="_blank"
            title="Buka Halaman di Tab Baru"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#161e31] hover:bg-[#1f2942] border border-[#25304a] text-xs font-semibold text-slate-200"
          >
            <Eye className="w-3.5 h-3.5 text-[#dfa82e]" />
          </Link>
        </div>
      </header>

      {/* TOAST BANNER */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border shadow-xl text-xs font-bold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* MAIN GRAPESJS WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* LEFT DOCK: BLOCKS & LAYERS */}
        <aside
          className={`w-64 bg-[#0e1320] border-r border-[#25304a] flex flex-col shrink-0 transition-all ${
            showLeftDock && !isPreviewing ? 'flex' : 'hidden'
          }`}
        >
          <div className="grid grid-cols-2 border-b border-[#25304a] bg-[#0b101b] text-xs font-bold">
            <button
              type="button"
              onClick={() => setLeftTab('blocks')}
              className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                leftTab === 'blocks'
                  ? 'border-[#dfa82e] text-[#dfa82e] bg-[#0e1320]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Blok</span>
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('layers')}
              className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
                leftTab === 'layers'
                  ? 'border-[#dfa82e] text-[#dfa82e] bg-[#0e1320]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Lapisan</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div id="gjs-blocks-host" className={leftTab === 'blocks' ? 'block' : 'hidden'} />
            <div id="gjs-layers-host" className={leftTab === 'layers' ? 'block' : 'hidden'} />
          </div>
        </aside>

        {/* CENTER CANVAS */}
        <main className="flex-1 relative min-w-0 bg-[#131926]">
          <div ref={editorContainerRef} className="w-full h-full" />

          {isPageLoading && (
            <div className="absolute inset-0 bg-[#090d16]/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-2 text-slate-200">
              <RefreshCw className="w-6 h-6 text-[#dfa82e] animate-spin" />
              <p className="text-xs font-semibold">
                Memuat halaman {activePageMeta.label} ke GrapesJS...
              </p>
            </div>
          )}
        </main>

        {/* RIGHT DOCK: STYLES, TRAITS, SELECTORS */}
        <aside
          className={`w-72 bg-[#0e1320] border-l border-[#25304a] flex flex-col shrink-0 transition-all ${
            showRightDock && !isPreviewing ? 'flex' : 'hidden'
          }`}
        >
          <div className="grid grid-cols-3 border-b border-[#25304a] bg-[#0b101b] text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setRightTab('styles')}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'styles'
                  ? 'border-[#dfa82e] text-[#dfa82e] bg-[#0e1320]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Gaya</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('traits')}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'traits'
                  ? 'border-[#dfa82e] text-[#dfa82e] bg-[#0e1320]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Atribut</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('selectors')}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
                rightTab === 'selectors'
                  ? 'border-[#dfa82e] text-[#dfa82e] bg-[#0e1320]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Class</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className={rightTab === 'styles' ? 'block' : 'hidden'}>
              <div id="gjs-styles-host" />
            </div>
            <div className={rightTab === 'traits' ? 'block' : 'hidden'}>
              <div className="p-2.5 text-[11px] text-slate-400 border-b border-[#1e283d]">
                Pilih link, tombol, atau gambar di kanvas untuk mengubah URL / Alt text.
              </div>
              <div id="gjs-traits-host" />
            </div>
            <div className={rightTab === 'selectors' ? 'block' : 'hidden'}>
              <div id="gjs-selectors-host" />
            </div>
          </div>
        </aside>
      </div>

      {/* MODAL PENGATURAN GLOBAL (WA, TELEPON, EMAIL, ALAMAT, MODE WEBSITE) */}
      {showGlobalModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0e1320] border border-[#25304a] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#25304a] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#dfa82e]" />
                <h3 className="text-sm font-bold text-white">Pengaturan Global Website</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGlobalModal(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Status Akses Website</label>
                <select
                  value={content.siteMode?.status || 'live'}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      siteMode: {
                        ...(prev.siteMode || defaultSiteContent.siteMode!),
                        status: e.target.value as 'live' | 'maintenance',
                      },
                    }))
                  }
                  className="w-full h-9 rounded-lg bg-[#090d16] border border-[#25304a] px-3 text-white"
                >
                  <option value="live">Live (Online - Bisa Diakses Umum)</option>
                  <option value="maintenance">Maintenance (Dalam Pengembangan)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Nomor WhatsApp (628...)</label>
                  <input
                    type="text"
                    value={content.global?.whatsappNumber || ''}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        global: { ...prev.global, whatsappNumber: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-lg bg-[#090d16] border border-[#25304a] px-3 text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Tampilan Telepon</label>
                  <input
                    type="text"
                    value={content.global?.phone || ''}
                    onChange={(e) =>
                      setContent((prev) => ({
                        ...prev,
                        global: { ...prev.global, phone: e.target.value },
                      }))
                    }
                    className="w-full h-9 rounded-lg bg-[#090d16] border border-[#25304a] px-3 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={content.global?.email || ''}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      global: { ...prev.global, email: e.target.value },
                    }))
                  }
                  className="w-full h-9 rounded-lg bg-[#090d16] border border-[#25304a] px-3 text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Alamat Kantor (Footer)</label>
                <textarea
                  rows={2}
                  value={content.global?.address || ''}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      global: { ...prev.global, address: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg bg-[#090d16] border border-[#25304a] p-2.5 text-white"
                />
              </div>
            </div>

            <div className="px-5 py-3 border-t border-[#25304a] flex justify-end gap-2 bg-[#0b101b]">
              <button
                type="button"
                onClick={() => setShowGlobalModal(false)}
                className="px-3.5 py-1.5 rounded-lg border border-[#25304a] text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGlobalModal(false);
                  persistToServer(false);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#dfa82e] text-[#0a1420] text-xs font-bold cursor-pointer"
              >
                Simpan Pengaturan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
