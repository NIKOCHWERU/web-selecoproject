'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useContent } from '@/context/ContentContext';
import { defaultSectionOrder } from '@/data/defaultSiteContent';

import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import TrustStatsBanner from '@/components/TrustStatsBanner';
import AboutSection from '@/components/AboutSection';
import ServicesSection from '@/components/ServicesSection';
import RetainerSection from '@/components/RetainerSection';
import InsightsSection from '@/components/InsightsSection';
import FAQSection from '@/components/FAQSection';
import ContactSection from '@/components/ContactSection';
import Footer from '@/components/Footer';
import { EditableText, EditableSection } from '@/components/EditableElement';
import { 
  Building2, 
  PhoneCall, 
  BookOpen, 
  Briefcase, 
  ChevronRight, 
  ArrowRight,
  Filter,
  Grid,
  List,
  Search,
  Calendar,
  Clock,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Sparkles,
  Copy,
  MessageCircle,
  HelpCircle,
  Settings
} from 'lucide-react';

export type PreviewPageId = 'home' | 'about' | 'services' | 'insight' | 'contact';

const SECTION_METADATA: Record<string, { name: string }> = {
  navbar: { name: 'Menu Navigasi Atas' },
  hero: { name: 'Hero Banner Utama' },
  'trust-stats': { name: 'Statistik Kepercayaan' },
  about: { name: 'Tentang SELECO' },
  services: { name: '5 Pilar Layanan' },
  retainer: { name: 'Program Retainer' },
  insights: { name: 'Publikasi & Insight' },
  faq: { name: 'Tanya Jawab (FAQ)' },
  contact: { name: 'Kontak & Alamat Kantor' },
  footer: { name: 'Bagian Bawah (Footer)' },
};

function PreviewContent() {
  const { content, setContent } = useContent();
  const searchParams = useSearchParams();
  const initialPage = (searchParams.get('page') as PreviewPageId) || 'home';
  const isCleanMode = searchParams.get('clean') === '1';
  const isVisualCms = searchParams.get('mode') === 'visual_cms';
  const [currentPage, setCurrentPage] = useState<PreviewPageId>(initialPage);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [visualPreviewOnly, setVisualPreviewOnly] = useState<boolean>(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedFieldPath, setSelectedFieldPath] = useState<string | null>(null);

  useEffect(() => {
    const pageParam = searchParams.get('page') as PreviewPageId;
    if (pageParam) {
      setCurrentPage(pageParam);
    }
    if (isCleanMode || isVisualCms) {
      sessionStorage.removeItem('seleco_editor_mode');
      setIsEditMode(false);
      return;
    }
    const modeParam = searchParams.get('mode');
    if (modeParam === 'click_to_edit') {
      sessionStorage.setItem('seleco_editor_mode', 'click_to_edit');
      setIsEditMode(true);
    }
  }, [searchParams, isCleanMode, isVisualCms]);

  const currentPageRef = useRef<PreviewPageId>(initialPage);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    // 1. Initial check from sessionStorage
    try {
      const cached = sessionStorage.getItem('seleco_live_preview_content');
      if (cached) {
        const parsed = JSON.parse(cached);
        setContent(parsed);
      }
      const mode = isCleanMode || isVisualCms ? null : sessionStorage.getItem('seleco_editor_mode');
      setIsEditMode(mode === 'click_to_edit');
    } catch (e) {
      console.error('Failed to read cached content:', e);
    }

    // 2. Listen to real-time sync messages from /admin parent window
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'UPDATE_SITE_CONTENT' && event.data.content) {
        setContent(event.data.content);
      }
      if (event.data?.type === 'SET_PREVIEW_PAGE' && event.data.page) {
        if (event.data.page !== currentPageRef.current) {
          currentPageRef.current = event.data.page as PreviewPageId;
          setCurrentPage(event.data.page as PreviewPageId);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
      if (event.data?.type === 'SET_EDITOR_MODE') {
        setIsEditMode(event.data.mode === 'click_to_edit');
      }
      if (event.data?.type === 'SET_VISUAL_PREVIEW_MODE') {
        setVisualPreviewOnly(Boolean(event.data.preview));
      }
      if (event.data?.type === 'SET_SELECTED_SECTION') {
        setSelectedSectionId(event.data.sectionId);
        if (!event.data.sectionId) {
          setSelectedFieldPath(null);
        }
      }
      if (event.data?.type === 'SCROLL_TO_SECTION' && event.data.sectionId) {
        if (event.data.sectionId === 'navbar') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const sec = document.getElementById(`canva-wrapper-${event.data.sectionId}`) || document.getElementById(event.data.sectionId);
        if (sec) {
          sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };

    window.addEventListener('message', handleMessage);

    // 3. Notify parent that iframe is ready to receive content
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'PREVIEW_IFRAME_READY' }, '*');
    }

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [setContent]);

  // Global click & navigation interceptor in edit mode
  useEffect(() => {
    const handleCaptureClick = (e: MouseEvent) => {
      const isEdit = (typeof window !== 'undefined') && (
        sessionStorage.getItem('seleco_editor_mode') === 'click_to_edit' ||
        new URLSearchParams(window.location.search).get('mode') === 'click_to_edit'
      );
      if (!isEdit) return;

      const target = e.target as HTMLElement;

      // Allow clicks on active toolbars, inputs, textareas, selects, and action buttons
      if (
        target.closest('[data-toolbar]') ||
        target.closest('[data-editable-toolbar]') ||
        target.closest('input') ||
        target.closest('textarea') ||
        target.closest('select') ||
        target.closest('[data-action]') ||
        target.closest('[data-canva-bar]') ||
        target.closest('.group\\/editable-icon') ||
        target.getAttribute('contenteditable') === 'true'
      ) {
        return;
      }

      // If clicked element is or is inside an anchor (<a>) or Next.js Link
      const anchor = target.closest('a');
      if (anchor) {
        e.preventDefault();
        const editableChild = target.closest('.group\\/editable') || target.closest('.group\\/editable-icon');
        if (!editableChild) {
          e.stopPropagation();
        }
        return;
      }

      // If clicked element is a button (not inside toolbar or canva bar)
      const button = target.closest('button');
      if (button && !button.closest('[data-toolbar]') && !button.closest('[data-canva-bar]')) {
        const editableChild = target.closest('.group\\/editable') || target.closest('.group\\/editable-icon');
        if (!editableChild) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    window.addEventListener('click', handleCaptureClick, true);
    return () => window.removeEventListener('click', handleCaptureClick, true);
  }, []);

  const totalServices = content?.global?.totalServices || content?.hero?.stat2Number || '445+';

  // Get active sections for current page in order
  const getPageSectionOrder = () => {
    if (currentPage === 'home') {
      const order = content?.sectionOrder?.home || defaultSectionOrder.home;
      const customHomeIds = (content?.customSections || [])
        .filter((c: any) => !c.page || c.page === 'home')
        .map((c: any) => c.id);
      
      const combined = [...order];
      customHomeIds.forEach((id: string) => {
        if (!combined.includes(id)) {
          combined.push(id);
        }
      });
      return combined;
    }
    return defaultSectionOrder[currentPage] || [];
  };

  const sectionsToRender = getPageSectionOrder();

  // Helper to render custom section with all custom properties (bg, text, padding, margin, font, etc.)
  const renderCustomSection = (custom: any) => {
    if (!custom) return null;

    const containerStyle: React.CSSProperties = {
      backgroundColor: custom.bg || '#ffffff',
      color: custom.textColor || '#0f172a',
      paddingTop: custom.paddingY || undefined,
      paddingBottom: custom.paddingY || undefined,
      paddingLeft: custom.paddingX || undefined,
      paddingRight: custom.paddingX || undefined,
      marginTop: custom.marginY || undefined,
      marginBottom: custom.marginY || undefined,
      textAlign: custom.textAlign || undefined,
      borderRadius: custom.borderRadius || undefined,
      borderWidth: custom.borderWidth ? `${custom.borderWidth}px` : undefined,
      borderColor: custom.borderColor || undefined,
      borderStyle: custom.borderWidth ? 'solid' : undefined,
      boxShadow: custom.boxShadow || undefined,
      backgroundImage: custom.bgImage ? `url(${custom.bgImage})` : undefined,
      backgroundSize: custom.bgImage ? 'cover' : undefined,
      backgroundPosition: custom.bgImage ? 'center' : undefined,
    };

    const titleStyle: React.CSSProperties = {
      fontSize: custom.fontSize || undefined,
      fontWeight: custom.fontWeight || undefined,
      fontFamily: "var(--font-nunito-sans), 'Nunito Sans', 'Helvetica Neue', sans-serif",
      lineHeight: custom.lineHeight || undefined,
    };

    const maxContainerWidth = custom.maxWidth || '1152px'; // max-w-6xl default

    if (custom.type === 'cta') {
      return (
        <section
          id={custom.id}
          className="py-20 px-6 sm:px-12 border-b border-gray-100 relative overflow-hidden transition-all"
          style={containerStyle}
        >
          <div style={{ maxWidth: maxContainerWidth }} className="mx-auto text-center space-y-6 relative z-10">
            {custom.badge && (
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded text-xs font-bold uppercase tracking-wide bg-[#dfa82e]/20 text-[#dfa82e] border border-[#dfa82e]/40">
                <MessageCircle className="w-3.5 h-3.5" />
                {custom.badge}
              </span>
            )}
            <h2 style={titleStyle} className="text-3xl sm:text-4xl lg:text-5xl font-bold font-serif-title leading-tight">
              {custom.title}
            </h2>
            {custom.subtitle && (
              <p className="text-base sm:text-lg opacity-85 max-w-2xl mx-auto leading-relaxed">
                {custom.subtitle}
              </p>
            )}
            {custom.buttonText && (
              <div className="pt-4">
                <a
                  href={custom.buttonUrl || '#'}
                  className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-[#dfa82e] to-[#b88917] text-[#0a1420] rounded font-bold text-xs uppercase tracking-wide hover:brightness-110 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{custom.buttonText}</span>
                </a>
              </div>
            )}
          </div>
        </section>
      );
    }

    if (custom.type === 'columns') {
      return (
        <section
          id={custom.id}
          className="py-20 px-6 sm:px-12 border-b border-gray-100 transition-all"
          style={containerStyle}
        >
          <div style={{ maxWidth: maxContainerWidth }} className="mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
              {custom.badge && (
                <span className="inline-block px-3 py-1 rounded text-xs font-bold bg-[#dfa82e]/15 text-[#b88917] uppercase tracking-wide">
                  {custom.badge}
                </span>
              )}
              <h2 style={titleStyle} className="text-3xl font-bold font-serif-title">{custom.title}</h2>
              {custom.subtitle && (
                <p className="text-base text-slate-600">{custom.subtitle}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { title: 'Konsultasi Terpadu', desc: 'Satu pintu untuk 5 pilar layanan konsultan spesialis bisnis Anda.' },
                { title: 'Kepastian Regulasi', desc: 'Mitigasi risiko hukum dan kepatuhan perizinan secara menyeluruh.' },
                { title: 'Pendampingan Berkelanjutan', desc: 'Dukungan tim profesional harian untuk kelancaran korporasi.' },
              ].map((item, idx) => (
                <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200/80  transition-shadow">
                  <div className="w-10 h-10 rounded-xl bg-[#dfa82e]/10 text-[#dfa82e] flex items-center justify-center font-bold mb-4">
                    0{idx + 1}
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (custom.type === 'text') {
      return (
        <section
          id={custom.id}
          className="py-16 px-6 sm:px-12 border-b border-gray-100 transition-all"
          style={containerStyle}
        >
          <div style={{ maxWidth: maxContainerWidth }} className="mx-auto space-y-4">
            {custom.badge && (
              <span className="inline-block px-3 py-1 rounded text-xs font-bold bg-[#dfa82e]/15 text-[#b88917] uppercase tracking-wide">
                {custom.badge}
              </span>
            )}
            <h2 style={titleStyle} className="text-3xl font-bold font-serif-title">{custom.title}</h2>
            {custom.subtitle && (
              <p className="text-lg text-slate-600 font-medium">{custom.subtitle}</p>
            )}
            {custom.content && (
              <div className="text-base text-slate-700 leading-relaxed pt-2">
                {custom.content}
              </div>
            )}
          </div>
        </section>
      );
    }

    if (custom.type === 'html' || custom.rawHtml) {
      return (
        <section
          id={custom.id}
          className="py-16 px-6 sm:px-12 border-b border-gray-100 relative transition-all"
          style={containerStyle}
        >
          <div style={{ maxWidth: maxContainerWidth }} className="mx-auto">
            {custom.title && (
              <div className="text-center mb-8 space-y-2">
                {custom.badge && (
                  <span className="inline-block px-3.5 py-1 rounded text-xs font-semibold bg-[#b88917]/15 text-[#b88917]">
                    {custom.badge}
                  </span>
                )}
                <h2 style={titleStyle} className="text-3xl sm:text-4xl font-bold font-serif-title">{custom.title}</h2>
                {custom.subtitle && (
                  <p className="text-base text-slate-600 max-w-2xl mx-auto">{custom.subtitle}</p>
                )}
              </div>
            )}
            <div 
              className="w-full overflow-hidden rounded-2xl"
              dangerouslySetInnerHTML={{ __html: custom.rawHtml || '<div class="p-8 text-center text-slate-400 bg-slate-50 border border-dashed rounded-xl">Widget HTML Kustom</div>' }} 
            />
          </div>
        </section>
      );
    }

    // Default / Banner component
    return (
      <section
        id={custom.id}
        className="py-16 px-6 sm:px-12 border-b border-gray-100 relative transition-all"
        style={containerStyle}
      >
        <div style={{ maxWidth: maxContainerWidth }} className="mx-auto text-center space-y-4">
          {custom.badge && (
            <span className="inline-block px-3.5 py-1 rounded text-xs font-semibold bg-[#b88917]/15 text-[#b88917]">
              {custom.badge}
            </span>
          )}
          <h2 style={titleStyle} className="text-3xl sm:text-4xl font-bold font-serif-title">{custom.title}</h2>
          {custom.subtitle && (
            <p className="text-base text-slate-600 max-w-2xl mx-auto">{custom.subtitle}</p>
          )}
          {custom.content && (
            <div className="text-sm text-slate-700 max-w-3xl mx-auto leading-relaxed">{custom.content}</div>
          )}
          {custom.image && (
            <div className="max-w-3xl mx-auto mt-6 rounded-xl overflow-hidden">
              <img src={custom.image} alt={custom.title} className="w-full h-auto object-cover" />
            </div>
          )}
          {custom.buttonText && (
            <div className="pt-4">
              <a
                href={custom.buttonUrl || '#'}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#b88917] text-[#0a1420] rounded-xl font-bold text-xs uppercase tracking-wide hover:brightness-110"
              >
                <span>{custom.buttonText}</span>
              </a>
            </div>
          )}
        </div>
      </section>
    );
  };

  // Helper to render section component by ID
  const renderSectionById = (secId: string) => {
    // Custom style override for standard sections from content.styles
    const secStyle = content?.styles?.[secId];
    const wrapperStyle: React.CSSProperties = secStyle ? {
      backgroundColor: secStyle.backgroundColor || undefined,
      color: secStyle.color || undefined,
      paddingTop: secStyle.padding || undefined,
      paddingBottom: secStyle.padding || undefined,
      marginTop: secStyle.margin || undefined,
      marginBottom: secStyle.margin || undefined,
    } : {};

    let comp = null;
    if (secId === 'hero') comp = <Hero />;
    else if (secId === 'trust-stats') comp = <TrustStatsBanner />;
    else if (secId === 'about') comp = <AboutSection showMoreLink={true} />;
    else if (secId === 'services') comp = <ServicesSection />;
    else if (secId === 'retainer') comp = <RetainerSection />;
    else if (secId === 'insights') comp = <InsightsSection />;
    else if (secId === 'faq') comp = <FAQSection />;
    else if (secId === 'contact') comp = <ContactSection />;
    else if (secId.startsWith('custom-div-')) {
      const custom = (content?.customSections || []).find((c: any) => c.id === secId);
      return renderCustomSection(custom);
    }

    if (Object.keys(wrapperStyle).length > 0) {
      return <div style={wrapperStyle}>{comp}</div>;
    }
    return comp;
  };

  const getSectionTitle = (secId: string) => {
    if (SECTION_METADATA[secId]) {
      return SECTION_METADATA[secId].name;
    }
    const custom = (content?.customSections || []).find((c: any) => c.id === secId);
    return custom?.title || 'Bagian Tambahan';
  };

  const handleSelectSection = (secId: string) => {
    setSelectedSectionId(secId);
    window.parent.postMessage({ type: 'SECTION_SELECTED', sectionId: secId }, '*');
  };

  const handleVisualSectionClick = (
    e: React.MouseEvent,
    secId: string,
    secLabel?: string
  ) => {
    if (!isVisualCms || visualPreviewOnly) return;

    const target = e.target as HTMLElement;
    const anchorOrButton = target.closest('a, button');
    if (anchorOrButton) {
      e.preventDefault();
    }
    e.stopPropagation();

    setSelectedSectionId(secId);

    if (secId === 'hero') {
      setSelectedFieldPath(null);
      window.parent.postMessage(
        {
          type: 'CMS_ELEMENT_SELECTED',
          element: {
            sectionId: 'hero',
            elementType: 'hero',
            label: 'Hero Banner Utama',
          },
        },
        '*'
      );
      return;
    }

    if (secId === 'navbar') {
      setSelectedFieldPath(null);
      window.parent.postMessage(
        {
          type: 'CMS_ELEMENT_SELECTED',
          element: {
            sectionId: 'navbar',
            elementType: 'navbar',
            label: 'Menu Navigasi Atas',
          },
        },
        '*'
      );
      return;
    }

    if (secId === 'footer') {
      setSelectedFieldPath(null);
      window.parent.postMessage(
        {
          type: 'CMS_ELEMENT_SELECTED',
          element: {
            sectionId: 'footer',
            elementType: 'footer',
            label: 'Footer Website',
          },
        },
        '*'
      );
      return;
    }

    const fieldEl = target.closest('[data-field-path]') as HTMLElement | null;
    if (fieldEl) {
      const fieldPath = fieldEl.getAttribute('data-field-path') || undefined;
      setSelectedFieldPath(fieldPath || null);
      const linkPath = fieldEl.getAttribute('data-link-path') || undefined;
      const elLabel = fieldEl.getAttribute('data-element-label') || secLabel || 'Elemen Halaman';
      const elType = (fieldEl.getAttribute('data-element-type') as any) || 'heading';

      window.parent.postMessage(
        {
          type: 'CMS_ELEMENT_SELECTED',
          element: {
            sectionId: secId,
            elementType: elType,
            label: elLabel,
            fieldPath,
            linkPath,
          },
        },
        '*'
      );
      return;
    }

    setSelectedFieldPath(null);
    window.parent.postMessage(
      {
        type: 'CMS_ELEMENT_SELECTED',
        element: {
          sectionId: secId,
          elementType: 'section',
          label: secLabel || getSectionTitle(secId),
        },
      },
      '*'
    );
  };

  return (
    <div className="w-full bg-white text-slate-900 overflow-x-hidden min-h-screen flex flex-col justify-between">
      {/* Visual CMS Hover & Active Component Borders */}
      {isVisualCms && !visualPreviewOnly && (
        <style>{`
          [data-field-path],
          [data-cms-element] {
            transition: outline-color 0.15s ease, background-color 0.15s ease;
          }
          [data-field-path]:hover,
          [data-cms-element]:hover {
            outline: 1.5px dashed #3b82f6 !important;
            outline-offset: 3px;
            border-radius: 3px;
            cursor: pointer !important;
          }
          #canva-wrapper-navbar:hover header {
            outline: 2px dashed #3b82f6 !important;
            outline-offset: -2px;
          }
          ${
            selectedSectionId === 'navbar'
              ? `#canva-wrapper-navbar header {
                   outline: 2.5px solid #2563eb !important;
                   outline-offset: -2px;
                   box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.55) !important;
                 }`
              : ''
          }
          ${
            selectedFieldPath
              ? `[data-field-path="${selectedFieldPath.replace(/"/g, '\\"')}"] {
                   outline: 2px solid #dfa82e !important;
                   outline-offset: 4px;
                   border-radius: 4px;
                   background-color: rgba(223, 168, 46, 0.1) !important;
                 }`
              : ''
          }
        `}</style>
      )}

      {/* Website Global Navbar (dihilangkan saat clean snapshot untuk GrapesJS) */}
      {!isCleanMode && (
        <div
          id="canva-wrapper-navbar"
          onClickCapture={(e) => {
            if (isVisualCms) {
              handleVisualSectionClick(e, 'navbar', 'Menu Navigasi Atas');
              return;
            }
            if (!isEditMode) return;
            const target = e.target as HTMLElement;
            if (target.closest('[data-canva-action]')) return;
            handleSelectSection('navbar');
          }}
          className={`relative ${
            isVisualCms && !visualPreviewOnly ? 'cursor-pointer' : ''
          } ${
            isEditMode && selectedSectionId === 'navbar'
              ? 'ring-2 ring-[#dfa82e] z-50'
              : ''
          }`}
        >
          <Navbar />
          {isVisualCms && !visualPreviewOnly && selectedSectionId === 'navbar' && (
            <div className="fixed top-[62px] left-3 z-[80] px-2.5 py-1 rounded-md bg-[#2563eb] text-white text-[11px] font-semibold shadow-lg pointer-events-none">
              Sedang Diedit: Menu Navigasi Atas
            </div>
          )}
        </div>
      )}

      {/* PAGE SWITCHER VIEW */}
      <main id="preview-main-content" className="flex-1">
        {/* 1. BERANDA (HOME) */}
        {currentPage === 'home' && (
          <div className="flex flex-col">
            {sectionsToRender.map((secId: string, idx: number) => {
              const isHidden = content?.hiddenSections?.includes(secId);
              if (isHidden && !isEditMode) return null;

              const secName = getSectionTitle(secId);
              const isSelected = selectedSectionId === secId;

              return (
                <div 
                  key={secId} 
                  id={`canva-wrapper-${secId}`} 
                  onClickCapture={(e) => {
                    if (isVisualCms) {
                      handleVisualSectionClick(e, secId, secName);
                      return;
                    }
                    if (!isEditMode) return;
                    const target = e.target as HTMLElement;
                    if (target.closest('[data-canva-action]')) return;
                    handleSelectSection(secId);
                  }}
                  className={`relative group/canvasection transition-all ${
                    isEditMode || (isVisualCms && !visualPreviewOnly) ? 'cursor-pointer' : ''
                  } ${
                    isEditMode && isSelected ? 'ring-2 ring-[#dfa82e] z-10' : ''
                  }`}
                >
                  {isVisualCms && !visualPreviewOnly && (
                    <div
                      className={`pointer-events-none absolute inset-0 z-40 transition-all ${
                        isSelected
                          ? 'border-2 border-[#2563eb] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.45)]'
                          : 'border border-transparent group-hover/canvasection:border-dashed group-hover/canvasection:border-blue-400/80'
                      }`}
                    />
                  )}
                  {isVisualCms && !visualPreviewOnly && isSelected && (
                    <div className="absolute top-3 left-3 z-50 px-2.5 py-1 rounded-md bg-[#2563eb] text-white text-[11px] font-semibold shadow-lg pointer-events-none">
                      Sedang Diedit: {secName}
                    </div>
                  )}
                  {/* Clean Section Control Bar (Hanya Tampil Saat Mode Editor) */}
                  {isEditMode && (
                    <div 
                      data-canva-bar="true"
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.add('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                      }}
                      onDragLeave={(e) => {
                        e.currentTarget.classList.remove('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.remove('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                        let compType = '';
                        try {
                          const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
                          if (raw) {
                            const data = JSON.parse(raw);
                            compType = data.componentType;
                          }
                        } catch (_) {}
                        if (!compType && (window as any).parent?.__draggedComponentType) {
                          compType = (window as any).parent.__draggedComponentType;
                        }
                        window.parent.postMessage({
                          type: 'INSERT_COMPONENT_BEFORE',
                          targetSectionId: secId,
                          componentType: compType || 'banner',
                        }, '*');
                      }}
                      className={`border-y select-none py-1.5 px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 transition-all z-20 ${
                        isSelected 
                          ? 'bg-[#171f33] border-[#dfa82e]' 
                          : 'bg-[#0f1524] border-[#25304a] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`px-2 py-0.5 rounded font-bold text-[11px] border shrink-0 ${
                          isSelected 
                            ? 'bg-[#dfa82e] text-[#0a1420] border-[#dfa82e]' 
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                          Bagian {idx + 1}
                        </span>
                        <span className="font-semibold text-white text-xs truncate">
                          {secName}
                        </span>
                        {isSelected && (
                          <span className="text-[11px] bg-[#dfa82e]/20 text-[#dfa82e] border border-[#dfa82e]/40 font-semibold px-2 py-0.5 rounded shrink-0">
                            Sedang Diedit
                          </span>
                        )}
                        {isHidden && (
                          <span className="text-[11px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded font-semibold shrink-0">
                            Disembunyikan
                          </span>
                        )}
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex items-center gap-1 shrink-0" data-canva-action="true">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.parent.postMessage({ type: 'MOVE_SECTION_UP', sectionId: secId }, '*');
                          }}
                          disabled={idx === 0}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-25 text-slate-300 transition-colors cursor-pointer"
                          title="Geser Bagian ke Atas"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.parent.postMessage({ type: 'MOVE_SECTION_DOWN', sectionId: secId }, '*');
                          }}
                          disabled={idx === sectionsToRender.length - 1}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-25 text-slate-300 transition-colors cursor-pointer"
                          title="Geser Bagian ke Bawah"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectSection(secId);
                          }}
                          className="px-2.5 py-1 rounded bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Buka Pengaturan Bagian Ini"
                        >
                          <Settings className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.parent.postMessage({ type: 'OPEN_INSERT_MODAL_BEFORE', targetSectionId: secId }, '*');
                          }}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 border border-slate-700 transition-colors cursor-pointer"
                          title="Sisipkan Bagian Baru di Atas Bagian Ini"
                        >
                          <Plus className="w-3 h-3 text-[#dfa82e]" />
                          <span className="hidden sm:inline">Sisipkan</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            window.parent.postMessage({ type: 'DELETE_SECTION', sectionId: secId }, '*');
                          }}
                          className="p-1 rounded bg-rose-950/40 hover:bg-rose-900/70 text-rose-300 border border-rose-500/30 transition-colors cursor-pointer"
                          title={secId.startsWith('custom-div-') ? 'Hapus Bagian Ini' : 'Sembunyikan Bagian Ini'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Konten Komponen / Seksi Asli */}
                  {!isHidden && renderSectionById(secId)}
                </div>
              );
            })}

            {/* Dropzone Paling Bawah Halaman */}
            {isEditMode && (
              <div 
                data-canva-bar="true"
                className="p-4 bg-[#0f1524] border-t border-[#25304a]"
              >
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                  }}
                  onDragLeave={(e) => {
                    e.currentTarget.classList.remove('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('bg-[#dfa82e]/20', 'border-[#dfa82e]');
                    let compType = '';
                    try {
                      const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
                      if (raw) {
                        const data = JSON.parse(raw);
                        compType = data.componentType;
                      }
                    } catch (_) {}
                    if (!compType && (window as any).parent?.__draggedComponentType) {
                      compType = (window as any).parent.__draggedComponentType;
                    }
                    window.parent.postMessage({
                      type: 'INSERT_COMPONENT_BEFORE',
                      targetSectionId: '__end__',
                      componentType: compType || 'banner',
                    }, '*');
                  }}
                  onClick={() => {
                    window.parent.postMessage({
                      type: 'OPEN_INSERT_MODAL_BEFORE',
                      targetSectionId: '__end__',
                    }, '*');
                  }}
                  className="border-2 border-dashed border-[#dfa82e]/40 hover:border-[#dfa82e] bg-[#161e31]/60 hover:bg-[#dfa82e]/10 rounded-xl py-3 px-4 text-center transition-all cursor-pointer flex items-center justify-center gap-2 group"
                >
                  <Plus className="w-4 h-4 text-[#dfa82e] group-hover:scale-110 transition-transform" />
                  <span className="text-slate-200 font-semibold text-xs">
                    Tambah Bagian Baru di Bawah Halaman (atau Tarik Blok ke Sini)
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. TENTANG KAMI */}
        {currentPage === 'about' && (
          <div className="min-h-screen bg-gray-50">
            <div
              onClickCapture={() => isEditMode && handleSelectSection('about')}
              className="bg-gradient-to-b from-[#142740] to-[#0a1420] text-white border-b border-[#dfa82e]/25 pt-28 pb-12 cursor-pointer"
            >
              <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
                  <span>Beranda</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-[#dfa82e] font-semibold">Tentang Kami</span>
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/20 border border-[#dfa82e]/40 rounded-full text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-3">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Mengenal SELECO</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight uppercase">
                    Integritas Profesional, Komitmen terhadap Kepastian
                  </h1>
                  <div className="w-16 h-1 bg-[#dfa82e] mt-4 mb-4" />
                  <p className="text-sm md:text-base text-slate-200 max-w-2xl leading-relaxed font-light">
                    Kenali visi, nilai, standar profesional, dan tim di balik PT SELECO SWAKARYA NUSANTARA. Sebagai mitra layanan terintegrasi, kami mendukung kebutuhan dan pertumbuhan bisnis Anda melalui berbagai bidang keahlian di seluruh Indonesia.
                  </p>
                </div>
              </div>
            </div>

            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'about', 'Profil Tentang SELECO');
                else if (isEditMode) handleSelectSection('about');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'about' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <AboutSection />
            </div>
            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'retainer', 'Program Retainer');
                else if (isEditMode) handleSelectSection('retainer');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'retainer' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <RetainerSection />
            </div>

            {/* Custom components on about page */}
            {content?.customSections?.filter((c: any) => c.page === 'about').map((custom: any) => renderCustomSection(custom))}

            {/* CTA Footer Banner */}
            <div className="py-14 bg-[#0f2034] border-t border-[#dfa82e]/30 text-center text-white">
              <div className="container mx-auto max-w-3xl px-4">
                <h2 className="text-2xl md:text-3xl font-bold text-white mb-3 uppercase tracking-wide">
                  Mari Diskusikan Kebutuhan Bisnis Anda
                </h2>
                <p className="text-sm md:text-base text-slate-300 mb-7 font-light">
                  Dapatkan pendampingan profesional melalui konsultasi awal secara langsung maupun virtual.{' '}
                  <span className="text-[#dfa82e] font-bold">#YouBetterWithUs</span>
                </p>
                <div className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#dfa82e] text-[#0a1420] font-bold text-xs uppercase tracking-widest rounded-lg">
                  <span>Hubungi Kami</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. LAYANAN */}
        {currentPage === 'services' && (
          <div className="min-h-screen bg-gray-50">
            <div
              onClickCapture={() => isEditMode && handleSelectSection('services')}
              className="bg-gradient-to-b from-[#142740] to-[#0a1420] text-white border-b border-[#dfa82e]/25 pt-28 pb-12 cursor-pointer"
            >
              <div className="container mx-auto px-4 max-w-7xl">
                <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
                  <span>Beranda</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-[#dfa82e] font-semibold">Direktori Layanan</span>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/20 border border-[#dfa82e]/40 rounded-full text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-3">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Satu Direktori untuk Beragam Kebutuhan Bisnis</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight uppercase">
                      Temukan {totalServices} Layanan Legal dan Korporasi
                    </h1>
                    <div className="w-16 h-1 bg-[#dfa82e] mt-4 mb-4" />
                    <p className="text-sm md:text-base text-slate-200 max-w-2xl leading-relaxed font-light">
                      Temukan solusi yang relevan melalui lima kategori layanan utama, yaitu Perizinan OSS RBA, Keimigrasian &amp; TKA, Perpajakan, Pertanahan, serta Ketenagakerjaan &amp; SDM.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 text-center shrink-0">
                    <div className="bg-white/10 border border-white/20 rounded-xl px-6 py-3">
                      <p className="text-2xl sm:text-3xl font-extrabold text-[#dfa82e]">
                        <EditableText
                          fieldPath="global.totalServices"
                          fallback={totalServices}
                          label="Jumlah Total Layanan"
                        />
                      </p>
                      <p className="text-xs text-slate-300 uppercase tracking-wider font-semibold mt-0.5">Pilihan Layanan Profesional</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Services Grid Section */}
            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'services', 'Direktori Layanan');
                else if (isEditMode) handleSelectSection('services');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'services' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <ServicesSection />
            </div>
            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'retainer', 'Program Retainer');
                else if (isEditMode) handleSelectSection('retainer');
              }}
              className="relative"
            >
              <RetainerSection />
            </div>

            {/* Custom components on services page */}
            {content?.customSections?.filter((c: any) => c.page === 'services').map((custom: any) => renderCustomSection(custom))}
          </div>
        )}

        {/* 4. INSIGHT */}
        {currentPage === 'insight' && (
          <div className="min-h-screen bg-white">
            <div
              onClickCapture={() => isEditMode && handleSelectSection('insights')}
              className="bg-gradient-to-b from-[#142740] to-[#0a1420] text-white border-b border-[#dfa82e]/25 pt-28 pb-12 cursor-pointer"
            >
              <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
                  <span>Beranda</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-[#dfa82e] font-semibold">Insight</span>
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/20 border border-[#dfa82e]/40 rounded-full text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-3">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>PUBLIKASI &amp; REGULASI</span>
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

            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'insights', 'Publikasi & Insight');
                else if (isEditMode) handleSelectSection('insights');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'insights' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <InsightsSection />
            </div>

            {/* Custom components on insight page */}
            {content?.customSections?.filter((c: any) => c.page === 'insight').map((custom: any) => renderCustomSection(custom))}
          </div>
        )}

        {/* 5. KONTAK */}
        {currentPage === 'contact' && (
          <div className="min-h-screen bg-gray-50">
            <div
              onClickCapture={() => isEditMode && handleSelectSection('contact')}
              className="bg-gradient-to-b from-[#142740] to-[#0a1420] text-white border-b border-[#dfa82e]/25 pt-28 pb-12 cursor-pointer"
            >
              <div className="container mx-auto px-4 max-w-6xl">
                <div className="flex items-center gap-2 text-xs text-slate-300 mb-3">
                  <span>Beranda</span>
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-[#dfa82e] font-semibold">Kontak</span>
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#dfa82e]/20 border border-[#dfa82e]/40 rounded-full text-[#dfa82e] text-xs font-bold uppercase tracking-widest mb-3">
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>LAYANAN KONSULTASI</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-tight uppercase">
                    Pendampingan Strategis untuk Kebutuhan Bisnis
                  </h1>
                  <div className="w-16 h-1 bg-[#dfa82e] mt-4 mb-4" />
                  <p className="text-sm md:text-base text-slate-200 max-w-2xl leading-relaxed font-light">
                    Dapatkan arahan profesional terkait aspek perizinan, keimigrasian, perpajakan, pertanahan, dan pengelolaan SDM perusahaan. Seluruh kebutuhan Anda didampingi melalui satu kemitraan layanan terpadu.
                  </p>
                </div>
              </div>
            </div>

            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'contact', 'Kontak & Formulir');
                else if (isEditMode) handleSelectSection('contact');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'contact' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <ContactSection />
            </div>
            <div
              onClickCapture={(e) => {
                if (isVisualCms) handleVisualSectionClick(e, 'faq', 'Tanya Jawab (FAQ)');
                else if (isEditMode) handleSelectSection('faq');
              }}
              className="relative"
            >
              {isVisualCms && !visualPreviewOnly && selectedSectionId === 'faq' && (
                <div className="pointer-events-none absolute inset-0 z-40 border-2 border-[#2563eb]" />
              )}
              <FAQSection />
            </div>

            {/* Custom components on contact page */}
            {content?.customSections?.filter((c: any) => c.page === 'contact').map((custom: any) => renderCustomSection(custom))}
          </div>
        )}
      </main>

      {/* Website Global Footer (dihilangkan saat clean snapshot untuk GrapesJS) */}
      {!isCleanMode && (
        <div
          id="canva-wrapper-footer"
          onClickCapture={(e) => {
            if (isVisualCms) {
              handleVisualSectionClick(e, 'footer', 'Footer Website');
              return;
            }
            if (!isEditMode) return;
            const target = e.target as HTMLElement;
            if (target.closest('[data-canva-action]')) return;
            handleSelectSection('footer');
          }}
          className={`relative group/canvasfooter ${
            isVisualCms && !visualPreviewOnly ? 'cursor-pointer' : ''
          } ${
            isEditMode && selectedSectionId === 'footer'
              ? 'ring-2 ring-[#dfa82e] z-20'
              : ''
          }`}
        >
          {isVisualCms && !visualPreviewOnly && (
            <div
              className={`pointer-events-none absolute inset-0 z-40 transition-all ${
                selectedSectionId === 'footer'
                  ? 'border-2 border-[#2563eb] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.45)]'
                  : 'border border-transparent group-hover/canvasfooter:border-dashed group-hover/canvasfooter:border-blue-400/80'
              }`}
            />
          )}
          {isVisualCms && !visualPreviewOnly && selectedSectionId === 'footer' && (
            <div className="absolute top-3 left-3 z-50 px-2.5 py-1 rounded-md bg-[#2563eb] text-white text-[11px] font-semibold shadow-lg pointer-events-none">
              Sedang Diedit: Footer Website
            </div>
          )}
          <Footer />
        </div>
      )}
    </div>
  );
}

export default function AdminPreviewPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Memuat tampilan halaman...</div>}>
      <PreviewContent />
    </Suspense>
  );
}
