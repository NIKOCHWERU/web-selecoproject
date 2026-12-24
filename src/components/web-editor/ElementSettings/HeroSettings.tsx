'use client';

import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Layout,
  Loader2,
  Palette,
  Pause,
  Play,
  Sliders,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { defaultHeroSettings, defaultSiteContent, HeroSettings as HeroSettingsType, SiteContent } from '@/data/defaultSiteContent';

interface HeroSettingsProps {
  content: SiteContent;
  onUpdateHeroField: (field: string, value: any) => void;
  onUpdateHeroSetting: <K extends keyof HeroSettingsType>(key: K, value: HeroSettingsType[K]) => void;
  onOpenMediaPicker: (
    filter: 'image' | 'video',
    title: string,
    onPicked: (url: string) => void
  ) => void;
}

type HeroTab = 'content' | 'background' | 'layout' | 'style';

function getFileNameFromUrl(url?: string): string {
  if (!url) return 'Belum dipilih';
  try {
    const clean = url.split('?')[0];
    const parts = clean.split('/');
    return parts[parts.length - 1] || url;
  } catch {
    return url;
  }
}

export default function HeroSettings({
  content,
  onUpdateHeroField,
  onUpdateHeroSetting,
  onOpenMediaPicker,
}: HeroSettingsProps) {
  const [activeTab, setActiveTab] = useState<HeroTab>('content');
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);
  const [uploadingDirect, setUploadingDirect] = useState<'image' | 'video' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const directImageInputRef = useRef<HTMLInputElement>(null);
  const directVideoInputRef = useRef<HTMLInputElement>(null);

  const hero = content.hero || defaultSiteContent.hero;
  const settings: Required<HeroSettingsType> = {
    ...defaultHeroSettings,
    ...(hero.settings || {}),
  };

  const currentVideoUrl = hero.bgVideo !== undefined ? hero.bgVideo : '/bg_hero.mp4';
  const currentImageUrl =
    hero.bgImage !== undefined ? hero.bgImage : defaultSiteContent.hero.bgImage;

  const handleToggleMiniVideoPlay = () => {
    const vid = videoPreviewRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setIsPlayingPreview(true);
    } else {
      vid.pause();
      setIsPlayingPreview(false);
    }
  };

  const handleDirectUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadingDirect(kind);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const finalUrl = data.localUrl || data.url;
        if (kind === 'video') {
          onUpdateHeroField('bgVideo', finalUrl);
          onUpdateHeroSetting('backgroundType', 'video');
        } else {
          onUpdateHeroField('bgImage', finalUrl);
          onUpdateHeroSetting('backgroundType', 'image');
        }
      } else {
        setUploadError(data.error || 'Gagal mengunggah file media.');
      }
    } catch {
      setUploadError('Kesalahan jaringan saat mengunggah media.');
    } finally {
      setUploadingDirect(null);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* 4 Subtabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('content')}
          className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'content'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          <span>Konten</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('background')}
          className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'background'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Latar</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('layout')}
          className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'layout'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layout className="w-3.5 h-3.5" />
          <span>Tata Letak</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('style')}
          className={`py-2.5 flex flex-col items-center gap-1 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'style'
              ? 'border-[#0f2034] text-[#0f2034] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Gaya</span>
        </button>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* ==================== A. CONTENT SETTINGS ==================== */}
        {activeTab === 'content' && (
          <div className="space-y-3.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Label Atas (Badge)</label>
              <input
                type="text"
                value={hero.topBadge || ''}
                onChange={(e) => onUpdateHeroField('topBadge', e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Judul Utama</label>
              <textarea
                rows={2}
                value={hero.headlinePart1 || ''}
                onChange={(e) => onUpdateHeroField('headlinePart1', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subjudul / Aksen Judul</label>
              <input
                type="text"
                value={hero.headlineItalic || ''}
                onChange={(e) => onUpdateHeroField('headlineItalic', e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Deskripsi</label>
              <textarea
                rows={4}
                value={hero.subheadline || ''}
                onChange={(e) => onUpdateHeroField('subheadline', e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 leading-relaxed focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Tombol Utama</div>
              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Teks Tombol 1</label>
                  <input
                    type="text"
                    value={hero.ctaButton1Text || ''}
                    onChange={(e) => onUpdateHeroField('ctaButton1Text', e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">URL Tujuan Tombol 1</label>
                  <input
                    type="text"
                    value={hero.ctaButton1Link || ''}
                    onChange={(e) => onUpdateHeroField('ctaButton1Link', e.target.value)}
                    placeholder="/layanan"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Tombol Sekunder</div>
              <div className="grid grid-cols-1 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Teks Tombol 2</label>
                  <input
                    type="text"
                    value={hero.ctaButton2Text || ''}
                    onChange={(e) => onUpdateHeroField('ctaButton2Text', e.target.value)}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">URL Tujuan Tombol 2</label>
                  <input
                    type="text"
                    value={hero.ctaButton2Link || ''}
                    onChange={(e) => onUpdateHeroField('ctaButton2Link', e.target.value)}
                    placeholder="/kontak"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <label className="block font-semibold text-slate-700 mb-1.5">Perataan Teks</label>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-lg">
                {[
                  { id: 'left', label: 'Kiri', icon: AlignLeft },
                  { id: 'center', label: 'Tengah', icon: AlignCenter },
                  { id: 'right', label: 'Kanan', icon: AlignRight },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = settings.textAlign === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateHeroSetting('textAlign', opt.id as 'left' | 'center' | 'right')}
                      className={`py-1.5 rounded-md flex items-center justify-center gap-1 font-semibold transition-colors cursor-pointer ${
                        active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== B. BACKGROUND SETTINGS ==================== */}
        {activeTab === 'background' && (
          <div className="space-y-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">Jenis Latar Belakang</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'video', label: 'Video Latar' },
                  { id: 'image', label: 'Gambar Latar' },
                  { id: 'solid', label: 'Warna Solid' },
                  { id: 'gradient', label: 'Gradasi Warna' },
                ].map((item) => {
                  const isActive = settings.backgroundType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onUpdateHeroSetting(
                          'backgroundType',
                          item.id as HeroSettingsType['backgroundType']
                        )
                      }
                      className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#0f2034] border-[#0f2034] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {uploadError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {uploadError}
              </div>
            )}

            {/* 1. IMAGE BACKGROUND */}
            {settings.backgroundType === 'image' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">Gambar Latar Aktif</span>
                  <span className="text-[11px] text-slate-500 truncate max-w-[140px]">
                    {getFileNameFromUrl(currentImageUrl)}
                  </span>
                </div>

                {currentImageUrl ? (
                  <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-200 aspect-video">
                    <img
                      src={currentImageUrl}
                      alt="Pratinjau Latar Hero"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">
                    Belum ada gambar terpasang
                  </div>
                )}

                <input
                  ref={directImageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => handleDirectUpload(e, 'image')}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => directImageInputRef.current?.click()}
                    disabled={uploadingDirect === 'image'}
                    className="py-2 px-2.5 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {uploadingDirect === 'image' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Ganti Gambar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker('image', 'Pilih Gambar Latar Hero', (url) => {
                        onUpdateHeroField('bgImage', url);
                        onUpdateHeroSetting('backgroundType', 'image');
                      })
                    }
                    className="py-2 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Pilih Media</span>
                  </button>
                </div>

                {currentImageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroField('bgImage', '')}
                    className="w-full py-1.5 px-3 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Gambar</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Posisi Gambar
                    </label>
                    <select
                      value={settings.bgImagePosition}
                      onChange={(e) => onUpdateHeroSetting('bgImagePosition', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-800"
                    >
                      <option value="center center">Tengah</option>
                      <option value="top center">Atas</option>
                      <option value="bottom center">Bawah</option>
                      <option value="left center">Kiri</option>
                      <option value="right center">Kanan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Ukuran Gambar
                    </label>
                    <select
                      value={settings.bgImageSize}
                      onChange={(e) =>
                        onUpdateHeroSetting('bgImageSize', e.target.value as 'cover' | 'contain')
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-800"
                    >
                      <option value="cover">Penuh (Cover)</option>
                      <option value="contain">Sesuai Frame (Contain)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 2. VIDEO BACKGROUND */}
            {settings.backgroundType === 'video' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-slate-600" />
                    Video Latar Aktif
                  </span>
                </div>

                {currentVideoUrl ? (
                  <div className="space-y-2">
                    <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video relative">
                      <video
                        ref={videoPreviewRef}
                        key={currentVideoUrl}
                        src={currentVideoUrl}
                        poster={settings.videoPoster || undefined}
                        muted
                        loop
                        playsInline
                        onPlay={() => setIsPlayingPreview(true)}
                        onPause={() => setIsPlayingPreview(false)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-700 truncate">
                        {getFileNameFromUrl(currentVideoUrl)}
                      </span>
                      <button
                        type="button"
                        onClick={handleToggleMiniVideoPlay}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        {isPlayingPreview ? (
                          <>
                            <Pause className="w-3 h-3" />
                            <span>Jeda</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3" />
                            <span>Putar Pratinjau</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400">
                    Tidak ada video terpasang
                  </div>
                )}

                <input
                  ref={directVideoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  onChange={(e) => handleDirectUpload(e, 'video')}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => directVideoInputRef.current?.click()}
                    disabled={uploadingDirect === 'video'}
                    className="py-2 px-2.5 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {uploadingDirect === 'video' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Ganti / Unggah</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenMediaPicker('video', 'Pilih Video Latar Hero', (url) => {
                        onUpdateHeroField('bgVideo', url);
                        onUpdateHeroSetting('backgroundType', 'video');
                      })
                    }
                    className="py-2 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Pilih Media</span>
                  </button>
                </div>

                {currentVideoUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateHeroField('bgVideo', '')}
                    className="w-full py-1.5 px-3 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Video</span>
                  </button>
                )}

                <p className="text-[11px] text-slate-500">
                  Format yang didukung: MP4, WebM, MOV (maksimal 50MB).
                </p>

                {/* Video Playback & Display Options */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="font-bold text-slate-800">Pengaturan Pemutar Video</div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { key: 'videoAutoplay', label: 'Putar Otomatis' },
                      { key: 'videoMuted', label: 'Tanpa Suara (Mute)' },
                      { key: 'videoLoop', label: 'Putar Ulang (Loop)' },
                      { key: 'videoControls', label: 'Tampilkan Kontrol' },
                    ].map((toggle) => (
                      <label
                        key={toggle.key}
                        className="flex items-center gap-2 p-2 rounded-lg bg-white border border-slate-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(settings[toggle.key as keyof HeroSettingsType])}
                          onChange={(e) =>
                            onUpdateHeroSetting(
                              toggle.key as keyof HeroSettingsType,
                              e.target.checked as any
                            )
                          }
                          className="accent-[#0f2034]"
                        />
                        <span className="text-[11px] font-medium text-slate-700">
                          {toggle.label}
                        </span>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Object Fit Video
                      </label>
                      <select
                        value={settings.videoObjectFit}
                        onChange={(e) =>
                          onUpdateHeroSetting(
                            'videoObjectFit',
                            e.target.value as 'cover' | 'contain' | 'fill'
                          )
                        }
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-800"
                      >
                        <option value="cover">Penuh (Cover)</option>
                        <option value="contain">Utuh (Contain)</option>
                        <option value="fill">Regang (Fill)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Posisi Video
                      </label>
                      <select
                        value={settings.videoPosition}
                        onChange={(e) => onUpdateHeroSetting('videoPosition', e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-800"
                      >
                        <option value="center center">Tengah</option>
                        <option value="top center">Atas</option>
                        <option value="bottom center">Bawah</option>
                        <option value="left center">Kiri</option>
                        <option value="right center">Kanan</option>
                      </select>
                    </div>
                  </div>

                  {/* Poster Image */}
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Gambar Poster (Saat Video Memuat)
                    </label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediaPicker('image', 'Pilih Gambar Poster Video', (url) => {
                            onUpdateHeroSetting('videoPoster', url);
                          })
                        }
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold truncate text-left cursor-pointer"
                      >
                        {settings.videoPoster
                          ? getFileNameFromUrl(settings.videoPoster)
                          : 'Pilih Gambar Poster...'}
                      </button>
                      {settings.videoPoster && (
                        <button
                          type="button"
                          onClick={() => onUpdateHeroSetting('videoPoster', '')}
                          className="px-2.5 h-8 rounded-lg border border-rose-200 bg-white text-rose-600 text-[11px] font-semibold cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. SOLID COLOR */}
            {settings.backgroundType === 'solid' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block font-semibold text-slate-700">Warna Latar Solid</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.solidColor || '#0a1420'}
                    onChange={(e) => onUpdateHeroSetting('solidColor', e.target.value)}
                    className="w-10 h-9 rounded border border-slate-300 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={settings.solidColor || '#0a1420'}
                    onChange={(e) => onUpdateHeroSetting('solidColor', e.target.value)}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* 4. GRADIENT */}
            {settings.backgroundType === 'gradient' && (
              <div className="space-y-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Warna Awal
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={settings.gradientFrom}
                        onChange={(e) => onUpdateHeroSetting('gradientFrom', e.target.value)}
                        className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={settings.gradientFrom}
                        onChange={(e) => onUpdateHeroSetting('gradientFrom', e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Warna Akhir
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={settings.gradientTo}
                        onChange={(e) => onUpdateHeroSetting('gradientTo', e.target.value)}
                        className="w-8 h-8 rounded border border-slate-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={settings.gradientTo}
                        onChange={(e) => onUpdateHeroSetting('gradientTo', e.target.value)}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-[11px]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Arah Gradasi
                  </label>
                  <select
                    value={settings.gradientDirection}
                    onChange={(e) =>
                      onUpdateHeroSetting(
                        'gradientDirection',
                        e.target.value as HeroSettingsType['gradientDirection']
                      )
                    }
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-slate-800"
                  >
                    <option value="to bottom right">Diagonal (Kiri Atas ke Kanan Bawah)</option>
                    <option value="to bottom">Vertikal (Atas ke Bawah)</option>
                    <option value="to right">Horizontal (Kiri ke Kanan)</option>
                    <option value="to top right">Diagonal (Kiri Bawah ke Kanan Atas)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Shared Readability Overlay Controls */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Lapisan Pelindung Teks (Overlay)</div>
              <p className="text-[11px] text-slate-500">
                Membantu judul dan tombol tetap jelas terbaca di atas video atau foto latar.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.overlayColor}
                  onChange={(e) => onUpdateHeroSetting('overlayColor', e.target.value)}
                  className="w-9 h-8 rounded border border-slate-300 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Kepekatan Overlay</span>
                    <span>{settings.overlayOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    value={settings.overlayOpacity}
                    onChange={(e) =>
                      onUpdateHeroSetting('overlayOpacity', Number(e.target.value))
                    }
                    className="w-full accent-[#0f2034] cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== C. LAYOUT SETTINGS ==================== */}
        {activeTab === 'layout' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tinggi Hero</label>
                <select
                  value={settings.heroHeight}
                  onChange={(e) =>
                    onUpdateHeroSetting(
                      'heroHeight',
                      e.target.value as HeroSettingsType['heroHeight']
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800"
                >
                  <option value="100vh">Layar Penuh (100vh)</option>
                  <option value="85vh">Besar (85vh)</option>
                  <option value="75vh">Sedang (75vh)</option>
                  <option value="auto">Otomatis (Sesuai Isi)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tinggi Minimum</label>
                <input
                  type="text"
                  value={settings.minHeight}
                  onChange={(e) => onUpdateHeroSetting('minHeight', e.target.value)}
                  placeholder="620px"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lebar Kontainer</label>
              <select
                value={settings.containerWidth}
                onChange={(e) =>
                  onUpdateHeroSetting(
                    'containerWidth',
                    e.target.value as HeroSettingsType['containerWidth']
                  )
                }
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800"
              >
                <option value="max-w-4xl">Ramping (896px)</option>
                <option value="max-w-5xl">Standar (1024px)</option>
                <option value="max-w-6xl">Lebar (1152px)</option>
                <option value="max-w-7xl">Sangat Lebar (1280px)</option>
                <option value="max-w-full">Penuh (Full Width)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Posisi Vertikal</label>
                <select
                  value={settings.verticalAlign}
                  onChange={(e) =>
                    onUpdateHeroSetting(
                      'verticalAlign',
                      e.target.value as 'top' | 'center' | 'bottom'
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800"
                >
                  <option value="top">Atas</option>
                  <option value="center">Tengah</option>
                  <option value="bottom">Bawah</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Posisi Horizontal</label>
                <select
                  value={settings.horizontalAlign}
                  onChange={(e) =>
                    onUpdateHeroSetting(
                      'horizontalAlign',
                      e.target.value as 'left' | 'center' | 'right'
                    )
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800"
                >
                  <option value="left">Kiri</option>
                  <option value="center">Tengah</option>
                  <option value="right">Kanan</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <div className="font-bold text-slate-800 mb-2">Jarak Dalam &amp; Luar</div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Padding Atas</label>
                  <input
                    type="text"
                    value={settings.paddingTop}
                    onChange={(e) => onUpdateHeroSetting('paddingTop', e.target.value)}
                    placeholder="96px"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Padding Bawah</label>
                  <input
                    type="text"
                    value={settings.paddingBottom}
                    onChange={(e) => onUpdateHeroSetting('paddingBottom', e.target.value)}
                    placeholder="56px"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Margin Atas</label>
                  <input
                    type="text"
                    value={settings.marginTop}
                    onChange={(e) => onUpdateHeroSetting('marginTop', e.target.value)}
                    placeholder="0px"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Margin Bawah</label>
                  <input
                    type="text"
                    value={settings.marginBottom}
                    onChange={(e) => onUpdateHeroSetting('marginBottom', e.target.value)}
                    placeholder="0px"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== D. STYLE SETTINGS ==================== */}
        {activeTab === 'style' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div className="font-bold text-slate-800">Warna Teks Hero</div>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { key: 'headingColor', label: 'Warna Judul Utama' },
                  { key: 'accentColor', label: 'Warna Teks Aksen' },
                  { key: 'descriptionColor', label: 'Warna Deskripsi' },
                ].map((c) => (
                  <div
                    key={c.key}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <span className="text-slate-700 font-medium">{c.label}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={String(settings[c.key as keyof HeroSettingsType] || '#ffffff')}
                        onChange={(e) =>
                          onUpdateHeroSetting(c.key as keyof HeroSettingsType, e.target.value as any)
                        }
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={String(settings[c.key as keyof HeroSettingsType] || '')}
                        onChange={(e) =>
                          onUpdateHeroSetting(c.key as keyof HeroSettingsType, e.target.value as any)
                        }
                        className="w-20 h-7 px-1.5 rounded border border-slate-200 bg-white font-mono text-[11px]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Pengaturan Teks (Ukuran)</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Ukuran Judul</label>
                  <input
                    type="text"
                    value={settings.headingSize || ''}
                    onChange={(e) => onUpdateHeroSetting('headingSize', e.target.value)}
                    placeholder="Otomatis (44px)"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Ukuran Deskripsi</label>
                  <input
                    type="text"
                    value={settings.descriptionSize || ''}
                    onChange={(e) => onUpdateHeroSetting('descriptionSize', e.target.value)}
                    placeholder="Otomatis (15px)"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2.5">
              <div className="font-bold text-slate-800">Gaya Tombol</div>
              <div className="grid grid-cols-1 gap-2">
                {[
                  { key: 'primaryButtonBg', label: 'Latar Tombol Utama' },
                  { key: 'primaryButtonTextColor', label: 'Teks Tombol Utama' },
                  { key: 'secondaryButtonBorderColor', label: 'Garis Tombol Sekunder' },
                  { key: 'secondaryButtonTextColor', label: 'Teks Tombol Sekunder' },
                ].map((c) => (
                  <div
                    key={c.key}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 bg-slate-50"
                  >
                    <span className="text-slate-700 font-medium">{c.label}</span>
                    <input
                      type="color"
                      value={
                        String(settings[c.key as keyof HeroSettingsType] || '#ffffff').startsWith('#')
                          ? String(settings[c.key as keyof HeroSettingsType])
                          : '#ffffff'
                      }
                      onChange={(e) =>
                        onUpdateHeroSetting(c.key as keyof HeroSettingsType, e.target.value as any)
                      }
                      className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-1">
                  Kelengkungan Sudut Tombol (Border Radius)
                </label>
                <select
                  value={settings.buttonRadius}
                  onChange={(e) => onUpdateHeroSetting('buttonRadius', e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800"
                >
                  <option value="0px">Kotak Tegas (0px)</option>
                  <option value="6px">Halus Standar (6px)</option>
                  <option value="12px">Membulat (12px)</option>
                  <option value="9999px">Kapsul (Full)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => onUpdateHeroField('settings', { ...defaultHeroSettings })}
                className="w-full py-2 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Reset Gaya Hero ke Bawaan</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
