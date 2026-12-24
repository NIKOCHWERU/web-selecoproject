export type PreviewPageId = 'home' | 'about' | 'services' | 'insight' | 'contact';

export type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';

export type ElementCategoryType =
  | 'hero'
  | 'navbar'
  | 'footer'
  | 'heading'
  | 'button'
  | 'image'
  | 'video'
  | 'section';

export interface SelectedElementInfo {
  sectionId: string;
  elementType: ElementCategoryType;
  label: string;
  fieldPath?: string;
  linkPath?: string;
  src?: string;
}

export interface MediaLibraryItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video';
  format: string;
  size: number;
  uploadedAt: string;
  source: 'uploads' | 'system';
}

export const PAGE_LABELS: Record<PreviewPageId, { label: string; route: string }> = {
  home: { label: 'Beranda', route: '/' },
  about: { label: 'Tentang Kami', route: '/tentang' },
  services: { label: 'Layanan', route: '/layanan' },
  insight: { label: 'Pusat Informasi', route: '/insight' },
  contact: { label: 'Kontak', route: '/kontak' },
};
