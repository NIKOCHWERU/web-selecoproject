'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MediaLibraryItem } from './types';

interface MediaPickerModalProps {
  open: boolean;
  initialFilter?: 'all' | 'image' | 'video';
  title?: string;
  onClose: () => void;
  onSelect: (item: MediaLibraryItem) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaPickerModal({
  open,
  initialFilter = 'all',
  title = 'Perpustakaan Media',
  onClose,
  onSelect,
}: MediaPickerModalProps) {
  const [items, setItems] = useState<MediaLibraryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>(initialFilter);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<MediaLibraryItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFilterType(initialFilter);
  }, [initialFilter, open]);

  const fetchMedia = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/media', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems(data.items || []);
        if (!selectedItem && data.items?.length > 0) {
          const matching =
            initialFilter === 'all'
              ? data.items[0]
              : data.items.find((i: MediaLibraryItem) => i.type === initialFilter) || data.items[0];
          setSelectedItem(matching || null);
        }
      } else {
        setErrorMsg(data.error || 'Gagal memuat perpustakaan media.');
      }
    } catch {
      setErrorMsg('Kesalahan koneksi saat memuat media.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchMedia();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const uploadedItem: MediaLibraryItem = {
          id: `uploads:${data.filename}`,
          name: data.filename,
          url: data.localUrl || data.url,
          type: data.mediaType === 'video' ? 'video' : 'image',
          format: data.format || 'FILE',
          size: data.size || file.size,
          uploadedAt: data.uploadedAt || new Date().toISOString(),
          source: 'uploads',
        };
        setItems((prev) => [uploadedItem, ...prev]);
        setSelectedItem(uploadedItem);
        setFilterType(uploadedItem.type);
      } else {
        setErrorMsg(data.error || 'Gagal mengunggah file media.');
      }
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat mengunggah file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteItem = async (item: MediaLibraryItem) => {
    if (item.source === 'system') return;
    if (!confirm(`Hapus file "${item.name}" dari perpustakaan media?`)) return;

    try {
      const res = await fetch('/api/admin/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: item.name }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
        if (selectedItem?.id === item.id) {
          setSelectedItem(null);
        }
      } else {
        setErrorMsg(data.error || 'Gagal menghapus media.');
      }
    } catch {
      setErrorMsg('Kesalahan jaringan saat menghapus file.');
    }
  };

  const filteredItems = items.filter((item) => {
    if (filterType !== 'all' && item.type !== filterType) return false;
    if (searchQuery.trim() && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  const acceptTypes =
    initialFilter === 'video'
      ? 'video/mp4,video/webm,video/quicktime'
      : initialFilter === 'image'
      ? 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml'
      : 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml,video/mp4,video/webm,video/quicktime';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-5xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih media yang tersedia atau unggah gambar (maks. 5MB) dan video MP4/WebM (maks. 50MB).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Upload Toolbar */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                  filterType === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setFilterType('image')}
                className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  filterType === 'image' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Gambar</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterType('video')}
                className={`px-3 py-1.5 rounded-md font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  filterType === 'video' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Video</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama file..."
                className="h-8 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-blue-500 w-44 sm:w-56"
              />
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptTypes}
              onChange={handleUploadFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Mengunggah...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah File Baru</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mx-5 mt-3 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Main Split: Grid + Detail Preview */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1fr_280px] overflow-hidden">
          {/* Media Grid */}
          <div className="p-5 overflow-y-auto bg-white">
            {loading ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-500 gap-2 text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                <span>Memuat perpustakaan media...</span>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-500 gap-2 text-xs border border-dashed border-slate-200 rounded-xl">
                <ImageIcon className="w-8 h-8 text-slate-300" />
                <span>Belum ada media yang sesuai filter. Klik &quot;Unggah File Baru&quot;.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredItems.map((item) => {
                  const isSelected = selectedItem?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className={`group text-left rounded-lg border overflow-hidden transition-all cursor-pointer bg-slate-50 ${
                        isSelected
                          ? 'border-blue-600 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="aspect-video bg-slate-900 relative flex items-center justify-center overflow-hidden">
                        {item.type === 'video' ? (
                          <>
                            <video
                              src={item.url}
                              muted
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-semibold flex items-center gap-1">
                              <Film className="w-2.5 h-2.5" />
                              {item.format}
                            </span>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <div className="p-2 bg-white">
                        <p className="text-[11px] font-semibold text-slate-800 truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{formatBytes(item.size)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Media Preview Sidebar */}
          <div className="border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50 p-4 flex flex-col justify-between overflow-y-auto">
            {selectedItem ? (
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-800">Detail Media</div>
                <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-900 aspect-video flex items-center justify-center">
                  {selectedItem.type === 'video' ? (
                    <video
                      key={selectedItem.url}
                      src={selectedItem.url}
                      controls
                      muted
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={selectedItem.url}
                      alt={selectedItem.name}
                      className="w-full h-full object-contain bg-slate-100"
                    />
                  )}
                </div>

                <div className="space-y-1.5 text-xs bg-white p-3 rounded-lg border border-slate-200">
                  <div>
                    <span className="text-slate-500">Nama File:</span>
                    <p className="font-semibold text-slate-800 break-all">{selectedItem.name}</p>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Format:</span>
                    <span className="font-semibold text-slate-800">{selectedItem.format}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ukuran:</span>
                    <span className="font-semibold text-slate-800">{formatBytes(selectedItem.size)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Diunggah:</span>
                    <span className="font-semibold text-slate-800">
                      {new Date(selectedItem.uploadedAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                </div>

                {selectedItem.source === 'uploads' && (
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(selectedItem)}
                    className="w-full py-2 px-3 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus File Permanen</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-xs text-slate-500 my-auto text-center">
                Klik salah satu gambar atau video di sebelah kiri untuk melihat pratinjau.
              </div>
            )}

            <div className="pt-4 mt-4 border-t border-slate-200 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2 px-3 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!selectedItem}
                onClick={() => {
                  if (selectedItem) {
                    onSelect(selectedItem);
                    onClose();
                  }
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                Gunakan Media
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
