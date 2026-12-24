'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  defaultHeroSettings,
  defaultSiteContent,
  HeroSettings as HeroSettingsType,
  SiteContent,
} from '@/data/defaultSiteContent';
import EditorToolbar from './EditorToolbar';
import InspectorPanel from './InspectorPanel';
import MainCanvas from './MainCanvas';
import MediaPickerModal from './MediaPickerModal';
import SiteContentExcelModal from '@/components/admin/SiteContentExcelModal';
import {
  DeviceMode,
  MediaLibraryItem,
  PreviewPageId,
  SaveStatus,
  SelectedElementInfo,
} from './types';

function setNestedValue(obj: any, path: string, value: any): any {
  const copy = JSON.parse(JSON.stringify(obj || {}));
  const parts = path.split('.');
  let cur = copy;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') {
      cur[parts[i]] = {};
    }
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
  return copy;
}

export default function VisualCmsEditor() {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const contentRef = useRef<SiteContent>(defaultSiteContent);

  const [activePage, setActivePage] = useState<PreviewPageId>('home');
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);

  const [selectedElement, setSelectedElement] = useState<SelectedElementInfo | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [undoStack, setUndoStack] = useState<SiteContent[]>([]);
  const [redoStack, setRedoStack] = useState<SiteContent[]>([]);

  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Media Picker Modal State
  const [mediaModal, setMediaModal] = useState<{
    open: boolean;
    filter: 'all' | 'image' | 'video';
    title: string;
    onPicked?: (url: string) => void;
  }>({
    open: false,
    filter: 'all',
    title: 'Perpustakaan Media',
  });
  const [excelModalOpen, setExcelModalOpen] = useState<boolean>(false);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  // Warn admin before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveStatus === 'unsaved' || saveStatus === 'saving') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  const broadcastToIframe = useCallback((nextContent: SiteContent) => {
    try {
      sessionStorage.setItem('seleco_live_preview_content', JSON.stringify(nextContent));
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          { type: 'UPDATE_SITE_CONTENT', content: nextContent },
          '*'
        );
      }
    } catch (err) {
      console.warn('Could not sync preview iframe:', err);
    }
  }, []);

  // Auth & initial load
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
            broadcastToIframe(data.content);
            setSaveStatus('saved');
          }
        }
      } catch (err) {
        console.error('Error loading server content:', err);
        setSaveStatus('error');
      }
    })();

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [broadcastToIframe]);

  // Listen for iframe click selection & readiness messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PREVIEW_IFRAME_READY') {
        setIsIframeLoading(false);
        broadcastToIframe(contentRef.current);
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'SET_VISUAL_PREVIEW_MODE', preview: isPreviewMode },
          '*'
        );
      }

      if (event.data?.type === 'CMS_ELEMENT_SELECTED' && event.data.element) {
        setSelectedElement(event.data.element as SelectedElementInfo);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [broadcastToIframe, isPreviewMode]);

  const persistToServer = useCallback(
    async (payload: SiteContent, publishLive: boolean) => {
      setIsSaving(true);
      setSaveStatus('saving');

      const finalPayload: SiteContent = publishLive
        ? {
            ...payload,
            siteMode: {
              badgeText: payload.siteMode?.badgeText ?? defaultSiteContent.siteMode?.badgeText ?? '',
              title: payload.siteMode?.title ?? defaultSiteContent.siteMode?.title ?? '',
              subtitle: payload.siteMode?.subtitle ?? defaultSiteContent.siteMode?.subtitle ?? '',
              estimatedDate:
                payload.siteMode?.estimatedDate ?? defaultSiteContent.siteMode?.estimatedDate ?? '',
              whatsappText:
                payload.siteMode?.whatsappText ?? defaultSiteContent.siteMode?.whatsappText ?? '',
              status: 'live',
            },
          }
        : payload;

      try {
        const res = await fetch('/api/admin/content', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: finalPayload }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          contentRef.current = finalPayload;
          setContent(finalPayload);
          localStorage.setItem('seleco_site_content', JSON.stringify(finalPayload));
          window.dispatchEvent(new CustomEvent('seleco_content_updated', { detail: finalPayload }));
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
      } catch {
        setSaveStatus('error');
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  // Centralized state mutation with Undo history & debounced Autosave
  const applyContentUpdate = useCallback(
    (buildNext: (prev: SiteContent) => SiteContent) => {
      const currentSnapshot = JSON.parse(JSON.stringify(contentRef.current));
      const nextContent = buildNext(currentSnapshot);

      setUndoStack((prev) => [...prev.slice(-29), currentSnapshot]);
      setRedoStack([]);
      contentRef.current = nextContent;
      setContent(nextContent);
      broadcastToIframe(nextContent);
      setSaveStatus('unsaved');

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = setTimeout(() => {
        persistToServer(contentRef.current, false);
      }, 1800);
    },
    [broadcastToIframe, persistToServer]
  );

  const handleUpdateHeroField = useCallback(
    (field: string, value: any) => {
      applyContentUpdate((prev) => ({
        ...prev,
        hero: {
          ...(prev.hero || defaultSiteContent.hero),
          [field]: value,
        },
      }));
    },
    [applyContentUpdate]
  );

  const handleUpdateHeroSetting = useCallback(
    <K extends keyof HeroSettingsType>(key: K, value: HeroSettingsType[K]) => {
      applyContentUpdate((prev) => ({
        ...prev,
        hero: {
          ...(prev.hero || defaultSiteContent.hero),
          settings: {
            ...defaultHeroSettings,
            ...(prev.hero?.settings || {}),
            [key]: value,
          },
        },
      }));
    },
    [applyContentUpdate]
  );

  const handleUpdateFieldByPath = useCallback(
    (fieldPath: string, value: any) => {
      applyContentUpdate((prev) => setNestedValue(prev, fieldPath, value));
    },
    [applyContentUpdate]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    const currentSnapshot = JSON.parse(JSON.stringify(contentRef.current));

    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, currentSnapshot]);
    contentRef.current = previous;
    setContent(previous);
    broadcastToIframe(previous);
    setSaveStatus('unsaved');

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      persistToServer(contentRef.current, false);
    }, 1500);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    const currentSnapshot = JSON.parse(JSON.stringify(contentRef.current));

    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, currentSnapshot]);
    contentRef.current = next;
    setContent(next);
    broadcastToIframe(next);
    setSaveStatus('unsaved');

    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      persistToServer(contentRef.current, false);
    }, 1500);
  };

  const handleChangePage = (page: PreviewPageId) => {
    setActivePage(page);
    setSelectedElement(null);
    iframeRef.current?.contentWindow?.postMessage({ type: 'SET_PREVIEW_PAGE', page }, '*');
  };

  const handleTogglePreview = () => {
    const next = !isPreviewMode;
    setIsPreviewMode(next);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'SET_VISUAL_PREVIEW_MODE', preview: next },
      '*'
    );
  };

  const handleFocusSectionInCanvas = (sectionId: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'SET_SELECTED_SECTION', sectionId },
      '*'
    );
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'SCROLL_TO_SECTION', sectionId },
      '*'
    );
  };

  const handleOpenMediaPicker = (
    filter: 'all' | 'image' | 'video',
    title: string,
    onPicked?: (url: string) => void
  ) => {
    setMediaModal({
      open: true,
      filter,
      title,
      onPicked,
    });
  };

  const handleSelectMediaFromModal = (item: MediaLibraryItem) => {
    if (mediaModal.onPicked) {
      mediaModal.onPicked(item.url);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="h-screen w-screen bg-slate-50 flex items-center justify-center text-slate-600 text-sm">
        Memeriksa sesi admin...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-100 text-slate-900">
      {/* A. Top Toolbar */}
      <EditorToolbar
        siteName={content.global?.brandName || 'SELECO'}
        activePage={activePage}
        onChangePage={handleChangePage}
        saveStatus={saveStatus}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isPreviewMode={isPreviewMode}
        onTogglePreview={handleTogglePreview}
        deviceMode={deviceMode}
        onChangeDevice={setDeviceMode}
        onOpenMediaLibrary={() => handleOpenMediaPicker('all', 'Perpustakaan Media')}
        onOpenExcelModal={() => setExcelModalOpen(true)}
        onSaveDraft={() => {
          if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
          persistToServer(contentRef.current, false);
        }}
        onPublish={() => {
          if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
          persistToServer(contentRef.current, true);
        }}
        isSaving={isSaving}
      />

      {/* B. Left Context-Aware Inspector + C. Main Canvas */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {!isPreviewMode && (
          <InspectorPanel
            activePage={activePage}
            content={content}
            selectedElement={selectedElement}
            onSelectElement={(el) => {
              setSelectedElement(el);
              if (!el) {
                iframeRef.current?.contentWindow?.postMessage(
                  { type: 'SET_SELECTED_SECTION', sectionId: null },
                  '*'
                );
              }
            }}
            onFocusSectionInCanvas={handleFocusSectionInCanvas}
            onUpdateHeroField={handleUpdateHeroField}
            onUpdateHeroSetting={handleUpdateHeroSetting}
            onUpdateFieldByPath={handleUpdateFieldByPath}
            onOpenMediaPicker={handleOpenMediaPicker}
          />
        )}

        <MainCanvas
          iframeRef={iframeRef}
          activePage={activePage}
          deviceMode={deviceMode}
          isLoading={isIframeLoading}
          onIframeLoad={() => {
            setIsIframeLoading(false);
            broadcastToIframe(contentRef.current);
          }}
        />
      </div>

      {/* Media Library Modal */}
      <MediaPickerModal
        open={mediaModal.open}
        initialFilter={mediaModal.filter}
        title={mediaModal.title}
        onClose={() => setMediaModal((prev) => ({ ...prev, open: false }))}
        onSelect={handleSelectMediaFromModal}
      />

      {/* Export / Import Excel Konten Modal */}
      <SiteContentExcelModal
        open={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        onApplied={(updatedContent) => {
          setContent(updatedContent);
          contentRef.current = updatedContent;
          broadcastToIframe(updatedContent);
          setSaveStatus('saved');
        }}
      />
    </div>
  );
}
