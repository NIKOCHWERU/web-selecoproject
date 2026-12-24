'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Link2,
  Navigation,
  Palette,
  Plus,
  Trash2,
} from 'lucide-react';
import { SiteContent } from '@/data/defaultSiteContent';

interface NavbarSettingsProps {
  content: SiteContent;
  onUpdateFieldByPath: (fieldPath: string, value: any) => void;
  onOpenMediaPicker: (
    filter: 'all' | 'image' | 'video',
    title: string,
    onPicked: (url: string) => void
  ) => void;
}

const DEFAULT_NAV_LINKS = [
  { name: 'Beranda', href: '/' },
  { name: 'Profile Perusahaan', href: '/tentang' },
  { name: 'Layanan Profesional', href: '/layanan' },
  { name: 'Pusat Informasi', href: '/insight' },
  { name: 'Hubungi Kami', href: '/kontak' },
];

type NavTab = 'links' | 'brand' | 'style';

export default function NavbarSettings({
  content,
  onUpdateFieldByPath,
  onOpenMediaPicker,
}: NavbarSettingsProps) {
  const [activeTab, setActiveTab] = useState<NavTab>('links');

  const links = content.navbar?.links?.length ? content.navbar.links : DEFAULT_NAV_LINKS;
  const isSticky = content.navbar?.sticky !== false;
  const bgColor = content.navbar?.bgColor || '';
  const logoHeight = content.navbar?.logoHeight || '36';

  const handleLinkChange = (index: number, key: 'name' | 'href', val: string) => {
    const nextLinks = links.map((item, idx) =>
      idx === index ? { ...item, [key]: val } : item
    );
    onUpdateFieldByPath('navbar.links', nextLinks);
  };

  const handleMoveLink = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= links.length) return;
    const nextLinks = [...links];
    const [moved] = nextLinks.splice(index, 1);
    nextLinks.splice(targetIdx, 0, moved);
    onUpdateFieldByPath('navbar.links', nextLinks);
  };

  const handleDeleteLink = (index: number) => {
    if (links.length <= 1) return;
    const nextLinks = links.filter((_, idx) => idx !== index);
    onUpdateFieldByPath('navbar.links', nextLinks);
  };

  const handleAddLink = () => {
    const nextLinks = [...links, { name: 'Menu Baru', href: '/' }];
    onUpdateFieldByPath('navbar.links', nextLinks);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Subtabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('links')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
            activeTab === 'links'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Daftar Link</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('brand')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
            activeTab === 'brand'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Logo &amp; CTA</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 cursor-pointer ${
            activeTab === 'style'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Tampilan</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* TAB 1: DAFTAR LINK NAVIGASI */}
        {activeTab === 'links' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">Daftar Link Navigasi</div>
                <div className="text-[11px] text-slate-500">{links.length} tautan aktif</div>
              </div>
              <button
                type="button"
                onClick={handleAddLink}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Link</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {links.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-700">
                      Menu #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveLink(idx, -1)}
                        disabled={idx === 0}
                        title="Geser ke Atas"
                        className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 hover:bg-slate-100 cursor-pointer"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLink(idx, 1)}
                        disabled={idx === links.length - 1}
                        title="Geser ke Bawah"
                        className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 hover:bg-slate-100 cursor-pointer"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLink(idx)}
                        disabled={links.length <= 1}
                        title="Hapus Link"
                        className="p-1 rounded border border-rose-200 bg-white text-rose-600 disabled:opacity-35 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Teks Menu</label>
                    <input
                      type="text"
                      value={item.name || ''}
                      onChange={(e) => handleLinkChange(idx, 'name', e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">URL Tujuan</label>
                    <input
                      type="text"
                      value={item.href || ''}
                      onChange={(e) => handleLinkChange(idx, 'href', e.target.value)}
                      placeholder="/layanan atau https://..."
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-mono text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: LOGO & TOMBOL KONSULTASI */}
        {activeTab === 'brand' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block font-bold text-slate-800">Logo Navbar</label>
              <div className="p-3 rounded-xl border border-slate-200 bg-[#0a1420] flex items-center justify-center">
                <img
                  src={content.global?.logo || '/logo-seleco.png'}
                  alt="Logo Navbar"
                  className="h-9 w-auto object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker('image', 'Pilih Logo Website', (url) =>
                    onUpdateFieldByPath('global.logo', url)
                  )
                }
                className="w-full py-2 px-3 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Ganti Logo dari Media</span>
              </button>

              <div>
                <div className="flex justify-between text-[11px] text-slate-600 font-semibold mb-1">
                  <span>Ukuran Tinggi Logo</span>
                  <span>{logoHeight}px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={64}
                  value={Number(logoHeight) || 36}
                  onChange={(e) => onUpdateFieldByPath('navbar.logoHeight', e.target.value)}
                  className="w-full accent-[#0f2034] cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Tombol Kanan Navbar</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Teks Tombol</label>
                <input
                  type="text"
                  value={content.global?.consultationText || 'Konsultasi Sekarang'}
                  onChange={(e) =>
                    onUpdateFieldByPath('global.consultationText', e.target.value)
                  }
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">URL Tombol</label>
                <input
                  type="text"
                  value={content.global?.consultationUrl || '/kontak'}
                  onChange={(e) =>
                    onUpdateFieldByPath('global.consultationUrl', e.target.value)
                  }
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TAMPILAN & STICKY */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <div>
                <div className="font-bold text-slate-800">Sticky Navbar</div>
                <div className="text-[11px] text-slate-500">
                  Menu tetap menempel di atas saat halaman digulir
                </div>
              </div>
              <input
                type="checkbox"
                checked={isSticky}
                onChange={(e) => onUpdateFieldByPath('navbar.sticky', e.target.checked)}
                className="accent-[#0f2034] w-4 h-4"
              />
            </label>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="font-bold text-slate-800">Warna Latar Belakang</div>
              <p className="text-[11px] text-slate-500">
                Kosongkan untuk mengikuti perilaku bawaan (transparan di atas Hero lalu navy saat digulir).
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bgColor || '#0a1420'}
                  onChange={(e) => onUpdateFieldByPath('navbar.bgColor', e.target.value)}
                  className="w-9 h-8 rounded border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => onUpdateFieldByPath('navbar.bgColor', e.target.value)}
                  placeholder="Otomatis / #0a1420"
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
                />
                {bgColor && (
                  <button
                    type="button"
                    onClick={() => onUpdateFieldByPath('navbar.bgColor', '')}
                    className="px-2.5 h-8 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
