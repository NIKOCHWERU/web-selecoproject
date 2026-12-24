'use client';

import React from 'react';
import {
  ArrowLeft,
  Box,
  Compass,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  MousePointerClick,
  Navigation,
  PanelBottom,
  Type,
} from 'lucide-react';
import { HeroSettings as HeroSettingsType, SiteContent } from '@/data/defaultSiteContent';
import HeroSettings from './ElementSettings/HeroSettings';
import { PreviewPageId, SelectedElementInfo } from './types';

interface InspectorPanelProps {
  activePage: PreviewPageId;
  content: SiteContent;
  selectedElement: SelectedElementInfo | null;
  onSelectElement: (el: SelectedElementInfo | null) => void;
  onFocusSectionInCanvas: (sectionId: string) => void;
  onUpdateHeroField: (field: string, value: any) => void;
  onUpdateHeroSetting: <K extends keyof HeroSettingsType>(
    key: K,
    value: HeroSettingsType[K]
  ) => void;
  onUpdateFieldByPath: (fieldPath: string, value: any) => void;
  onOpenMediaPicker: (
    filter: 'all' | 'image' | 'video',
    title: string,
    onPicked: (url: string) => void
  ) => void;
}

const PAGE_SECTIONS: Record<
  PreviewPageId,
  Array<{ id: string; label: string; elementType: SelectedElementInfo['elementType']; desc: string }>
> = {
  home: [
    { id: 'navbar', label: 'Menu Navigasi Atas', elementType: 'navbar', desc: 'Logo & tautan menu atas' },
    { id: 'hero', label: 'Hero Banner Utama', elementType: 'hero', desc: 'Judul, CTA, gambar/video latar' },
    { id: 'trust-stats', label: 'Statistik Kepercayaan', elementType: 'section', desc: 'Angka ringkasan layanan' },
    { id: 'about', label: 'Profil Tentang SELECO', elementType: 'section', desc: 'Sejarah, nilai, & foto kantor' },
    { id: 'services', label: '5 Pilar Layanan', elementType: 'section', desc: 'Kartu kategori layanan' },
    { id: 'retainer', label: 'Program Retainer', elementType: 'section', desc: 'Layanan pendampingan rutin' },
    { id: 'insights', label: 'Publikasi & Insight', elementType: 'section', desc: 'Sorotan artikel & regulasi' },
    { id: 'faq', label: 'Tanya Jawab (FAQ)', elementType: 'section', desc: 'Daftar pertanyaan umum' },
    { id: 'contact', label: 'Kontak & Alamat Kantor', elementType: 'section', desc: 'Alamat, jam kerja, & peta' },
    { id: 'footer', label: 'Footer Website', elementType: 'footer', desc: 'Deskripsi bawah & hak cipta' },
  ],
  about: [
    { id: 'navbar', label: 'Menu Navigasi Atas', elementType: 'navbar', desc: 'Logo & tautan menu atas' },
    { id: 'about', label: 'Profil Tentang SELECO', elementType: 'section', desc: 'Visi, nilai, & foto kantor' },
    { id: 'retainer', label: 'Program Retainer', elementType: 'section', desc: 'Layanan pendampingan rutin' },
    { id: 'footer', label: 'Footer Website', elementType: 'footer', desc: 'Deskripsi bawah & hak cipta' },
  ],
  services: [
    { id: 'navbar', label: 'Menu Navigasi Atas', elementType: 'navbar', desc: 'Logo & tautan menu atas' },
    { id: 'services', label: 'Direktori Layanan', elementType: 'section', desc: 'Daftar 445+ layanan' },
    { id: 'retainer', label: 'Program Retainer', elementType: 'section', desc: 'Layanan pendampingan rutin' },
    { id: 'footer', label: 'Footer Website', elementType: 'footer', desc: 'Deskripsi bawah & hak cipta' },
  ],
  insight: [
    { id: 'navbar', label: 'Menu Navigasi Atas', elementType: 'navbar', desc: 'Logo & tautan menu atas' },
    { id: 'insights', label: 'Publikasi & Insight', elementType: 'section', desc: 'Artikel & tinjauan regulasi' },
    { id: 'footer', label: 'Footer Website', elementType: 'footer', desc: 'Deskripsi bawah & hak cipta' },
  ],
  contact: [
    { id: 'navbar', label: 'Menu Navigasi Atas', elementType: 'navbar', desc: 'Logo & tautan menu atas' },
    { id: 'contact', label: 'Kontak & Formulir', elementType: 'section', desc: 'Informasi kontak & lokasi' },
    { id: 'faq', label: 'Tanya Jawab (FAQ)', elementType: 'section', desc: 'Pertanyaan yang sering diajukan' },
    { id: 'footer', label: 'Footer Website', elementType: 'footer', desc: 'Deskripsi bawah & hak cipta' },
  ],
};

function getValueByPath(obj: any, path?: string): string {
  if (!path) return '';
  try {
    const parts = path.split('.');
    let cur = obj;
    for (const p of parts) {
      if (cur === undefined || cur === null) return '';
      cur = cur[p];
    }
    return typeof cur === 'string' ? cur : '';
  } catch {
    return '';
  }
}

export default function InspectorPanel({
  activePage,
  content,
  selectedElement,
  onSelectElement,
  onFocusSectionInCanvas,
  onUpdateHeroField,
  onUpdateHeroSetting,
  onUpdateFieldByPath,
  onOpenMediaPicker,
}: InspectorPanelProps) {
  const pageSections = PAGE_SECTIONS[activePage] || PAGE_SECTIONS.home;

  const handlePickFromStructure = (sec: (typeof pageSections)[0]) => {
    onSelectElement({
      sectionId: sec.id,
      elementType: sec.elementType,
      label: sec.label,
    });
    onFocusSectionInCanvas(sec.id);
  };

  return (
    <aside className="w-[340px] lg:w-[370px] bg-white border-r border-slate-200 flex flex-col shrink-0 h-full overflow-hidden">
      {/* Top Inspector Context Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
        {selectedElement ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onSelectElement(null)}
              title="Kembali ke Struktur Halaman"
              className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                Pengaturan Elemen
              </div>
              <h2 className="text-xs font-bold text-slate-900 truncate">{selectedElement.label}</h2>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0f2034]" />
            <div>
              <h2 className="text-xs font-bold text-slate-900">Panel Kontrol Visual</h2>
              <p className="text-[11px] text-slate-500">Klik elemen di pratinjau untuk mengedit</p>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Context Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {!selectedElement ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
            {/* Struktur Halaman */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                  Struktur Halaman
                </span>
                <span className="text-[11px] text-slate-400">{pageSections.length} bagian</span>
              </div>
              <div className="space-y-1.5">
                {pageSections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handlePickFromStructure(sec)}
                    className="w-full text-left p-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        {sec.elementType === 'hero' ? (
                          <LayoutTemplate className="w-3.5 h-3.5" />
                        ) : sec.elementType === 'navbar' ? (
                          <Navigation className="w-3.5 h-3.5" />
                        ) : sec.elementType === 'footer' ? (
                          <PanelBottom className="w-3.5 h-3.5" />
                        ) : (
                          <Box className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{sec.label}</div>
                        <div className="text-[11px] text-slate-500 truncate">{sec.desc}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Elemen Tersedia */}
            <div className="space-y-2 pt-3 border-t border-slate-200">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">
                Elemen yang Dapat Diedit Langsung
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { icon: LayoutTemplate, label: 'Hero Banner', target: 'hero', type: 'hero' as const },
                  { icon: Navigation, label: 'Menu Navigasi', target: 'navbar', type: 'navbar' as const },
                  { icon: Type, label: 'Judul & Teks', target: 'hero', type: 'hero' as const },
                  { icon: PanelBottom, label: 'Footer Website', target: 'footer', type: 'footer' as const },
                ].map((widget, i) => {
                  const Icon = widget.icon;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        onSelectElement({
                          sectionId: widget.target,
                          elementType: widget.type,
                          label: widget.label,
                        });
                        onFocusSectionInCanvas(widget.target);
                      }}
                      className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left flex items-center gap-2 cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                      <span className="font-semibold text-slate-800 text-[11px]">{widget.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panduan Singkat */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
                <span>Panduan Singkat</span>
              </div>
              <ol className="space-y-1.5 text-[11px] text-slate-600 list-decimal pl-4">
                <li>Klik bagian mana saja pada kanvas di sebelah kanan (misalnya Hero Banner).</li>
                <li>Ubah teks, video, gambar latar, atau warna pada panel ini dan lihat perubahan langsung.</li>
                <li>Klik <strong>Simpan Draft</strong> untuk menyimpan sementara atau <strong>Terbitkan</strong> agar tayang ke website.</li>
              </ol>
            </div>
          </div>
        ) : selectedElement.elementType === 'hero' || selectedElement.sectionId === 'hero' ? (
          <HeroSettings
            content={content}
            onUpdateHeroField={onUpdateHeroField}
            onUpdateHeroSetting={onUpdateHeroSetting}
            onOpenMediaPicker={onOpenMediaPicker}
          />
        ) : selectedElement.fieldPath ? (
          /* Context-Aware Single Element Inspector (Heading / Button / Image / Text clicked directly) */
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
              <MousePointerClick className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <div className="font-bold text-slate-900">{selectedElement.label}</div>
                <div className="text-[11px] text-slate-500">Tipe: {selectedElement.elementType}</div>
              </div>
            </div>

            {selectedElement.elementType === 'image' ? (
              <div className="space-y-3">
                <label className="block font-semibold text-slate-700">Sumber Gambar</label>
                {getValueByPath(content, selectedElement.fieldPath) && (
                  <img
                    src={getValueByPath(content, selectedElement.fieldPath)}
                    alt="Pratinjau"
                    className="w-full h-40 object-cover rounded-lg border border-slate-200"
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    onOpenMediaPicker('image', 'Pilih Gambar', (url) => {
                      if (selectedElement.fieldPath) {
                        onUpdateFieldByPath(selectedElement.fieldPath, url);
                      }
                    })
                  }
                  className="w-full py-2 px-3 rounded-lg bg-[#0f2034] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Ganti dari Perpustakaan Media</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Isi Teks</label>
                  <textarea
                    rows={3}
                    value={getValueByPath(content, selectedElement.fieldPath)}
                    onChange={(e) =>
                      onUpdateFieldByPath(selectedElement.fieldPath!, e.target.value)
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                {selectedElement.linkPath && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">URL Tautan</label>
                    <input
                      type="text"
                      value={getValueByPath(content, selectedElement.linkPath)}
                      onChange={(e) =>
                        onUpdateFieldByPath(selectedElement.linkPath!, e.target.value)
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                    />
                  </div>
                )}
              </div>
            )}

            {selectedElement.sectionId === 'hero' && (
              <button
                type="button"
                onClick={() =>
                  onSelectElement({
                    sectionId: 'hero',
                    elementType: 'hero',
                    label: 'Hero Banner Utama',
                  })
                }
                className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
              >
                Buka Pengaturan Lengkap Hero
              </button>
            )}
          </div>
        ) : (
          /* Context-Aware Section Inspector for Navbar, Footer, or Other Sections */
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
              <Compass className="w-4 h-4 text-slate-700 shrink-0" />
              <div>
                <div className="font-bold text-slate-900">{selectedElement.label}</div>
                <div className="text-[11px] text-slate-500">
                  Klik langsung pada teks atau gambar di dalam bagian ini pada kanvas untuk mengeditnya.
                </div>
              </div>
            </div>

            {selectedElement.sectionId === 'navbar' && (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Logo Website</label>
                  <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-900 flex items-center justify-center mb-2">
                    <img
                      src={content.global?.logo || '/logo-seleco.png'}
                      alt="Logo"
                      className="h-9 object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker('image', 'Pilih Logo Website', (url) =>
                        onUpdateFieldByPath('global.logo', url)
                      )
                    }
                    className="w-full py-2 px-3 rounded-lg bg-[#0f2034] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Ganti Logo dari Media</span>
                  </button>
                </div>
              </div>
            )}

            {selectedElement.sectionId === 'footer' && (
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Deskripsi Footer</label>
                  <textarea
                    rows={4}
                    value={content.footer?.description || ''}
                    onChange={(e) => onUpdateFieldByPath('footer.description', e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Teks Hak Cipta</label>
                  <input
                    type="text"
                    value={content.footer?.copyright || ''}
                    onChange={(e) => onUpdateFieldByPath('footer.copyright', e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
