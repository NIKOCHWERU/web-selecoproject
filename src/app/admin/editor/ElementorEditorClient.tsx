'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  RefreshCw,
  Layers,
  FileText,
  Eye,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Type,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  History,
  Copy,
  ZoomIn,
  ZoomOut,
  GripVertical,
  HelpCircle,
  MessageCircle,
  Palette,
  Sliders,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Box,
  Phone,
  Code,
  Building2,
  Briefcase,
  ShieldCheck,
  Newspaper,
  BarChart3,
  LayoutTemplate,
  EyeOff,
  PanelLeft,
  PanelRight,
  Globe,
  Upload,
  RotateCcw,
  Menu,
  Sparkles,
} from 'lucide-react';
import { defaultSiteContent, SiteContent, defaultSectionOrder } from '@/data/defaultSiteContent';
import { compressImageToDataUrl } from '@/lib/imageUtils';

export type PreviewPageOption = 'home' | 'about' | 'services' | 'insight' | 'contact';

interface HistorySnapshot {
  id: string;
  time: string;
  action: string;
  content: SiteContent;
}

interface ComponentTemplate {
  type: 'banner' | 'text' | 'columns' | 'cta' | 'faq' | 'image' | 'html' | 'blank';
  title: string;
  desc: string;
  icon: React.ReactNode;
  badge: string;
}

// Komponen pembantu Upload Foto dari komputer + URL untuk orang awam
function ImageUploadField({
  label,
  value,
  onChange,
  onClear,
  helpText,
}: {
  label: string;
  value: string;
  onChange: (newVal: string) => void;
  onClear?: () => void;
  helpText?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1600, 1600, 0.84);
      onChange(dataUrl);
    } catch (err) {
      console.error('Gagal memproses gambar:', err);
      alert('Gagal membaca file gambar. Coba file JPG/PNG lain.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2 p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47]">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-200">{label}</label>
        {value && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] text-rose-300 hover:text-rose-200 font-semibold cursor-pointer"
          >
            Hapus
          </button>
        )}
      </div>

      {value && (
        <div className="relative h-24 w-full rounded-lg overflow-hidden border border-[#252f47] bg-slate-900">
          <img src={value} alt={label} className="w-full h-full object-cover" />
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={isProcessing}
        className="w-full py-2 px-3 rounded-lg bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>{isProcessing ? 'Memproses Foto...' : 'Upload Foto dari Komputer'}</span>
      </button>

      <div>
        <span className="text-[10px] text-slate-400 block mb-1">Atau tempel link gambar (URL):</span>
        <input
          type="text"
          value={value?.startsWith('data:') ? '' : value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={value?.startsWith('data:') ? '(Menggunakan foto hasil upload)' : 'https://...'}
          className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-[#dfa82e]"
        />
      </div>

      {helpText && <p className="text-[10px] text-slate-400 leading-relaxed">{helpText}</p>}
    </div>
  );
}

export default function ElementorEditorClient() {
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [activePage, setActivePage] = useState<PreviewPageOption>('home');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLoadingServer, setIsLoadingServer] = useState<boolean>(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  // Left Sidebar Tabs: 'sections' | 'elements' | 'pages' | 'global'
  const [leftTab, setLeftTab] = useState<'sections' | 'elements' | 'pages' | 'global'>('sections');
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);

  // Selected Section & Right Inspector Panel ('content' | 'design' | 'layout')
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>('hero');
  const [showPropertiesPanel, setShowPropertiesPanel] = useState<boolean>(true);
  const [propertyTab, setPropertyTab] = useState<'content' | 'design' | 'layout'>('content');

  // Accordion states inside Right Panel
  const [openPillarIdx, setOpenPillarIdx] = useState<number | null>(0);
  const [openArticleIdx, setOpenArticleIdx] = useState<number | null>(0);
  const [openValueIdx, setOpenValueIdx] = useState<number | null>(0);

  // Modal Insert Component Before Target Section
  const [insertModalTarget, setInsertModalTarget] = useState<string | null>(null);

  // Drag and drop state for sidebar reordering
  const [draggedSectionIndex, setDraggedSectionIndex] = useState<number | null>(null);

  // Undo / Redo & Save States History
  const [undoStack, setUndoStack] = useState<SiteContent[]>([]);
  const [redoStack, setRedoStack] = useState<SiteContent[]>([]);
  const [historySnapshots, setHistorySnapshots] = useState<HistorySnapshot[]>([]);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sectionInfo: Record<string, { name: string; icon: React.ReactNode; desc: string }> = {
    navbar: { name: 'Menu Navigasi Atas', icon: <Menu className="w-4 h-4" />, desc: 'Logo, daftar menu atas, tombol CTA' },
    hero: { name: 'Hero Banner Utama', icon: <LayoutTemplate className="w-4 h-4" />, desc: 'Judul pembuka, video latar, tombol utama' },
    'trust-stats': { name: 'Statistik Kepercayaan', icon: <BarChart3 className="w-4 h-4" />, desc: '4 kartu angka pencapaian' },
    about: { name: 'Tentang SELECO', icon: <Building2 className="w-4 h-4" />, desc: 'Profil perusahaan, foto, dan 4 nilai kerja' },
    services: { name: '5 Pilar Layanan', icon: <Briefcase className="w-4 h-4" />, desc: '5 kartu layanan & kotak pencarian' },
    retainer: { name: 'Program Retainer', icon: <ShieldCheck className="w-4 h-4" />, desc: 'Pendampingan bulanan & daftar poin' },
    insights: { name: 'Publikasi & Insight', icon: <Newspaper className="w-4 h-4" />, desc: '3 kartu artikel di Beranda' },
    faq: { name: 'Tanya Jawab (FAQ)', icon: <HelpCircle className="w-4 h-4" />, desc: 'Daftar pertanyaan yang sering diajukan' },
    contact: { name: 'Kontak & Alamat Kantor', icon: <Phone className="w-4 h-4" />, desc: 'WhatsApp, email, alamat, dan formulir' },
    footer: { name: 'Bagian Bawah (Footer)', icon: <LayoutTemplate className="w-4 h-4" />, desc: 'Profil singkat, alamat, hak cipta' },
  };

  const componentTemplates: ComponentTemplate[] = [
    {
      type: 'banner',
      title: 'Banner Promo / Pengumuman',
      desc: 'Judul besar, latar belakang berwarna, keterangan, dan tombol.',
      icon: <LayoutTemplate className="w-4 h-4" />,
      badge: 'BANNER',
    },
    {
      type: 'text',
      title: 'Teks & Penjelasan',
      desc: 'Judul bagian, subjudul, dan paragraf informasi bebas.',
      icon: <Type className="w-4 h-4" />,
      badge: 'TEKS',
    },
    {
      type: 'cta',
      title: 'Kotak Ajakan & Tombol WhatsApp',
      desc: 'Ajakan konsultasi dengan tombol langsung terhubung ke WhatsApp.',
      icon: <MessageCircle className="w-4 h-4" />,
      badge: 'WHATSAPP',
    },
    {
      type: 'columns',
      title: '3 Kartu Keunggulan',
      desc: '3 kotak sejajar untuk menampilkan keunggulan atau poin layanan.',
      icon: <BarChart3 className="w-4 h-4" />,
      badge: '3 KOLOM',
    },
    {
      type: 'faq',
      title: 'Daftar Tanya Jawab',
      desc: 'Bagian pertanyaan & jawaban tambahan.',
      icon: <HelpCircle className="w-4 h-4" />,
      badge: 'FAQ',
    },
    {
      type: 'image',
      title: 'Foto & Keterangan',
      desc: 'Menampilkan foto/poster besar beserta judul dan keterangan.',
      icon: <ImageIcon className="w-4 h-4" />,
      badge: 'GAMBAR',
    },
    {
      type: 'html',
      title: 'Peta Google / Video YouTube',
      desc: 'Sisipkan peta lokasi Google Maps, video YouTube, atau kode HTML.',
      icon: <Code className="w-4 h-4" />,
      badge: 'PETA / VIDEO',
    },
    {
      type: 'blank',
      title: 'Bagian Kosong Bebas',
      desc: 'Bagian serbaguna yang bisa diatur warna, teks, dan gambarnya.',
      icon: <Box className="w-4 h-4" />,
      badge: 'KOSONG',
    },
  ];

  // 1. Initial Load: Selalu ambil data terbaru dari server
  useEffect(() => {
    const auth = sessionStorage.getItem('seleco_admin_auth_editor') || sessionStorage.getItem('seleco_admin_auth');
    if (auth !== 'true') {
      window.location.href = '/admin';
      return;
    }

    sessionStorage.setItem('seleco_editor_mode', 'click_to_edit');
    fetchCurrentContent();
  }, []);

  const fetchCurrentContent = async () => {
    setIsLoadingServer(true);
    try {
      const res = await fetch('/api/admin/content', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.content) {
          setContent(data.content);
          localStorage.setItem('seleco_site_content', JSON.stringify(data.content));
          addSnapshot('Data Terbaru dari Server', data.content);
          sendContentToIframe(data.content);
          setHasUnsavedChanges(false);
        }
      }
    } catch (err) {
      console.error('Error loading content:', err);
    } finally {
      setIsLoadingServer(false);
    }
  };

  const addSnapshot = (action: string, newContent: SiteContent) => {
    const snapshot: HistorySnapshot = {
      id: `snap-${Date.now()}`,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      action,
      content: JSON.parse(JSON.stringify(newContent)),
    };
    setHistorySnapshots((prev) => [snapshot, ...prev.slice(0, 29)]);
  };

  // Broadcast to Preview Iframe
  const sendContentToIframe = (contentToSend: SiteContent) => {
    try {
      sessionStorage.setItem('seleco_live_preview_content', JSON.stringify(contentToSend));
      sessionStorage.setItem('seleco_editor_mode', 'click_to_edit');
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'UPDATE_SITE_CONTENT', content: contentToSend },
          '*'
        );
      }
    } catch (e) {
      console.error('Error broadcasting to iframe:', e);
    }
  };

  const sendPageToIframe = (page: PreviewPageOption) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'SET_PREVIEW_PAGE', page }, '*');
    }
  };

  const sendSelectedSectionToIframe = (sectionId: string | null) => {
    if (iframeRef.current?.contentWindow && sectionId) {
      iframeRef.current.contentWindow.postMessage({ type: 'SET_SELECTED_SECTION', sectionId }, '*');
    }
  };

  // Listen to messages from iframe
  useEffect(() => {
    const handleIframeMessage = (e: MessageEvent) => {
      if (e.data?.type === 'PREVIEW_IFRAME_READY') {
        sendContentToIframe(content);
        sendPageToIframe(activePage);
        if (selectedSectionId) {
          sendSelectedSectionToIframe(selectedSectionId);
        }
      }
      if (e.data?.type === 'SECTION_SELECTED' && e.data.sectionId) {
        setSelectedSectionId(e.data.sectionId);
        setShowPropertiesPanel(true);
      }
      if (e.data?.type === 'ON_ELEMENT_UPDATED' && e.data.content) {
        pushStateChange('Edit Langsung di Tampilan', e.data.content);
      }
      if (e.data?.type === 'INSERT_COMPONENT_BEFORE') {
        insertComponentBefore(e.data.targetSectionId, e.data.componentType || 'banner');
      }
      if (e.data?.type === 'OPEN_INSERT_MODAL_BEFORE') {
        setInsertModalTarget(e.data.targetSectionId);
      }
      if (e.data?.type === 'MOVE_SECTION_UP') {
        moveSectionUp(e.data.sectionId);
      }
      if (e.data?.type === 'MOVE_SECTION_DOWN') {
        moveSectionDown(e.data.sectionId);
      }
      if (e.data?.type === 'DELETE_SECTION') {
        handleDeleteSection(e.data.sectionId);
      }
    };
    window.addEventListener('message', handleIframeMessage);
    return () => window.removeEventListener('message', handleIframeMessage);
  }, [content, activePage, selectedSectionId]);

  const pushStateChange = (actionName: string, newContent: SiteContent) => {
    setUndoStack((prev) => [...prev.slice(-25), content]);
    setRedoStack([]);
    setContent(newContent);
    setHasUnsavedChanges(true);
    addSnapshot(actionName, newContent);
    sendContentToIframe(newContent);
  };

  // Generic nested path updater (supports arrays like "about.values.0.title", "navbar.links.1.name")
  const updatePath = (path: string, value: any, actionLabel?: string) => {
    const parts = path.split('.');
    const copy: any = JSON.parse(JSON.stringify(content));
    let cur = copy;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      const nextPart = parts[i + 1];
      if (cur[part] === undefined || cur[part] === null) {
        cur[part] = /^\d+$/.test(nextPart) ? [] : {};
      }
      cur = cur[part];
    }
    cur[parts[parts.length - 1]] = value;
    pushStateChange(actionLabel || `Ubah ${parts[parts.length - 1]}`, copy);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, content]);
    setContent(previous);
    setHasUnsavedChanges(true);
    sendContentToIframe(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, content]);
    setContent(next);
    setHasUnsavedChanges(true);
    sendContentToIframe(next);
  };

  const handleRestoreSnapshot = (snapshot: HistorySnapshot) => {
    if (!confirm(`Kembalikan tampilan ke versi: "${snapshot.action}" (${snapshot.time})?`)) return;
    pushStateChange(`Pulihkan: ${snapshot.action}`, snapshot.content);
    setShowHistoryModal(false);
  };

  const handleSelectPage = (page: PreviewPageOption) => {
    setActivePage(page);
    sendPageToIframe(page);
    if (page === 'home') setSelectedSectionId('hero');
    else if (page === 'about') setSelectedSectionId('about');
    else if (page === 'services') setSelectedSectionId('services');
    else if (page === 'insight') setSelectedSectionId('insights');
    else if (page === 'contact') setSelectedSectionId('contact');
  };

  const handleSelectSection = (secId: string) => {
    setSelectedSectionId(secId);
    setShowPropertiesPanel(true);
    sendSelectedSectionToIframe(secId);
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'SCROLL_TO_SECTION', sectionId: secId },
        '*'
      );
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccessMessage(null);
    try {
      localStorage.setItem('seleco_site_content', JSON.stringify(content));
      sessionStorage.setItem('seleco_live_preview_content', JSON.stringify(content));

      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        setHasUnsavedChanges(false);
        addSnapshot('Simpan Perubahan', content);
        setSaveSuccessMessage('Perubahan berhasil disimpan ke server.');
        setTimeout(() => setSaveSuccessMessage(null), 4000);
      } else {
        alert('Gagal menyimpan ke server. Silakan coba kembali.');
      }
    } catch (err) {
      console.error('Error saving:', err);
      alert('Terjadi kesalahan koneksi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    setIsSaving(true);
    setSaveSuccessMessage(null);
    const liveContent: SiteContent = {
      ...content,
      siteMode: {
        badgeText: content.siteMode?.badgeText ?? defaultSiteContent.siteMode?.badgeText ?? '',
        title: content.siteMode?.title ?? defaultSiteContent.siteMode?.title ?? '',
        subtitle: content.siteMode?.subtitle ?? defaultSiteContent.siteMode?.subtitle ?? '',
        estimatedDate: content.siteMode?.estimatedDate ?? defaultSiteContent.siteMode?.estimatedDate ?? '',
        whatsappText: content.siteMode?.whatsappText ?? defaultSiteContent.siteMode?.whatsappText ?? '',
        status: 'live',
      },
    };
    try {
      setContent(liveContent);
      localStorage.setItem('seleco_site_content', JSON.stringify(liveContent));
      sessionStorage.setItem('seleco_live_preview_content', JSON.stringify(liveContent));

      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: liveContent }),
      });

      if (res.ok) {
        setHasUnsavedChanges(false);
        addSnapshot('Publikasikan Website', liveContent);
        setSaveSuccessMessage('Website berhasil disimpan dan tayang langsung untuk umum.');
        setTimeout(() => setSaveSuccessMessage(null), 4500);
      } else {
        alert('Gagal mempublikasikan ke server. Silakan coba kembali.');
      }
    } catch (err) {
      console.error('Error publishing:', err);
      alert('Terjadi kesalahan koneksi saat mempublikasikan.');
    } finally {
      setIsSaving(false);
    }
  };

  const getCurrentPageSections = (): string[] => {
    const pageOrder = content.sectionOrder?.[activePage] || defaultSectionOrder[activePage] || [];
    const customPageIds = (content.customSections || [])
      .filter((c: any) => !c.page || c.page === activePage)
      .map((c: any) => c.id);

    const merged = [...pageOrder];
    customPageIds.forEach((id: string) => {
      if (!merged.includes(id)) {
        merged.push(id);
      }
    });
    return merged;
  };

  // Update properties (custom section, standard section content, global, or styles)
  const updateSectionProperty = (propKey: string, value: any) => {
    if (!selectedSectionId) return;

    if (selectedSectionId.startsWith('custom-div-')) {
      const updatedCustom = (content.customSections || []).map((sec: any) => {
        if (sec.id === selectedSectionId) {
          return { ...sec, [propKey]: value };
        }
        return sec;
      });
      pushStateChange(`Ubah ${propKey}`, { ...content, customSections: updatedCustom });
      return;
    }

    if (propKey.startsWith('global.')) {
      updatePath(propKey, value, `Ubah ${propKey.replace('global.', '')}`);
      return;
    }

    const designKeys = new Set([
      'bg',
      'textColor',
      'bgImage',
      'textAlign',
      'fontSize',
      'fontFamily',
      'paddingY',
      'paddingX',
      'marginY',
      'maxWidth',
      'borderRadius',
      'boxShadow',
    ]);

    if (!designKeys.has(propKey) && selectedSectionId !== 'navbar') {
      const secKey = selectedSectionId as keyof SiteContent;
      if (content[secKey] && typeof content[secKey] === 'object') {
        const newContent: SiteContent = {
          ...content,
          [secKey]: {
            ...(content[secKey] as any),
            [propKey]: value,
          },
        };
        pushStateChange(`Ubah ${propKey}`, newContent);
        return;
      }
    }

    // Style override in content.styles
    const currentStyles = content.styles || {};
    const secStyle = currentStyles[selectedSectionId] || {};
    const newContent: SiteContent = {
      ...content,
      styles: {
        ...currentStyles,
        [selectedSectionId]: {
          ...secStyle,
          [propKey]: value,
        },
      },
    };
    pushStateChange(`Ubah tampilan ${propKey}`, newContent);
  };

  const getSelectedSectionProperty = (propKey: string, fallback: any = ''): any => {
    if (!selectedSectionId) return fallback;

    if (selectedSectionId.startsWith('custom-div-')) {
      const custom: any = (content.customSections || []).find((c: any) => c.id === selectedSectionId);
      if (custom && custom[propKey] !== undefined) return custom[propKey];
      return fallback;
    }

    if (propKey.startsWith('global.')) {
      const field = propKey.replace('global.', '') as keyof typeof content.global;
      return content.global?.[field] !== undefined ? content.global[field] : fallback;
    }

    const secStyle: any = (content.styles as any)?.[selectedSectionId];
    if (secStyle && secStyle[propKey] !== undefined) {
      return secStyle[propKey];
    }

    const secKey = selectedSectionId as keyof SiteContent;
    if (content[secKey] && typeof content[secKey] === 'object' && propKey in (content[secKey] as any)) {
      return (content[secKey] as any)[propKey];
    }

    return fallback;
  };

  const handleResetSectionDesign = () => {
    if (!selectedSectionId) return;
    if (selectedSectionId.startsWith('custom-div-')) {
      const updatedCustom = (content.customSections || []).map((sec: any) => {
        if (sec.id === selectedSectionId) {
          return {
            ...sec,
            bg: '#ffffff',
            textColor: '#0f172a',
            bgImage: '',
            paddingY: '64px',
            paddingX: '24px',
            marginY: '0px',
            maxWidth: '1152px',
            textAlign: 'center',
            fontSize: '36px',
            fontFamily: 'serif',
            borderRadius: '0px',
            boxShadow: 'none',
          };
        }
        return sec;
      });
      pushStateChange('Reset tampilan bagian', { ...content, customSections: updatedCustom });
      return;
    }

    const currentStyles = { ...(content.styles || {}) };
    delete currentStyles[selectedSectionId];
    delete currentStyles[`section.${selectedSectionId}`];
    pushStateChange('Reset tampilan ke bawaan', { ...content, styles: currentStyles });
  };

  // ── MANAGE ARRAY ITEMS (Hero Pills, Retainer Checklist, FAQ, Navbar Links) ──
  const handleAddHeroPill = () => {
    const current = content.hero?.featurePills || [];
    updatePath('hero.featurePills', [...current, 'Poin Layanan Baru'], 'Tambah Pilar Hero');
  };

  const handleRemoveHeroPill = (idx: number) => {
    const current = (content.hero?.featurePills || []).filter((_, i) => i !== idx);
    updatePath('hero.featurePills', current, 'Hapus Pilar Hero');
  };

  const handleAddRetainerItem = () => {
    const current = (content.retainer as any)?.serviceItems || [];
    updatePath('retainer.serviceItems', [...current, 'Poin layanan pendampingan baru.'], 'Tambah Poin Retainer');
  };

  const handleRemoveRetainerItem = (idx: number) => {
    const current = ((content.retainer as any)?.serviceItems || []).filter((_: any, i: number) => i !== idx);
    updatePath('retainer.serviceItems', current, 'Hapus Poin Retainer');
  };

  const handleAddFaqItem = () => {
    const current = content.faq?.items || [];
    updatePath(
      'faq.items',
      [...current, { question: 'Pertanyaan baru?', answer: 'Tuliskan jawaban di sini.' }],
      'Tambah FAQ'
    );
  };

  const handleRemoveFaqItem = (idx: number) => {
    const current = (content.faq?.items || []).filter((_, i) => i !== idx);
    updatePath('faq.items', current, 'Hapus FAQ');
  };

  const defaultNavLinks = [
    { name: 'Beranda', href: '/' },
    { name: 'Profile Perusahaan', href: '/tentang' },
    { name: 'Layanan Profesional', href: '/layanan' },
    { name: 'Pusat Informasi', href: '/insight' },
    { name: 'Hubungi Kami', href: '/kontak' },
  ];
  const currentNavLinks = content.navbar?.links || defaultNavLinks;

  const handleAddNavLink = () => {
    updatePath('navbar.links', [...currentNavLinks, { name: 'Menu Baru', href: '/' }], 'Tambah Menu Navigasi');
  };

  const handleRemoveNavLink = (idx: number) => {
    updatePath(
      'navbar.links',
      currentNavLinks.filter((_, i) => i !== idx),
      'Hapus Menu Navigasi'
    );
  };

  // ── INSERT COMPONENT ────────────────────────────────────────────────────────
  const insertComponentBefore = (targetSectionId: string, type: string) => {
    const newId = `custom-div-${Date.now()}`;
    let newSection: any = {
      id: newId,
      page: activePage,
      type,
      title: 'Judul Bagian Baru',
      subtitle: 'Tuliskan penjelasan singkat di sini.',
      badge: 'INFORMASI',
      bg: '#ffffff',
      textColor: '#0f172a',
      paddingY: '64px',
      paddingX: '24px',
      marginY: '0px',
      maxWidth: '1152px',
      textAlign: 'center',
      fontSize: '36px',
      fontWeight: '700',
      fontFamily: 'serif',
      borderRadius: '0px',
      borderWidth: '0',
      borderColor: '#e2e8f0',
      boxShadow: 'none',
      buttonText: 'Hubungi Kami',
      buttonUrl: '/kontak',
    };

    if (type === 'banner') {
      newSection = {
        ...newSection,
        title: 'Penawaran Konsultasi Profesional',
        subtitle: 'Dapatkan pendampingan legalitas dan perizinan terpercaya dari tim SELECO.',
        badge: 'INFORMASI KHUSUS',
        bg: '#0a1420',
        textColor: '#ffffff',
        buttonText: 'Konsultasi Sekarang',
        buttonUrl: '/kontak',
      };
    } else if (type === 'text') {
      newSection = {
        ...newSection,
        title: 'Judul Informasi',
        subtitle: 'Subjudul atau ringkasan singkat.',
        badge: 'INFORMASI',
        content: 'Tuliskan paragraf informasi lengkap di kolom Pengaturan sebelah kanan.',
        textAlign: 'left',
      };
    } else if (type === 'cta') {
      newSection = {
        ...newSection,
        title: 'Siap Konsultasi dengan Tim SELECO?',
        subtitle: 'Hubungi konsultan kami via WhatsApp untuk respon cepat.',
        badge: 'KONSULTASI',
        buttonText: 'Chat via WhatsApp',
        buttonUrl: 'https://wa.me/6282211020022',
        bg: '#0f2034',
        textColor: '#ffffff',
      };
    } else if (type === 'columns') {
      newSection = {
        ...newSection,
        title: 'Keunggulan Layanan Kami',
        subtitle: 'Tiga pilar komitmen dalam mendampingi bisnis Anda.',
        badge: 'KEUNGGULAN',
        bg: '#f8fafc',
      };
    } else if (type === 'faq') {
      newSection = {
        ...newSection,
        title: 'Pertanyaan Tambahan',
        subtitle: 'Informasi penting seputar proses layanan.',
        badge: 'TANYA JAWAB',
      };
    } else if (type === 'image') {
      newSection = {
        ...newSection,
        title: 'Dokumentasi Perusahaan',
        subtitle: 'Tambahkan foto dan keterangannya di panel sebelah kanan.',
        badge: 'GALERI FOTO',
        image: 'https://images.unsplash.com/photo-1453945619913-79ec89a82c51?auto=format&fit=crop&w=1200&q=80',
      };
    } else if (type === 'html') {
      newSection = {
        ...newSection,
        title: 'Peta Lokasi Kantor',
        subtitle: 'Kunjungi kantor kami di Jakarta Pusat.',
        badge: 'PETA LOKASI',
        rawHtml:
          '<div class="w-full h-80 rounded-2xl overflow-hidden border border-slate-300"><iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.6234038743117!2d106.82226217499008!3d-6.181129993806307!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69f4305dfd58b7%3A0xe54d9c490a6ea259!2sJl.%20M.H.%20Thamrin%2C%20Jakarta!5e0!3m2!1sid!2sid!4v1710000000000!5m2!1sid!2sid" width="100%" height="100%" style="border:0;" allowfullscreen="" loading="lazy"></iframe></div>',
      };
    }

    const currentSections = getCurrentPageSections();
    let newOrder: string[] = [];
    if (targetSectionId === '__end__') {
      newOrder = [...currentSections, newId];
    } else {
      const targetIndex = currentSections.indexOf(targetSectionId);
      if (targetIndex !== -1) {
        newOrder = [...currentSections.slice(0, targetIndex), newId, ...currentSections.slice(targetIndex)];
      } else {
        newOrder = [newId, ...currentSections];
      }
    }

    const newContent: SiteContent = {
      ...content,
      customSections: [...(content.customSections || []), newSection],
      sectionOrder: {
        ...(content.sectionOrder || {}),
        [activePage]: newOrder,
      },
    };

    pushStateChange(`Tambah Bagian: ${newSection.title}`, newContent);
    setInsertModalTarget(null);
    setSelectedSectionId(newId);
    setPropertyTab('content');
    setShowPropertiesPanel(true);
    setSaveSuccessMessage(`Bagian "${newSection.title}" ditambahkan. Silakan ubah teks/fotonya di panel kanan.`);
    setTimeout(() => setSaveSuccessMessage(null), 3500);
  };

  // ── MOVE / DRAG / DELETE / DUPLICATE ────────────────────────────────────────
  const moveSectionUp = (sectionId: string) => {
    const currentSections = getCurrentPageSections();
    const index = currentSections.indexOf(sectionId);
    if (index <= 0) return;

    const newOrder = [...currentSections];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    pushStateChange(`Geser ke atas: ${sectionInfo[sectionId]?.name || 'Bagian'}`, {
      ...content,
      sectionOrder: { ...(content.sectionOrder || {}), [activePage]: newOrder },
    });
  };

  const moveSectionDown = (sectionId: string) => {
    const currentSections = getCurrentPageSections();
    const index = currentSections.indexOf(sectionId);
    if (index === -1 || index >= currentSections.length - 1) return;

    const newOrder = [...currentSections];
    [newOrder[index + 1], newOrder[index]] = [newOrder[index], newOrder[index + 1]];
    pushStateChange(`Geser ke bawah: ${sectionInfo[sectionId]?.name || 'Bagian'}`, {
      ...content,
      sectionOrder: { ...(content.sectionOrder || {}), [activePage]: newOrder },
    });
  };

  const handleDragStartSidebarItem = (e: React.DragEvent, index: number) => {
    setDraggedSectionIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropSidebarItem = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedSectionIndex === null || draggedSectionIndex === targetIndex) return;

    const currentSections = getCurrentPageSections();
    const newOrder = [...currentSections];
    const [movedItem] = newOrder.splice(draggedSectionIndex, 1);
    newOrder.splice(targetIndex, 0, movedItem);

    pushStateChange('Ubah Urutan Bagian', {
      ...content,
      sectionOrder: { ...(content.sectionOrder || {}), [activePage]: newOrder },
    });
    setDraggedSectionIndex(null);
  };

  const handleDeleteSection = (sectionId: string) => {
    const isCustom = sectionId.startsWith('custom-div-');
    const secName = sectionInfo[sectionId]?.name || 'Bagian ini';
    const promptMsg = isCustom
      ? `Hapus permanen "${secName}"? (Bisa dibatalkan dengan tombol Undo)`
      : `Sembunyikan "${secName}" dari website? (Bisa ditampilkan kembali kapan saja)`;

    if (!confirm(promptMsg)) return;

    if (isCustom) {
      const updatedCustom = (content.customSections || []).filter((s: any) => s.id !== sectionId);
      const currentSections = getCurrentPageSections().filter((id) => id !== sectionId);
      pushStateChange(`Hapus Bagian: ${secName}`, {
        ...content,
        customSections: updatedCustom,
        sectionOrder: { ...(content.sectionOrder || {}), [activePage]: currentSections },
      });
      if (selectedSectionId === sectionId) setSelectedSectionId('hero');
      return;
    }

    const currentHidden = content.hiddenSections || [];
    if (!currentHidden.includes(sectionId)) {
      pushStateChange(`Sembunyikan: ${secName}`, {
        ...content,
        hiddenSections: [...currentHidden, sectionId],
      });
    }
  };

  const handleRestoreDefaultSection = (sectionId: string) => {
    const secName = sectionInfo[sectionId]?.name || 'Bagian';
    const currentHidden = content.hiddenSections || [];
    pushStateChange(`Tampilkan Kembali: ${secName}`, {
      ...content,
      hiddenSections: currentHidden.filter((id: string) => id !== sectionId),
    });
  };

  const handleDuplicateSection = (sectionId: string) => {
    if (!sectionId.startsWith('custom-div-')) {
      alert('Bagian bawaan website tidak perlu diduplikat. Gunakan tab "Tambah" di kiri untuk membuat bagian baru.');
      return;
    }
    const custom = (content.customSections || []).find((c: any) => c.id === sectionId);
    if (!custom) return;

    const newId = `custom-div-${Date.now()}`;
    const duplicated = { ...custom, id: newId, title: `${custom.title} (Salinan)` };
    const currentSections = getCurrentPageSections();
    const index = currentSections.indexOf(sectionId);
    const newOrder = [...currentSections.slice(0, index + 1), newId, ...currentSections.slice(index + 1)];

    pushStateChange(`Duplikat: ${custom.title}`, {
      ...content,
      customSections: [...(content.customSections || []), duplicated],
      sectionOrder: { ...(content.sectionOrder || {}), [activePage]: newOrder },
    });
    setSelectedSectionId(newId);
  };

  const handleDragStartComponent = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ componentType: type }));
    e.dataTransfer.setData('text/plain', JSON.stringify({ componentType: type }));
    e.dataTransfer.effectAllowed = 'copy';
    (window as any).__draggedComponentType = type;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undoStack, redoStack, content]);

  const currentSections = getCurrentPageSections();
  const selectedCustom = selectedSectionId?.startsWith('custom-div-')
    ? (content.customSections || []).find((c: any) => c.id === selectedSectionId)
    : null;
  const selectedTitle =
    sectionInfo[selectedSectionId || '']?.name || selectedCustom?.title || 'Pilih Bagian';

  const pillarsList = content.services?.pillars || defaultSiteContent.services.pillars || [];
  const aboutValues = content.about?.values || defaultSiteContent.about.values;
  const insightArticles = content.insights?.articles || defaultSiteContent.insights.articles;
  const retainerItems: string[] = (content.retainer as any)?.serviceItems || [];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b0e17] text-slate-100 select-none overflow-hidden font-sans">
      {/* ── 1. TOP TOOLBAR ────────────────────────────────────────────────────── */}
      <header className="h-14 bg-[#111624] border-b border-[#232c42] px-3 sm:px-4 flex items-center justify-between gap-2 z-30 shrink-0">
        {/* Left: Dashboard + Sidebar Toggle + Page Selector */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/admin"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1a2236] hover:bg-[#25304a] text-xs text-slate-200 border border-[#2d3a58] transition-colors shrink-0"
            title="Kembali ke Dashboard Admin"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden lg:inline font-semibold">Dashboard</span>
          </Link>

          <button
            onClick={() => setShowLeftSidebar(!showLeftSidebar)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              showLeftSidebar
                ? 'bg-[#dfa82e]/15 border-[#dfa82e]/40 text-[#dfa82e]'
                : 'bg-[#1a2236] border-[#2d3a58] text-slate-300 hover:text-white'
            }`}
            title={showLeftSidebar ? 'Sembunyikan Panel Kiri' : 'Tampilkan Panel Kiri'}
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />

          <select
            value={activePage}
            onChange={(e) => handleSelectPage(e.target.value as PreviewPageOption)}
            className="bg-[#1a2236] border border-[#2d3a58] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#dfa82e] cursor-pointer font-semibold max-w-[165px] sm:max-w-none"
            title="Pilih halaman yang ingin diedit"
          >
            <option value="home">Halaman: Beranda</option>
            <option value="about">Halaman: Profil Perusahaan</option>
            <option value="services">Halaman: Layanan</option>
            <option value="insight">Halaman: Insight</option>
            <option value="contact">Halaman: Kontak</option>
          </select>
        </div>

        {/* Center: Undo / Redo + Device Preview + Save Status */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className={`p-1.5 px-2 rounded-lg border text-xs flex items-center gap-1 transition-all ${
              undoStack.length > 0
                ? 'bg-[#1a2236] border-[#2d3a58] text-white hover:bg-[#25304a] cursor-pointer'
                : 'bg-[#121827] border-[#1e2638] text-slate-600 cursor-not-allowed'
            }`}
            title="Batalkan Perubahan Terakhir (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Batal</span>
          </button>

          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className={`p-1.5 px-2 rounded-lg border text-xs flex items-center gap-1 transition-all ${
              redoStack.length > 0
                ? 'bg-[#1a2236] border-[#2d3a58] text-white hover:bg-[#25304a] cursor-pointer'
                : 'bg-[#121827] border-[#1e2638] text-slate-600 cursor-not-allowed'
            }`}
            title="Ulangi Perubahan (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Ulangi</span>
          </button>

          <div className="h-5 w-px bg-slate-700/60 hidden sm:block mx-0.5" />

          <div className="hidden sm:flex items-center bg-[#1a2236] rounded-lg p-0.5 border border-[#2d3a58]">
            <button
              onClick={() => setDeviceMode('desktop')}
              className={`p-1.5 px-2 rounded-md text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                deviceMode === 'desktop' ? 'bg-[#dfa82e] text-[#0a1420] font-bold' : 'text-slate-400 hover:text-white'
              }`}
              title="Tampilan Laptop / Desktop"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceMode('tablet')}
              className={`p-1.5 px-2 rounded-md text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                deviceMode === 'tablet' ? 'bg-[#dfa82e] text-[#0a1420] font-bold' : 'text-slate-400 hover:text-white'
              }`}
              title="Tampilan Tablet"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceMode('mobile')}
              className={`p-1.5 px-2 rounded-md text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                deviceMode === 'mobile' ? 'bg-[#dfa82e] text-[#0a1420] font-bold' : 'text-slate-400 hover:text-white'
              }`}
              title="Tampilan HP (Mobile)"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-1.5 text-xs pl-2">
            {isLoadingServer ? (
              <span className="text-slate-400 flex items-center gap-1.5">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Memuat...
              </span>
            ) : hasUnsavedChanges ? (
              <span className="text-amber-300 flex items-center gap-1.5 font-medium">
                <span className="size-2 rounded-full bg-amber-400" />
                Belum disimpan
              </span>
            ) : (
              <span className="text-emerald-400 flex items-center gap-1 font-medium">
                <Check className="w-3.5 h-3.5" />
                Tersimpan
              </span>
            )}
          </div>
        </div>

        {/* Right: History + Refresh + Preview + Panel Toggle + Simpan + Publikasikan */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              if (hasUnsavedChanges && !confirm('Ada perubahan yang belum disimpan. Muat ulang data dari server?')) return;
              fetchCurrentContent();
            }}
            className="p-1.5 px-2 rounded-lg bg-[#1a2236] hover:bg-[#25304a] border border-[#2d3a58] text-xs text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Muat ulang data terbaru dari server"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-300 ${isLoadingServer ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setShowHistoryModal(true)}
            className="p-1.5 px-2 rounded-lg bg-[#1a2236] hover:bg-[#25304a] border border-[#2d3a58] text-xs text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
            title="Riwayat Perubahan"
          >
            <History className="w-3.5 h-3.5 text-[#dfa82e]" />
            <span className="text-xs font-semibold hidden xl:inline">Riwayat</span>
          </button>

          <Link
            href={activePage === 'home' ? '/' : activePage === 'about' ? '/tentang' : activePage === 'services' ? '/layanan' : activePage === 'insight' ? '/insight' : '/kontak'}
            target="_blank"
            className="p-1.5 px-2.5 rounded-lg bg-[#1a2236] hover:bg-[#25304a] border border-[#2d3a58] text-xs text-slate-200 transition-colors flex items-center gap-1.5"
            title="Buka Website Asli di Tab Baru"
          >
            <Eye className="w-3.5 h-3.5 text-[#dfa82e]" />
            <span className="hidden lg:inline font-semibold">Lihat Web</span>
          </Link>

          <button
            onClick={() => setShowPropertiesPanel(!showPropertiesPanel)}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              showPropertiesPanel
                ? 'bg-[#dfa82e]/15 border-[#dfa82e]/40 text-[#dfa82e]'
                : 'bg-[#1a2236] border-[#2d3a58] text-slate-300 hover:text-white'
            }`}
            title={showPropertiesPanel ? 'Sembunyikan Panel Kanan' : 'Tampilkan Panel Kanan'}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-lg bg-[#1a2236] hover:bg-[#25304a] border border-[#dfa82e]/50 text-[#dfa82e] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Simpan Perubahan (Ctrl+S)"
          >
            {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Simpan</span>
          </button>

          <button
            onClick={handlePublish}
            disabled={isSaving}
            className="px-3.5 py-1.5 rounded-lg bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Simpan & Pastikan Website Tayang Online"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Publikasikan</span>
          </button>
        </div>
      </header>

      {/* Success Notification Banner */}
      {saveSuccessMessage && (
        <div className="bg-emerald-950/90 border-b border-emerald-500/40 text-emerald-300 text-xs py-2 px-4 flex items-center justify-center gap-2 shrink-0 z-30">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {/* ── 2. 3-PANEL WORKSPACE ──────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative min-w-0">
        {/* A. SIDEBAR ICON RAIL (4 TAB SEDERHANA) */}
        <aside className="w-16 bg-[#0e121e] border-r border-[#20273a] flex flex-col items-center py-3 gap-2 shrink-0 z-20">
          {[
            { id: 'sections' as const, label: 'Bagian', icon: <Layers className="w-4 h-4" />, title: 'Daftar Bagian Halaman' },
            { id: 'elements' as const, label: 'Tambah', icon: <Plus className="w-4 h-4" />, title: 'Tambah Bagian Baru' },
            { id: 'pages' as const, label: 'Halaman', icon: <FileText className="w-4 h-4" />, title: 'Pindah Halaman Website' },
            { id: 'global' as const, label: 'Identitas', icon: <Sparkles className="w-4 h-4" />, title: 'Logo, Kontak & Status Tayang' },
          ].map((tab) => {
            const isActive = showLeftSidebar && leftTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (showLeftSidebar && leftTab === tab.id) {
                    setShowLeftSidebar(false);
                  } else {
                    setLeftTab(tab.id);
                    setShowLeftSidebar(true);
                  }
                }}
                className={`w-13 py-2 px-1 rounded-xl flex flex-col items-center gap-1 text-[10px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#dfa82e]/15 text-[#dfa82e] border border-[#dfa82e]/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
                }`}
                title={tab.title}
              >
                {tab.icon}
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* B. LEFT PANEL */}
        {showLeftSidebar && (
          <aside className="w-64 lg:w-72 bg-[#131929] border-r border-[#232c42] flex flex-col shrink-0 z-10 overflow-hidden">
            {/* TAB 1: DAFTAR BAGIAN HALAMAN (PALING MUDAH UNTUK ORANG AWAM) */}
            {leftTab === 'sections' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3.5">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider">Bagian Halaman</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Klik bagian di bawah untuk mengedit.
                    </p>
                  </div>
                  <button
                    onClick={() => setInsertModalTarget('__end__')}
                    className="px-2 py-1 rounded-lg bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Tambah bagian baru"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah</span>
                  </button>
                </div>

                {/* Panduan singkat 1 kotak */}
                <div className="mb-3 p-2.5 rounded-xl bg-[#0e1320] border border-[#dfa82e]/25 text-[11px] text-slate-300 leading-relaxed">
                  <strong className="text-[#dfa82e]">Cara edit:</strong> Klik bagian di daftar ini (atau langsung klik di gambar web), lalu ubah teks &amp; foto di panel kanan.
                </div>

                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                  {/* Menu Navigasi Atas (Global) */}
                  <button
                    type="button"
                    onClick={() => handleSelectSection('navbar')}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      selectedSectionId === 'navbar'
                        ? 'bg-[#dfa82e]/15 border-[#dfa82e] text-white'
                        : 'bg-[#0f1524] border-[#25304a] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#dfa82e] shrink-0"><Menu className="w-4 h-4" /></span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Menu Navigasi Atas</div>
                        <div className="text-[10px] text-slate-400 truncate">Logo, link menu &amp; tombol</div>
                      </div>
                    </div>
                  </button>

                  {/* Bagian Isi Halaman (Home punya urutan dinamis; halaman lain menampilkan bagiannya) */}
                  {activePage === 'home' ? (
                    currentSections.map((secId, idx) => {
                      const isHidden = content.hiddenSections?.includes(secId);
                      const isCustom = secId.startsWith('custom-div-');
                      const customObj = isCustom ? (content.customSections || []).find((c: any) => c.id === secId) : null;
                      const info = sectionInfo[secId];
                      const secTitle = info?.name || customObj?.title || 'Bagian Tambahan';
                      const secDesc = info?.desc || customObj?.subtitle || 'Bagian kustom';
                      const isSelected = selectedSectionId === secId;

                      return (
                        <div
                          key={secId}
                          draggable={true}
                          onDragStart={(e) => handleDragStartSidebarItem(e, idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => handleDropSidebarItem(e, idx)}
                          className={`rounded-xl border transition-all ${
                            isSelected
                              ? 'bg-[#dfa82e]/15 border-[#dfa82e]'
                              : isHidden
                              ? 'bg-rose-950/20 border-rose-500/30 opacity-75'
                              : 'bg-[#161e31] border-[#25304a] hover:border-slate-500'
                          }`}
                        >
                          <div
                            onClick={() => handleSelectSection(secId)}
                            className="p-2 flex items-center justify-between gap-1 cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0 cursor-grab" />
                              <span className={`shrink-0 ${isSelected ? 'text-[#dfa82e]' : 'text-slate-400'}`}>
                                {info?.icon || <Box className="w-4 h-4" />}
                              </span>
                              <div className="min-w-0">
                                <div className={`text-xs font-bold truncate ${isSelected ? 'text-[#dfa82e]' : 'text-white'}`}>
                                  {secTitle}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {isHidden ? 'Disembunyikan' : secDesc}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => moveSectionUp(secId)}
                                disabled={idx === 0}
                                className="p-1 rounded hover:bg-slate-700/60 disabled:opacity-20 text-slate-300 cursor-pointer"
                                title="Naikkan"
                              >
                                <ChevronUp className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => moveSectionDown(secId)}
                                disabled={idx === currentSections.length - 1}
                                className="p-1 rounded hover:bg-slate-700/60 disabled:opacity-20 text-slate-300 cursor-pointer"
                                title="Turunkan"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                              {isHidden ? (
                                <button
                                  onClick={() => handleRestoreDefaultSection(secId)}
                                  className="p-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                                  title="Tampilkan kembali"
                                >
                                  <Eye className="w-3 h-3" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleDeleteSection(secId)}
                                  className="p-1 rounded hover:bg-rose-900/50 text-slate-400 hover:text-rose-300 cursor-pointer"
                                  title={isCustom ? 'Hapus bagian' : 'Sembunyikan bagian'}
                                >
                                  {isCustom ? <Trash2 className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    (activePage === 'about'
                      ? ['about', 'retainer']
                      : activePage === 'services'
                      ? ['services', 'retainer']
                      : activePage === 'insight'
                      ? ['insights']
                      : ['contact', 'faq']
                    ).map((secId) => {
                      const info = sectionInfo[secId];
                      const isSelected = selectedSectionId === secId;
                      return (
                        <button
                          key={secId}
                          type="button"
                          onClick={() => handleSelectSection(secId)}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#dfa82e]/15 border-[#dfa82e] text-white'
                              : 'bg-[#161e31] border-[#25304a] text-slate-200 hover:border-slate-500'
                          }`}
                        >
                          <span className="text-[#dfa82e] shrink-0">{info?.icon}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{info?.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{info?.desc}</div>
                          </div>
                        </button>
                      );
                    })
                  )}

                  {/* Footer (Global) */}
                  <button
                    type="button"
                    onClick={() => handleSelectSection('footer')}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      selectedSectionId === 'footer'
                        ? 'bg-[#dfa82e]/15 border-[#dfa82e] text-white'
                        : 'bg-[#0f1524] border-[#25304a] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#dfa82e] shrink-0"><LayoutTemplate className="w-4 h-4" /></span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Bagian Bawah (Footer)</div>
                        <div className="text-[10px] text-slate-400 truncate">Profil ringkas &amp; hak cipta</div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: TAMBAH BAGIAN BARU */}
            {leftTab === 'elements' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3.5">
                <div className="mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Tambah Bagian Baru</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Klik <strong>+ Tambah</strong> atau tarik ke tampilan web.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {componentTemplates.map((tpl) => (
                    <div
                      key={tpl.type}
                      draggable={true}
                      onDragStart={(e) => handleDragStartComponent(e, tpl.type)}
                      className="p-3 rounded-xl border border-[#25304a] bg-[#161e31] hover:border-[#dfa82e]/60 transition-all cursor-grab active:cursor-grabbing flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[#dfa82e] shrink-0">{tpl.icon}</span>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate">{tpl.title}</h4>
                            <span className="text-[10px] text-slate-400 font-semibold">{tpl.badge}</span>
                          </div>
                        </div>
                        <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{tpl.desc}</p>
                      <button
                        type="button"
                        onClick={() => insertComponentBefore('__end__', tpl.type)}
                        className="w-full py-1.5 rounded-lg bg-[#dfa82e]/15 hover:bg-[#dfa82e] text-[#dfa82e] hover:text-[#0a1420] border border-[#dfa82e]/30 text-xs font-bold transition-colors cursor-pointer"
                      >
                        + Tambahkan ke Halaman
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: HALAMAN */}
            {leftTab === 'pages' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3.5">
                <div className="mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Pilih Halaman</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Pindah halaman untuk melihat dan mengedit isinya.
                  </p>
                </div>

                <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
                  {([
                    { id: 'home', label: 'Beranda', path: '/' },
                    { id: 'about', label: 'Profil Perusahaan', path: '/tentang' },
                    { id: 'services', label: 'Layanan Profesional', path: '/layanan' },
                    { id: 'insight', label: 'Pusat Informasi / Insight', path: '/insight' },
                    { id: 'contact', label: 'Hubungi Kami', path: '/kontak' },
                  ] as { id: PreviewPageOption; label: string; path: string }[]).map((pg) => {
                    const isCurrent = activePage === pg.id;
                    return (
                      <button
                        key={pg.id}
                        onClick={() => handleSelectPage(pg.id)}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isCurrent
                            ? 'bg-[#dfa82e]/15 border-[#dfa82e]/50 text-white'
                            : 'bg-[#161e31] border-[#25304a] text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold">{pg.label}</div>
                          <div className="text-[11px] text-slate-400">{pg.path}</div>
                        </div>
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#dfa82e] text-[#0a1420]">
                            Aktif
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <div className="pt-3 mt-3 border-t border-[#232c42] space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-1 block">
                      Kelola Konten Lainnya
                    </span>
                    <Link
                      href="/admin/articles"
                      className="w-full p-2.5 rounded-xl bg-[#0f1524] border border-[#232c42] hover:border-[#dfa82e]/50 text-xs text-slate-200 hover:text-white flex items-center justify-between transition-colors"
                    >
                      <span>Tulis / Edit Artikel Insight</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#dfa82e]" />
                    </Link>
                    <Link
                      href="/admin"
                      className="w-full p-2.5 rounded-xl bg-[#0f1524] border border-[#232c42] hover:border-slate-500 text-xs text-slate-300 hover:text-white flex items-center justify-between transition-colors"
                    >
                      <span>Buka Dashboard Admin</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: IDENTITAS & PENGATURAN UMUM */}
            {leftTab === 'global' && (
              <div className="flex-1 flex flex-col overflow-hidden p-3.5">
                <div className="mb-3">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider">Identitas &amp; Status Web</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Logo, kontak kantor, dan status tayang website.
                  </p>
                </div>

                <div className="space-y-3 overflow-y-auto pr-1 text-xs">
                  {/* Status Website */}
                  <div className="p-3 rounded-xl bg-[#161e31] border border-[#25304a] space-y-2">
                    <span className="font-bold text-white block">Status Website Publik</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updatePath('siteMode.status', 'live', 'Ubah status ke Live')}
                        className={`py-2 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                          content.siteMode?.status !== 'maintenance'
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                            : 'bg-[#0e1320] border-[#252f47] text-slate-400'
                        }`}
                      >
                        Tayang (Live)
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePath('siteMode.status', 'maintenance', 'Ubah status ke Pemeliharaan')}
                        className={`py-2 rounded-lg font-bold text-xs border cursor-pointer transition-colors ${
                          content.siteMode?.status === 'maintenance'
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-[#0e1320] border-[#252f47] text-slate-400'
                        }`}
                      >
                        Pemeliharaan
                      </button>
                    </div>
                  </div>

                  <ImageUploadField
                    label="Logo Utama Website"
                    value={content.global?.logo || '/logo-seleco.png'}
                    onChange={(val) => updatePath('global.logo', val, 'Ganti Logo Website')}
                  />

                  <div className="p-3 rounded-xl bg-[#161e31] border border-[#25304a] space-y-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Nama Brand</label>
                      <input
                        type="text"
                        value={content.global?.brandName || ''}
                        onChange={(e) => updatePath('global.brandName', e.target.value)}
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Nama Badan Hukum (PT)</label>
                      <input
                        type="text"
                        value={(content.global as any)?.companyName || 'PT. SELECO SWAKARYA NUSANTARA'}
                        onChange={(e) => updatePath('global.companyName', e.target.value)}
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Nomor WhatsApp (awalan 62)</label>
                      <input
                        type="text"
                        value={content.global?.whatsappNumber || ''}
                        onChange={(e) => updatePath('global.whatsappNumber', e.target.value)}
                        placeholder="6282211020022"
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-emerald-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Nomor Telepon Tampil</label>
                      <input
                        type="text"
                        value={content.global?.phone || ''}
                        onChange={(e) => updatePath('global.phone', e.target.value)}
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Email Resmi</label>
                      <input
                        type="text"
                        value={content.global?.email || ''}
                        onChange={(e) => updatePath('global.email', e.target.value)}
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Alamat Kantor Utama</label>
                      <textarea
                        rows={2}
                        value={content.global?.address || ''}
                        onChange={(e) => updatePath('global.address', e.target.value)}
                        className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Palet Warna Referensi */}
                  <div className="p-3 rounded-xl bg-[#161e31] border border-[#25304a] space-y-2">
                    <h4 className="text-xs font-bold text-white">Palet Warna Resmi SELECO</h4>
                    <div className="grid grid-cols-2 gap-1.5 text-center text-[10px]">
                      <div className="p-2 rounded-lg bg-[#0a1420] text-white border border-white/15">
                        <span className="font-mono block">#0a1420</span>
                        <span className="opacity-70">Navy Utama</span>
                      </div>
                      <div className="p-2 rounded-lg bg-[#dfa82e] text-[#0a1420] font-bold">
                        <span className="font-mono block">#dfa82e</span>
                        <span className="opacity-80">Gold Aksen</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* C. CENTER LIVE CANVAS */}
        <main className="flex-1 min-w-0 bg-[#090d16] p-2 sm:p-4 overflow-auto flex flex-col items-center justify-start relative">
          <div
            style={{
              width: deviceMode === 'desktop' ? '100%' : deviceMode === 'tablet' ? '768px' : '390px',
              maxWidth: deviceMode === 'desktop' ? '1280px' : undefined,
              transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : undefined,
              transformOrigin: 'top center',
            }}
            className="bg-white rounded-xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] border border-slate-700/70 overflow-hidden transition-all duration-300 flex flex-col min-h-[860px] my-1"
          >
            {/* Status Strip */}
            <div className="bg-[#111624] border-b border-[#232c42] px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-slate-400 select-none">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-white truncate">Tampilan Website</span>
                {selectedSectionId && (
                  <span className="text-[11px] bg-[#dfa82e]/15 text-[#dfa82e] px-2 py-0.5 rounded border border-[#dfa82e]/30 font-semibold truncate max-w-[220px]">
                    Sedang memilih: {selectedTitle}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="hidden md:inline text-[11px] text-slate-400 mr-1">
                  Klik teks atau bagian untuk mengedit
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(60, z - 10))}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  title="Perkecil tampilan"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-300 w-9 text-center">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(120, z + 10))}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  title="Perbesar tampilan"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <iframe
              ref={iframeRef}
              src={`/admin/preview?page=${activePage}&mode=click_to_edit`}
              className="w-full flex-1 min-h-[820px] border-0 bg-white"
              title="Tampilan Website SELECO"
            />
          </div>

          <div className="w-full max-w-[1280px] py-4 flex justify-center">
            <button
              type="button"
              onClick={() => setInsertModalTarget('__end__')}
              className="px-5 py-2.5 rounded-xl border border-dashed border-slate-600 hover:border-[#dfa82e] bg-[#111624]/80 hover:bg-[#dfa82e]/10 text-slate-300 hover:text-[#dfa82e] text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Bagian Baru di Bawah</span>
            </button>
          </div>
        </main>

        {/* D. RIGHT INSPECTOR PANEL (LENGKAP UNTUK SEMUA BAGIAN) */}
        {showPropertiesPanel && (
          <aside className="w-80 lg:w-96 bg-[#131929] border-l border-[#232c42] flex flex-col shrink-0 z-20 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="p-3 bg-[#111624] border-b border-[#232c42] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#dfa82e]/15 text-[#dfa82e] flex items-center justify-center border border-[#dfa82e]/30 shrink-0">
                  <Sliders className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-white">Edit Bagian</h3>
                  <p className="text-[11px] text-[#dfa82e] truncate font-semibold">{selectedTitle}</p>
                </div>
              </div>
              <button
                onClick={() => setShowPropertiesPanel(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Tutup panel edit"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Tabs: Isi Konten | Warna & Huruf | Jarak & Posisi */}
            <div className="grid grid-cols-3 border-b border-[#232c42] bg-[#0e121e] text-xs">
              {[
                { id: 'content' as const, label: 'Isi Konten' },
                { id: 'design' as const, label: 'Warna & Huruf' },
                { id: 'layout' as const, label: 'Jarak & Posisi' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setPropertyTab(tab.id)}
                  className={`py-2.5 font-semibold transition-colors border-b-2 text-center cursor-pointer ${
                    propertyTab === tab.id
                      ? 'border-[#dfa82e] text-[#dfa82e] bg-[#131929]/60'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Panel Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
              {!selectedSectionId ? (
                <div className="text-center py-12 text-slate-400 space-y-2">
                  <Sliders className="w-7 h-7 text-slate-600 mx-auto" />
                  <p className="font-semibold text-slate-200">Belum Ada Bagian Dipilih</p>
                  <p className="text-[11px]">
                    Klik bagian di daftar sebelah kiri atau klik langsung pada tampilan website di tengah.
                  </p>
                </div>
              ) : (
                <>
                  {/* ── TAB 1: ISI KONTEN ─────────────────────────────────────── */}
                  {propertyTab === 'content' && (
                    <div className="space-y-3.5">
                      {/* 0. MENU NAVIGASI ATAS (NAVBAR) */}
                      {selectedSectionId === 'navbar' && (
                        <div className="space-y-3.5">
                          <ImageUploadField
                            label="Logo Website"
                            value={content.global?.logo || '/logo-seleco.png'}
                            onChange={(val) => updatePath('global.logo', val, 'Ganti Logo Navbar')}
                          />

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">Daftar Menu Navigasi</span>
                              <button
                                type="button"
                                onClick={handleAddNavLink}
                                className="px-2 py-0.5 rounded bg-[#dfa82e]/20 text-[#dfa82e] font-bold text-[11px] cursor-pointer"
                              >
                                + Tambah Menu
                              </button>
                            </div>
                            {currentNavLinks.map((link, idx) => (
                              <div key={idx} className="p-2 rounded-lg bg-[#131929] border border-[#252f47] space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-[#dfa82e]">Menu #{idx + 1}</span>
                                  {currentNavLinks.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveNavLink(idx)}
                                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                                <input
                                  type="text"
                                  value={link.name}
                                  onChange={(e) => updatePath(`navbar.links.${idx}.name`, e.target.value, 'Ubah Nama Menu')}
                                  placeholder="Nama Menu"
                                  className="w-full bg-[#0e1320] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                />
                                <input
                                  type="text"
                                  value={link.href}
                                  onChange={(e) => updatePath(`navbar.links.${idx}.href`, e.target.value, 'Ubah Link Menu')}
                                  placeholder="/tentang"
                                  className="w-full bg-[#0e1320] border border-[#252f47] rounded px-2.5 py-1 text-[11px] text-slate-300 font-mono"
                                />
                              </div>
                            ))}
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-white block">Tombol Kanan Atas</span>
                            <input
                              type="text"
                              value={content.global?.consultationText || 'Konsultasi Sekarang'}
                              onChange={(e) => updatePath('global.consultationText', e.target.value, 'Ubah Teks Tombol Navbar')}
                              placeholder="Teks Tombol"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={content.global?.consultationUrl || '/kontak'}
                              onChange={(e) => updatePath('global.consultationUrl', e.target.value, 'Ubah Link Tombol Navbar')}
                              placeholder="/kontak"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-slate-300 font-mono"
                            />
                          </div>
                        </div>
                      )}

                      {/* 1. HERO BANNER UTAMA */}
                      {selectedSectionId === 'hero' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil di Atas Judul</label>
                            <input
                              type="text"
                              value={content.hero?.topBadge || ''}
                              onChange={(e) => updateSectionProperty('topBadge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama (Teks Putih)</label>
                            <textarea
                              rows={2}
                              value={content.hero?.headlinePart1 || ''}
                              onChange={(e) => updateSectionProperty('headlinePart1', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Lanjutan Judul (Teks Emas)</label>
                            <input
                              type="text"
                              value={content.hero?.headlineItalic || ''}
                              onChange={(e) => updateSectionProperty('headlineItalic', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-amber-300"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Paragraf Penjelasan</label>
                            <textarea
                              rows={4}
                              value={content.hero?.subheadline || ''}
                              onChange={(e) => updateSectionProperty('subheadline', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-white block">Tombol Utama (Warna Emas)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Teks Tombol"
                                value={content.hero?.ctaButton1Text || ''}
                                onChange={(e) => updateSectionProperty('ctaButton1Text', e.target.value)}
                                className="bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                              />
                              <input
                                type="text"
                                placeholder="Tujuan (/layanan)"
                                value={content.hero?.ctaButton1Link || ''}
                                onChange={(e) => updateSectionProperty('ctaButton1Link', e.target.value)}
                                className="bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-slate-300 font-mono"
                              />
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-white block">Tombol Kedua (Outline Putih)</span>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Teks Tombol"
                                value={content.hero?.ctaButton2Text || ''}
                                onChange={(e) => updateSectionProperty('ctaButton2Text', e.target.value)}
                                className="bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                              />
                              <input
                                type="text"
                                placeholder="Tujuan (/kontak)"
                                value={content.hero?.ctaButton2Link || ''}
                                onChange={(e) => updateSectionProperty('ctaButton2Link', e.target.value)}
                                className="bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-slate-300 font-mono"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Video Latar Belakang (URL)</label>
                            <input
                              type="text"
                              value={content.hero?.bgVideo || ''}
                              onChange={(e) => updateSectionProperty('bgVideo', e.target.value)}
                              placeholder="/bg_hero.mp4"
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                            />
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">5 Poin Bawah Hero ({content.hero?.featurePills?.length || 0})</span>
                              <button
                                type="button"
                                onClick={handleAddHeroPill}
                                className="px-2 py-0.5 rounded bg-[#dfa82e]/20 text-[#dfa82e] font-bold text-[11px] cursor-pointer"
                              >
                                + Tambah
                              </button>
                            </div>
                            {(content.hero?.featurePills || []).map((pill, i) => (
                              <div key={i} className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={pill}
                                  onChange={(e) => updatePath(`hero.featurePills.${i}`, e.target.value, 'Ubah Poin Hero')}
                                  className="flex-1 bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveHeroPill(i)}
                                  className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. STATISTIK KEPERCAYAAN (4 KARTU LENGKAP) */}
                      {selectedSectionId === 'trust-stats' && (
                        <div className="space-y-3">
                          <div className="p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-[#dfa82e] block">Kartu Statistik #1</span>
                            <input
                              type="text"
                              value={content.global?.totalServices || ''}
                              onChange={(e) => updatePath('global.totalServices', e.target.value)}
                              placeholder="445+"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white font-bold"
                            />
                            <input
                              type="text"
                              value={content.global?.litigationLabel || 'Solusi Layanan Terintegrasi'}
                              onChange={(e) => updatePath('global.litigationLabel', e.target.value)}
                              placeholder="Keterangan kartu 1"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-[#dfa82e] block">Kartu Statistik #2</span>
                            <input
                              type="text"
                              value={content.global?.ossLicenseCount || ''}
                              onChange={(e) => updatePath('global.ossLicenseCount', e.target.value)}
                              placeholder="441+"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white font-bold"
                            />
                            <input
                              type="text"
                              value={content.global?.ossLicenseLabel || 'Klasifikasi Izin OSS RBA'}
                              onChange={(e) => updatePath('global.ossLicenseLabel', e.target.value)}
                              placeholder="Keterangan kartu 2"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-[#dfa82e] block">Kartu Statistik #3</span>
                            <input
                              type="text"
                              value={content.global?.trustStat3Number || '100%'}
                              onChange={(e) => updatePath('global.trustStat3Number', e.target.value)}
                              placeholder="100%"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white font-bold"
                            />
                            <input
                              type="text"
                              value={content.global?.trustStat3Label || 'Komitmen Kerahasiaan Klien.'}
                              onChange={(e) => updatePath('global.trustStat3Label', e.target.value)}
                              placeholder="Keterangan kartu 3"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div className="p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-[#dfa82e] block">Kartu Statistik #4</span>
                            <input
                              type="text"
                              value={content.global?.trustStat4Number || 'Nasional'}
                              onChange={(e) => updatePath('global.trustStat4Number', e.target.value)}
                              placeholder="Nasional"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white font-bold"
                            />
                            <input
                              type="text"
                              value={content.global?.trustStat4Label || 'Jangkauan Seluruh Indonesia'}
                              onChange={(e) => updatePath('global.trustStat4Label', e.target.value)}
                              placeholder="Keterangan kartu 4"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white"
                            />
                          </div>
                        </div>
                      )}

                      {/* 3. TENTANG KAMI (TERMASUK UPLOAD FOTO & 4 NILAI KERJA) */}
                      {selectedSectionId === 'about' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.about?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <input
                              type="text"
                              value={content.about?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Lanjutan Judul (Warna Emas)</label>
                            <input
                              type="text"
                              value={content.about?.titleAccent || ''}
                              onChange={(e) => updateSectionProperty('titleAccent', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-amber-300"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Paragraf 1</label>
                            <textarea
                              rows={4}
                              value={content.about?.paragraph1 || ''}
                              onChange={(e) => updateSectionProperty('paragraph1', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Paragraf 2</label>
                            <textarea
                              rows={3}
                              value={content.about?.paragraph2 || ''}
                              onChange={(e) => updateSectionProperty('paragraph2', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>

                          <ImageUploadField
                            label="Foto Utama Tentang Kami"
                            value={content.about?.image1 || ''}
                            onChange={(val) => updatePath('about.image1', val, 'Ganti Foto Tentang Kami')}
                          />

                          {/* 4 Nilai Kerja */}
                          <div className="space-y-2 pt-2 border-t border-[#232c42]">
                            <span className="font-bold text-white block">4 Kartu Nilai Kerja</span>
                            {aboutValues.map((val, idx) => {
                              const isOpen = openValueIdx === idx;
                              return (
                                <div key={idx} className="rounded-xl border border-[#252f47] bg-[#0e1320] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setOpenValueIdx(isOpen ? null : idx)}
                                    className="w-full px-3 py-2 flex items-center justify-between text-left font-semibold text-white hover:bg-slate-800/40 cursor-pointer"
                                  >
                                    <span className="truncate">0{idx + 1}. {val.title}</span>
                                    {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#dfa82e]" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                                  </button>
                                  {isOpen && (
                                    <div className="p-2.5 pt-1 border-t border-[#252f47] space-y-2">
                                      <input
                                        type="text"
                                        value={val.title}
                                        onChange={(e) => updatePath(`about.values.${idx}.title`, e.target.value, 'Ubah Judul Nilai')}
                                        placeholder="Judul Nilai"
                                        className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white font-semibold"
                                      />
                                      <textarea
                                        rows={2}
                                        value={val.description}
                                        onChange={(e) => updatePath(`about.values.${idx}.description`, e.target.value, 'Ubah Deskripsi Nilai')}
                                        placeholder="Deskripsi Nilai"
                                        className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* 4. 5 PILAR LAYANAN (TERMASUK 5 KARTU LAYANAN & BANNER CARI) */}
                      {selectedSectionId === 'services' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.services?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <input
                              type="text"
                              value={content.services?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Penjelasan Singkat</label>
                            <textarea
                              rows={3}
                              value={content.services?.subtitle || ''}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>

                          {/* 5 Kartu Pilar */}
                          <div className="space-y-2 pt-2 border-t border-[#232c42]">
                            <span className="font-bold text-white block">5 Kartu Bidang Layanan</span>
                            {pillarsList.map((p: any, idx: number) => {
                              const isOpen = openPillarIdx === idx;
                              return (
                                <div key={p.id || idx} className="rounded-xl border border-[#252f47] bg-[#0e1320] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setOpenPillarIdx(isOpen ? null : idx)}
                                    className="w-full px-3 py-2 flex items-center justify-between text-left font-semibold text-white hover:bg-slate-800/40 cursor-pointer"
                                  >
                                    <span className="truncate">{idx + 1}. {p.name}</span>
                                    {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#dfa82e]" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                                  </button>
                                  {isOpen && (
                                    <div className="p-2.5 pt-1 border-t border-[#252f47] space-y-2">
                                      <div>
                                        <span className="text-[10px] text-slate-400">Nama Layanan</span>
                                        <input
                                          type="text"
                                          value={p.name || ''}
                                          onChange={(e) => updatePath(`services.pillars.${idx}.name`, e.target.value)}
                                          className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white font-semibold"
                                        />
                                      </div>
                                      <div>
                                        <span className="text-[10px] text-slate-400">Label Jumlah (pojok kanan atas)</span>
                                        <input
                                          type="text"
                                          value={p.count || ''}
                                          onChange={(e) => updatePath(`services.pillars.${idx}.count`, e.target.value)}
                                          className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-amber-300"
                                        />
                                      </div>
                                      <div>
                                        <span className="text-[10px] text-slate-400">Deskripsi Layanan</span>
                                        <textarea
                                          rows={3}
                                          value={p.description || ''}
                                          onChange={(e) => updatePath(`services.pillars.${idx}.description`, e.target.value)}
                                          className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <input
                                          type="text"
                                          value={p.linkText || ''}
                                          onChange={(e) => updatePath(`services.pillars.${idx}.linkText`, e.target.value)}
                                          placeholder="Teks Link"
                                          className="bg-[#131929] border border-[#252f47] rounded px-2 py-1 text-xs text-white"
                                        />
                                        <input
                                          type="text"
                                          value={p.linkUrl || ''}
                                          onChange={(e) => updatePath(`services.pillars.${idx}.linkUrl`, e.target.value)}
                                          placeholder="/layanan?cat=..."
                                          className="bg-[#131929] border border-[#252f47] rounded px-2 py-1 text-[11px] text-slate-300 font-mono"
                                        />
                                      </div>
                                      <ImageUploadField
                                        label={`Foto Latar Kartu #${idx + 1}`}
                                        value={p.image || ''}
                                        onChange={(val) => updatePath(`services.pillars.${idx}.image`, val, 'Ganti Foto Kartu Layanan')}
                                        onClear={p.image ? () => updatePath(`services.pillars.${idx}.image`, '') : undefined}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Banner Pencarian di Bawah 5 Kartu */}
                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-white block">Kotak Pencarian &amp; Konsultasi Khusus</span>
                            <input
                              type="text"
                              placeholder="Judul Banner"
                              value={content.services?.ctaBannerTitle || ''}
                              onChange={(e) => updateSectionProperty('ctaBannerTitle', e.target.value)}
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                            />
                            <textarea
                              rows={3}
                              placeholder="Penjelasan Banner"
                              value={content.services?.ctaBannerSubtitle || ''}
                              onChange={(e) => updateSectionProperty('ctaBannerSubtitle', e.target.value)}
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                            />
                            <input
                              type="text"
                              placeholder="Teks Link WhatsApp"
                              value={content.services?.ctaBannerButtonText || ''}
                              onChange={(e) => updateSectionProperty('ctaBannerButtonText', e.target.value)}
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-amber-300"
                            />
                          </div>
                        </div>
                      )}

                      {/* 5. PROGRAM RETAINER (TERMASUK FOTO & CHECKLIST) */}
                      {selectedSectionId === 'retainer' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.retainer?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <textarea
                              rows={2}
                              value={content.retainer?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Penjelasan Singkat</label>
                            <textarea
                              rows={3}
                              value={content.retainer?.subtitle || ''}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <ImageUploadField
                            label="Foto Samping Retainer"
                            value={(content.retainer as any)?.image || 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&w=900&q=80'}
                            onChange={(val) => updatePath('retainer.image', val, 'Ganti Foto Retainer')}
                          />

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">Poin Layanan Retainer ({retainerItems.length})</span>
                              <button
                                type="button"
                                onClick={handleAddRetainerItem}
                                className="px-2 py-0.5 rounded bg-[#dfa82e]/20 text-[#dfa82e] font-bold text-[11px] cursor-pointer"
                              >
                                + Tambah Poin
                              </button>
                            </div>
                            {retainerItems.map((item, idx) => (
                              <div key={idx} className="flex items-start gap-1.5">
                                <textarea
                                  rows={2}
                                  value={item}
                                  onChange={(e) => updatePath(`retainer.serviceItems.${idx}`, e.target.value)}
                                  className="flex-1 bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRetainerItem(idx)}
                                  className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                            <span className="font-bold text-white block">Keterangan Bawah Foto &amp; Tombol</span>
                            <input
                              type="text"
                              value={(content.retainer as any)?.ctaTitle || ''}
                              onChange={(e) => updatePath('retainer.ctaTitle', e.target.value)}
                              placeholder="Judul bawah foto"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                            />
                            <textarea
                              rows={2}
                              value={(content.retainer as any)?.ctaSubtitle || ''}
                              onChange={(e) => updatePath('retainer.ctaSubtitle', e.target.value)}
                              placeholder="Penjelasan bawah foto"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                            />
                            <input
                              type="text"
                              value={(content.retainer as any)?.ctaButtonText || 'Ajukan Proposal Retainer'}
                              onChange={(e) => updatePath('retainer.ctaButtonText', e.target.value)}
                              placeholder="Teks Tombol"
                              className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-amber-300 font-semibold"
                            />
                          </div>
                        </div>
                      )}

                      {/* 6. PUBLIKASI & INSIGHT (LENGKAP DENGAN 3 KARTU BERANDA) */}
                      {selectedSectionId === 'insights' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.insights?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <input
                              type="text"
                              value={content.insights?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Penjelasan Singkat</label>
                            <textarea
                              rows={3}
                              value={content.insights?.subtitle || ''}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div className="space-y-2 pt-2 border-t border-[#232c42]">
                            <span className="font-bold text-white block">3 Kartu Artikel di Beranda</span>
                            {insightArticles.map((art: any, idx: number) => {
                              const isOpen = openArticleIdx === idx;
                              return (
                                <div key={art.id || idx} className="rounded-xl border border-[#252f47] bg-[#0e1320] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setOpenArticleIdx(isOpen ? null : idx)}
                                    className="w-full px-3 py-2 flex items-center justify-between text-left font-semibold text-white hover:bg-slate-800/40 cursor-pointer"
                                  >
                                    <span className="truncate">Kartu #{idx + 1}: {art.title}</span>
                                    {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#dfa82e]" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                                  </button>
                                  {isOpen && (
                                    <div className="p-2.5 pt-1 border-t border-[#252f47] space-y-2">
                                      <input
                                        type="text"
                                        value={art.tag || ''}
                                        onChange={(e) => updatePath(`insights.articles.${idx}.tag`, e.target.value)}
                                        placeholder="Kategori / Tag"
                                        className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-amber-300"
                                      />
                                      <input
                                        type="text"
                                        value={art.title || ''}
                                        onChange={(e) => updatePath(`insights.articles.${idx}.title`, e.target.value)}
                                        placeholder="Judul Kartu"
                                        className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white font-semibold"
                                      />
                                      <textarea
                                        rows={3}
                                        value={art.excerpt || ''}
                                        onChange={(e) => updatePath(`insights.articles.${idx}.excerpt`, e.target.value)}
                                        placeholder="Ringkasan"
                                        className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1 text-xs text-white"
                                      />
                                      <div className="grid grid-cols-2 gap-1.5">
                                        <input
                                          type="text"
                                          value={art.date || ''}
                                          onChange={(e) => updatePath(`insights.articles.${idx}.date`, e.target.value)}
                                          placeholder="10 Sep 2026"
                                          className="bg-[#131929] border border-[#252f47] rounded px-2 py-1 text-xs text-slate-300"
                                        />
                                        <input
                                          type="text"
                                          value={art.readTime || ''}
                                          onChange={(e) => updatePath(`insights.articles.${idx}.readTime`, e.target.value)}
                                          placeholder="5 menit baca"
                                          className="bg-[#131929] border border-[#252f47] rounded px-2 py-1 text-xs text-slate-300"
                                        />
                                      </div>
                                      <ImageUploadField
                                        label={`Foto Cover Kartu #${idx + 1}`}
                                        value={art.image || ''}
                                        onChange={(val) => updatePath(`insights.articles.${idx}.image`, val, 'Ganti Foto Artikel Beranda')}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          <Link
                            href="/admin/articles"
                            className="w-full py-2.5 px-3 rounded-xl bg-[#0e1320] border border-[#dfa82e]/40 hover:bg-[#dfa82e]/10 text-[#dfa82e] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                          >
                            <span>Kelola Isi Artikel Lengkap (/insight)</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      )}

                      {/* 7. FAQ (TANYA JAWAB) */}
                      {selectedSectionId === 'faq' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.faq?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <input
                              type="text"
                              value={content.faq?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Penjelasan Singkat</label>
                            <textarea
                              rows={2}
                              value={content.faq?.subtitle || ''}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div className="pt-2 border-t border-[#232c42] space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">
                                Daftar Tanya Jawab ({content.faq?.items?.length || 0})
                              </span>
                              <button
                                type="button"
                                onClick={handleAddFaqItem}
                                className="px-2.5 py-1 rounded bg-[#dfa82e]/20 hover:bg-[#dfa82e]/30 text-[#dfa82e] text-xs font-bold cursor-pointer"
                              >
                                + Tambah FAQ
                              </button>
                            </div>

                            {(content.faq?.items || []).map((faq, i) => (
                              <div key={i} className="p-2.5 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-[#dfa82e]">Pertanyaan #{i + 1}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFaqItem(i)}
                                    className="text-slate-400 hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  placeholder="Tulis pertanyaan..."
                                  value={faq.question}
                                  onChange={(e) => updatePath(`faq.items.${i}.question`, e.target.value)}
                                  className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white font-semibold"
                                />
                                <textarea
                                  rows={3}
                                  placeholder="Tulis jawaban..."
                                  value={faq.answer}
                                  onChange={(e) => updatePath(`faq.items.${i}.answer`, e.target.value)}
                                  className="w-full bg-[#131929] border border-[#252f47] rounded px-2.5 py-1.5 text-xs text-white leading-relaxed"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 8. KONTAK & KANTOR */}
                      {selectedSectionId === 'contact' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={content.contact?.badge || ''}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul Utama</label>
                            <input
                              type="text"
                              value={content.contact?.title || ''}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Penjelasan Singkat</label>
                            <textarea
                              rows={2}
                              value={content.contact?.subtitle || ''}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Nomor WhatsApp Tujuan (awalan 62)</label>
                            <input
                              type="text"
                              value={content.global?.whatsappNumber || ''}
                              onChange={(e) => updatePath('global.whatsappNumber', e.target.value)}
                              placeholder="6282211020022"
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-emerald-300 font-mono"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Nomor Telepon Tampil</label>
                            <input
                              type="text"
                              value={content.global?.phone || ''}
                              onChange={(e) => updatePath('global.phone', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Email Resmi</label>
                            <input
                              type="text"
                              value={content.global?.email || ''}
                              onChange={(e) => updatePath('global.email', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Alamat Kantor (Kartu Kontak)</label>
                            <textarea
                              rows={3}
                              value={content.contact?.offices?.[0]?.address || content.global?.address || ''}
                              onChange={(e) => updatePath('contact.offices.0.address', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>
                        </div>
                      )}

                      {/* 9. BAGIAN BAWAH (FOOTER) */}
                      {selectedSectionId === 'footer' && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Deskripsi Perusahaan di Footer</label>
                            <textarea
                              rows={4}
                              value={content.footer?.description || ''}
                              onChange={(e) => updatePath('footer.description', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white leading-relaxed"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Nama Badan Hukum (PT)</label>
                            <input
                              type="text"
                              value={(content.global as any)?.companyName || 'PT. SELECO SWAKARYA NUSANTARA'}
                              onChange={(e) => updatePath('global.companyName', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Alamat Kantor di Footer</label>
                            <textarea
                              rows={2}
                              value={content.global?.address || ''}
                              onChange={(e) => updatePath('global.address', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Teks Hak Cipta (Copyright)</label>
                            <input
                              type="text"
                              value={content.footer?.copyright || ''}
                              onChange={(e) => updatePath('footer.copyright', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                        </div>
                      )}

                      {/* 10. BAGIAN KUSTOM (CUSTOM DIV) */}
                      {selectedSectionId?.startsWith('custom-div-') && (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Label Kecil (Badge)</label>
                            <input
                              type="text"
                              value={getSelectedSectionProperty('badge', '')}
                              onChange={(e) => updateSectionProperty('badge', e.target.value)}
                              placeholder="INFORMASI"
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Judul</label>
                            <textarea
                              rows={2}
                              value={getSelectedSectionProperty('title', '')}
                              onChange={(e) => updateSectionProperty('title', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Subjudul</label>
                            <textarea
                              rows={2}
                              value={getSelectedSectionProperty('subtitle', '')}
                              onChange={(e) => updateSectionProperty('subtitle', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-200 mb-1">Isi Paragraf</label>
                            <textarea
                              rows={3}
                              value={getSelectedSectionProperty('content', '')}
                              onChange={(e) => updateSectionProperty('content', e.target.value)}
                              className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                            />
                          </div>

                          <ImageUploadField
                            label="Gambar Bagian Ini"
                            value={getSelectedSectionProperty('image', '')}
                            onChange={(val) => updateSectionProperty('image', val)}
                            onClear={() => updateSectionProperty('image', '')}
                          />

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[11px] text-slate-400 block mb-1">Teks Tombol</span>
                              <input
                                type="text"
                                value={getSelectedSectionProperty('buttonText', '')}
                                onChange={(e) => updateSectionProperty('buttonText', e.target.value)}
                                className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-400 block mb-1">Link Tujuan</span>
                              <input
                                type="text"
                                value={getSelectedSectionProperty('buttonUrl', '')}
                                onChange={(e) => updateSectionProperty('buttonUrl', e.target.value)}
                                className="w-full bg-[#0e1320] border border-[#252f47] rounded-lg px-2.5 py-1.5 text-xs text-white"
                              />
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[#0e1320] border border-orange-500/30 space-y-2">
                            <span className="font-bold text-orange-300 flex items-center gap-1.5 text-xs">
                              <Code className="w-3.5 h-3.5" /> Peta Google / Video YouTube / HTML
                            </span>
                            <textarea
                              rows={3}
                              value={getSelectedSectionProperty('rawHtml', '')}
                              onChange={(e) => updateSectionProperty('rawHtml', e.target.value)}
                              placeholder="Tempel kode embed dari Google Maps atau YouTube di sini..."
                              className="w-full bg-[#131929] border border-[#252f47] rounded p-2 text-[11px] font-mono text-orange-200"
                            />
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateSectionProperty(
                                    'rawHtml',
                                    '<div class="w-full h-80 rounded-2xl overflow-hidden border border-slate-300"><iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.6234038743117!2d106.82226217499008!3d-6.181129993806307!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e69f4305dfd58b7%3A0xe54d9c490a6ea259!2sJl.%20M.H.%20Thamrin%2C%20Jakarta!5e0!3m2!1sid!2sid!4v1710000000000!5m2!1sid!2sid" width="100%" height="100%" style="border:0;" allowfullscreen="" loading="lazy"></iframe></div>'
                                  )
                                }
                                className="text-[11px] px-2 py-1 bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 rounded font-bold cursor-pointer"
                              >
                                + Contoh Peta
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── TAB 2: WARNA & HURUF ──────────────────────────────────── */}
                  {propertyTab === 'design' && (
                    <div className="space-y-4">
                      <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Warna Latar Belakang</span>
                          <button
                            type="button"
                            onClick={handleResetSectionDesign}
                            className="text-[11px] text-[#dfa82e] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset Bawaan
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={getSelectedSectionProperty('bg', '#ffffff')}
                            onChange={(e) => updateSectionProperty('bg', e.target.value)}
                            className="w-9 h-9 rounded-lg border border-[#252f47] bg-[#0e1320] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={getSelectedSectionProperty('bg', '#ffffff')}
                            onChange={(e) => updateSectionProperty('bg', e.target.value)}
                            className="flex-1 bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white font-mono"
                          />
                        </div>
                        <div className="grid grid-cols-6 gap-1.5">
                          {[
                            { hex: '#0a1420', label: 'Navy' },
                            { hex: '#0f2034', label: 'Navy Malam' },
                            { hex: '#dfa82e', label: 'Emas' },
                            { hex: '#ffffff', label: 'Putih' },
                            { hex: '#f8fafc', label: 'Abu Muda' },
                            { hex: '#000000', label: 'Hitam' },
                          ].map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => updateSectionProperty('bg', c.hex)}
                              style={{ backgroundColor: c.hex }}
                              className="h-7 rounded-lg border border-white/20 hover:scale-110 transition-transform cursor-pointer"
                              title={c.label}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-3">
                        <span className="font-bold text-white block">Warna Teks</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => updateSectionProperty('textColor', '#ffffff')}
                            className="flex-1 py-1.5 rounded bg-[#0a1420] border border-white/25 text-white font-bold text-xs cursor-pointer"
                          >
                            Putih
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSectionProperty('textColor', '#0a1420')}
                            className="flex-1 py-1.5 rounded bg-white text-[#0a1420] font-bold text-xs cursor-pointer"
                          >
                            Gelap
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSectionProperty('textColor', '#dfa82e')}
                            className="flex-1 py-1.5 rounded bg-[#dfa82e] text-[#0a1420] font-bold text-xs cursor-pointer"
                          >
                            Emas
                          </button>
                        </div>
                      </div>

                      <ImageUploadField
                        label="Gambar Latar Belakang (Opsional)"
                        value={getSelectedSectionProperty('bgImage', '')}
                        onChange={(val) => updateSectionProperty('bgImage', val)}
                        onClear={() => updateSectionProperty('bgImage', '')}
                      />

                      <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-3">
                        <div>
                          <label className="block font-bold text-slate-200 mb-1.5">Perataan Teks</label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[
                              { val: 'left', icon: <AlignLeft className="w-4 h-4" />, label: 'Kiri' },
                              { val: 'center', icon: <AlignCenter className="w-4 h-4" />, label: 'Tengah' },
                              { val: 'right', icon: <AlignRight className="w-4 h-4" />, label: 'Kanan' },
                              { val: 'justify', icon: <AlignJustify className="w-4 h-4" />, label: 'Rata' },
                            ].map((a) => (
                              <button
                                key={a.val}
                                type="button"
                                onClick={() => updateSectionProperty('textAlign', a.val)}
                                className={`py-1.5 rounded flex items-center justify-center cursor-pointer ${
                                  getSelectedSectionProperty('textAlign', '') === a.val
                                    ? 'bg-[#dfa82e] text-[#0a1420]'
                                    : 'bg-[#131929] text-slate-400 hover:text-white'
                                }`}
                                title={a.label}
                              >
                                {a.icon}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-200 mb-1">Gaya Huruf</label>
                          <select
                            value={getSelectedSectionProperty('fontFamily', 'sans')}
                            onChange={(e) => updateSectionProperty('fontFamily', e.target.value)}
                            className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                          >
                            <option value="sans">Modern Bersih (Inter)</option>
                            <option value="serif">Klasik Elegan (Playfair Display)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── TAB 3: JARAK & POSISI ─────────────────────────────────── */}
                  {propertyTab === 'layout' && (
                    <div className="space-y-4">
                      <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">Ruang &amp; Jarak</span>
                          <button
                            type="button"
                            onClick={handleResetSectionDesign}
                            className="text-[11px] text-[#dfa82e] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset Bawaan
                          </button>
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1 font-semibold">Ruang Atas &amp; Bawah</label>
                          <select
                            value={getSelectedSectionProperty('paddingY', '')}
                            onChange={(e) => updateSectionProperty('paddingY', e.target.value)}
                            className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                          >
                            <option value="">Otomatis (Bawaan)</option>
                            <option value="24px">Rapat</option>
                            <option value="48px">Sedang</option>
                            <option value="64px">Normal</option>
                            <option value="96px">Luas</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1 font-semibold">Jarak Antar Bagian</label>
                          <select
                            value={getSelectedSectionProperty('marginY', '')}
                            onChange={(e) => updateSectionProperty('marginY', e.target.value)}
                            className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                          >
                            <option value="">Menempel (0px)</option>
                            <option value="16px">Jarak Kecil</option>
                            <option value="32px">Jarak Sedang</option>
                            <option value="48px">Jarak Lebar</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1 font-semibold">Kelengkungan Sudut</label>
                          <select
                            value={getSelectedSectionProperty('borderRadius', '0px')}
                            onChange={(e) => updateSectionProperty('borderRadius', e.target.value)}
                            className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                          >
                            <option value="0px">Kotak / Tajam</option>
                            <option value="12px">Agak Melengkung</option>
                            <option value="24px">Melengkung</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1 font-semibold">Bayangan Kotak</label>
                          <select
                            value={getSelectedSectionProperty('boxShadow', 'none')}
                            onChange={(e) => updateSectionProperty('boxShadow', e.target.value)}
                            className="w-full bg-[#131929] border border-[#252f47] rounded-lg px-3 py-1.5 text-xs text-white"
                          >
                            <option value="none">Tanpa Bayangan</option>
                            <option value="0 4px 12px rgba(0,0,0,0.12)">Halus</option>
                            <option value="0 16px 32px rgba(0,0,0,0.22)">Tebal</option>
                          </select>
                        </div>
                      </div>

                      {/* Posisi & Visibilitas */}
                      {selectedSectionId !== 'navbar' && selectedSectionId !== 'footer' && (
                        <div className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] space-y-2">
                          <span className="font-bold text-white block">Urutan &amp; Tindakan</span>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => moveSectionUp(selectedSectionId)}
                              className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ChevronUp className="w-4 h-4" />
                              <span>Naikkan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSectionDown(selectedSectionId)}
                              className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ChevronDown className="w-4 h-4" />
                              <span>Turunkan</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {selectedSectionId.startsWith('custom-div-') && (
                              <button
                                type="button"
                                onClick={() => handleDuplicateSection(selectedSectionId)}
                                className="py-2 rounded-lg bg-[#dfa82e]/15 hover:bg-[#dfa82e]/25 text-[#dfa82e] border border-[#dfa82e]/30 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Duplikat</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteSection(selectedSectionId)}
                              className={`py-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                                selectedSectionId.startsWith('custom-div-') ? '' : 'col-span-2'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{selectedSectionId.startsWith('custom-div-') ? 'Hapus Bagian' : 'Sembunyikan Bagian'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Panel Kanan */}
            <div className="p-3 bg-[#111624] border-t border-[#232c42] flex items-center justify-between text-xs">
              <span className="text-slate-400">Perubahan tampil langsung</span>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-lg bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan</span>
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* ── 3. MODAL TAMBAH BAGIAN ────────────────────────────────────────────── */}
      {insertModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#131929] border border-[#dfa82e]/30 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-[#232c42] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#dfa82e]" />
                  Pilih Bagian yang Ingin Ditambahkan
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {insertModalTarget === '__end__' ? (
                    <>Akan diletakkan di <strong className="text-white">Paling Bawah Halaman</strong>.</>
                  ) : (
                    <>Akan disisipkan di atas <strong className="text-white">{sectionInfo[insertModalTarget]?.name || 'Bagian Tujuan'}</strong>.</>
                  )}
                </p>
              </div>
              <button
                onClick={() => setInsertModalTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              {componentTemplates.map((tpl) => (
                <button
                  key={tpl.type}
                  onClick={() => insertComponentBefore(insertModalTarget, tpl.type)}
                  className="p-3.5 rounded-xl border border-[#25304a] bg-[#161e31] hover:border-[#dfa82e]/70 hover:bg-[#1b253d] text-left transition-all flex flex-col gap-1.5 group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[#dfa82e]">{tpl.icon}</span>
                    <div>
                      <h4 className="text-xs font-bold text-white group-hover:text-[#dfa82e]">{tpl.title}</h4>
                      <span className="text-[10px] text-slate-400 font-semibold">{tpl.badge}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{tpl.desc}</p>
                </button>
              ))}
            </div>

            <div className="p-4 border-t border-[#232c42] flex items-center justify-end">
              <button
                onClick={() => setInsertModalTarget(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs text-white rounded-lg transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. MODAL RIWAYAT PERUBAHAN ────────────────────────────────────────── */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#131929] border border-amber-500/30 rounded-2xl w-full max-w-xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-[#232c42] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <History className="w-5 h-5 text-amber-400" />
                  Riwayat Perubahan
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Pilih versi sebelumnya jika ingin mengembalikan tampilan.
                </p>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-2 flex-1">
              {historySnapshots.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-8">Belum ada riwayat perubahan.</p>
              ) : (
                historySnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="p-3 rounded-xl bg-[#0e1320] border border-[#252f47] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{snap.action}</div>
                      <div className="text-[11px] text-slate-400">{snap.time}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreSnapshot(snap)}
                      className="px-3 py-1.5 rounded-lg bg-[#dfa82e]/15 hover:bg-[#dfa82e] text-[#dfa82e] hover:text-[#0a1420] border border-[#dfa82e]/30 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Pulihkan
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
