'use client';

import React, { useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Palette,
  PanelBottom,
  Plus,
  Trash2,
} from 'lucide-react';
import { SiteContent } from '@/data/defaultSiteContent';

interface FooterSettingsProps {
  content: SiteContent;
  onUpdateFieldByPath: (fieldPath: string, value: any) => void;
  onOpenMediaPicker: (
    filter: 'all' | 'image' | 'video',
    title: string,
    onPicked: (url: string) => void
  ) => void;
}

const DEFAULT_FOOTER_LINKS = [
  { name: 'Konsultan Perizinan (242)', href: '/layanan?cat=perizinan' },
  { name: 'Konsultan Imigrasi (36)', href: '/layanan?cat=imigrasi' },
  { name: 'Konsultan Pajak (86)', href: '/layanan?cat=pajak' },
  { name: 'Konsultan Pertanahan (45)', href: '/layanan?cat=pertanahan' },
  { name: 'Konsultan SDM (36)', href: '/layanan?cat=sdm' },
];

type FooterTab = 'brand' | 'contact' | 'style';

export default function FooterSettings({
  content,
  onUpdateFieldByPath,
  onOpenMediaPicker,
}: FooterSettingsProps) {
  const [activeTab, setActiveTab] = useState<FooterTab>('brand');

  const footer = content.footer || { description: '', copyright: '' };
  const global = content.global || ({} as SiteContent['global']);
  const links = footer.links?.length ? footer.links : DEFAULT_FOOTER_LINKS;
  const socialLinks = footer.socialLinks || [];
  const logoHeight = footer.logoHeight || '44';

  const handleLinkChange = (idx: number, key: 'name' | 'href', val: string) => {
    const next = links.map((item, i) => (i === idx ? { ...item, [key]: val } : item));
    onUpdateFieldByPath('footer.links', next);
  };

  const handleMoveLink = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateFieldByPath('footer.links', next);
  };

  const handleDeleteLink = (idx: number) => {
    if (links.length <= 1) return;
    onUpdateFieldByPath(
      'footer.links',
      links.filter((_, i) => i !== idx)
    );
  };

  const handleAddLink = () => {
    onUpdateFieldByPath('footer.links', [
      ...links,
      { name: 'Layanan Baru', href: '/layanan' },
    ]);
  };

  const handleSocialChange = (idx: number, key: 'platform' | 'url', val: string) => {
    const next = socialLinks.map((item, i) =>
      i === idx ? { ...item, [key]: val } : item
    );
    onUpdateFieldByPath('footer.socialLinks', next);
  };

  const handleAddSocial = () => {
    onUpdateFieldByPath('footer.socialLinks', [
      ...socialLinks,
      { platform: 'Instagram', url: 'https://instagram.com/' },
    ]);
  };

  const handleDeleteSocial = (idx: number) => {
    onUpdateFieldByPath(
      'footer.socialLinks',
      socialLinks.filter((_, i) => i !== idx)
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Subtabs */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('brand')}
          className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
            activeTab === 'brand'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PanelBottom className="w-3.5 h-3.5" />
          <span>Brand &amp; Link</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('contact')}
          className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
            activeTab === 'contact'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Kantor &amp; Sosmed</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-2.5 flex items-center justify-center gap-1 border-b-2 cursor-pointer ${
            activeTab === 'style'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Gaya &amp; Bawah</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* TAB 1: BRAND, DESKRIPSI, DAFTAR LINK */}
        {activeTab === 'brand' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block font-bold text-slate-800">Logo Footer</label>
              <div className="p-3 rounded-xl border border-slate-200 bg-[#0a1420] flex items-center justify-center">
                <img
                  src={global.logo || '/logo-seleco.png'}
                  alt="Logo Footer"
                  className="h-10 w-auto object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenMediaPicker('image', 'Pilih Logo Footer', (url) =>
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
                  min={28}
                  max={72}
                  value={Number(logoHeight) || 44}
                  onChange={(e) => onUpdateFieldByPath('footer.logoHeight', e.target.value)}
                  className="w-full accent-[#0f2034] cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-800 mb-1">Deskripsi Footer</label>
              <textarea
                rows={4}
                value={footer.description || ''}
                onChange={(e) => onUpdateFieldByPath('footer.description', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 leading-relaxed"
              />
            </div>

            {/* Daftar Link Kolom Layanan */}
            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-slate-900">Daftar Link Layanan Footer</div>
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Link</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Judul Kolom Link</label>
                <input
                  type="text"
                  value={footer.servicesTitle || 'Layanan Kami'}
                  onChange={(e) => onUpdateFieldByPath('footer.servicesTitle', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 font-semibold"
                />
              </div>

              <div className="space-y-2">
                {links.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">Link #{idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveLink(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveLink(idx, 1)}
                          disabled={idx === links.length - 1}
                          className="p-1 rounded border border-slate-200 bg-white text-slate-600 disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLink(idx)}
                          disabled={links.length <= 1}
                          className="p-1 rounded border border-rose-200 bg-white text-rose-600 disabled:opacity-35 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => handleLinkChange(idx, 'name', e.target.value)}
                      placeholder="Nama Layanan"
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                    />
                    <input
                      type="text"
                      value={item.href}
                      onChange={(e) => handleLinkChange(idx, 'href', e.target.value)}
                      placeholder="/layanan?cat=..."
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-mono text-[11px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KANTOR, KONTAK & SOSIAL MEDIA */}
        {activeTab === 'contact' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div className="font-bold text-slate-800">Informasi Kantor Pusat</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Judul Kolom Kantor</label>
                <input
                  type="text"
                  value={footer.officeTitle || 'Kantor Pusat'}
                  onChange={(e) => onUpdateFieldByPath('footer.officeTitle', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Nama Perusahaan</label>
                <input
                  type="text"
                  value={global.companyName || 'PT. SELECO SWAKARYA NUSANTARA'}
                  onChange={(e) => onUpdateFieldByPath('global.companyName', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Alamat Kantor</label>
                <textarea
                  rows={2}
                  value={global.address || ''}
                  onChange={(e) => onUpdateFieldByPath('global.address', e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Jam Operasional</label>
                <input
                  type="text"
                  value={footer.operatingHours || 'Senin – Jumat | 09:00 – 17:00 WIB'}
                  onChange={(e) => onUpdateFieldByPath('footer.operatingHours', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Informasi Kontak</div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Judul Kolom Kontak</label>
                <input
                  type="text"
                  value={footer.contactTitle || 'Kontak'}
                  onChange={(e) => onUpdateFieldByPath('footer.contactTitle', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Nomor WhatsApp (Format 628...)
                </label>
                <input
                  type="text"
                  value={global.whatsappNumber || ''}
                  onChange={(e) => onUpdateFieldByPath('global.whatsappNumber', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Tampilan Nomor Telepon</label>
                <input
                  type="text"
                  value={global.phone || ''}
                  onChange={(e) => onUpdateFieldByPath('global.phone', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Email Resmi</label>
                <input
                  type="email"
                  value={global.email || ''}
                  onChange={(e) => onUpdateFieldByPath('global.email', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Tautan Media Sosial</span>
                <button
                  type="button"
                  onClick={handleAddSocial}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0f2034] text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
              {socialLinks.length === 0 ? (
                <p className="text-[11px] text-slate-500">
                  Belum ada tautan media sosial. Klik Tambah untuk menambahkan Instagram, LinkedIn, atau lainnya.
                </p>
              ) : (
                <div className="space-y-2">
                  {socialLinks.map((soc, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={soc.platform}
                          onChange={(e) => handleSocialChange(idx, 'platform', e.target.value)}
                          placeholder="Instagram / LinkedIn"
                          className="flex-1 h-7 px-2 rounded border border-slate-200 bg-white font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteSocial(idx)}
                          className="p-1 rounded border border-rose-200 bg-white text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={soc.url}
                        onChange={(e) => handleSocialChange(idx, 'url', e.target.value)}
                        placeholder="https://..."
                        className="w-full h-7 px-2 rounded border border-slate-200 bg-white font-mono text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: COPYRIGHT & GAYA */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Teks Hak Cipta (Copyright)</label>
              <textarea
                rows={2}
                value={footer.copyright || ''}
                onChange={(e) => onUpdateFieldByPath('footer.copyright', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
              <div>
                <div className="font-bold text-slate-800">Tampilkan Tautan Portal Admin</div>
                <div className="text-[11px] text-slate-500">Tautan kecil di sudut kanan bawah footer</div>
              </div>
              <input
                type="checkbox"
                checked={footer.showAdminLink !== false}
                onChange={(e) => onUpdateFieldByPath('footer.showAdminLink', e.target.checked)}
                className="accent-[#0f2034] w-4 h-4"
              />
            </label>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="font-bold text-slate-800">Warna Latar &amp; Aksen Footer</div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-700 font-medium">Latar Belakang Footer</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={footer.bgColor || '#0a1420'}
                    onChange={(e) => onUpdateFieldByPath('footer.bgColor', e.target.value)}
                    className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={footer.bgColor || '#0a1420'}
                    onChange={(e) => onUpdateFieldByPath('footer.bgColor', e.target.value)}
                    className="w-20 h-7 px-1.5 rounded border border-slate-200 bg-white font-mono text-[11px]"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-700 font-medium">Warna Aksen &amp; Judul</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={footer.accentColor || '#dfa82e'}
                    onChange={(e) => onUpdateFieldByPath('footer.accentColor', e.target.value)}
                    className="w-8 h-7 rounded border border-slate-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={footer.accentColor || '#dfa82e'}
                    onChange={(e) => onUpdateFieldByPath('footer.accentColor', e.target.value)}
                    className="w-20 h-7 px-1.5 rounded border border-slate-200 bg-white font-mono text-[11px]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
