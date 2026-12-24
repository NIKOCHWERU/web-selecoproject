'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
  Monitor,
  Redo2,
  Save,
  Send,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react';
import { DeviceMode, PAGE_LABELS, PreviewPageId, SaveStatus } from './types';

interface EditorToolbarProps {
  siteName: string;
  activePage: PreviewPageId;
  onChangePage: (page: PreviewPageId) => void;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isPreviewMode: boolean;
  onTogglePreview: () => void;
  deviceMode: DeviceMode;
  onChangeDevice: (mode: DeviceMode) => void;
  onOpenMediaLibrary: () => void;
  onOpenExcelModal: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  isSaving: boolean;
}

export default function EditorToolbar({
  siteName,
  activePage,
  onChangePage,
  saveStatus,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPreviewMode,
  onTogglePreview,
  deviceMode,
  onChangeDevice,
  onOpenMediaLibrary,
  onOpenExcelModal,
  onSaveDraft,
  onPublish,
  isSaving,
}: EditorToolbarProps) {
  const pageInfo = PAGE_LABELS[activePage];

  return (
    <header className="h-14 px-3 sm:px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 z-30">
      {/* Left: Back + Website Name + Page Name + Save Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors shrink-0"
          title="Kembali ke Dashboard Admin"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Dashboard</span>
        </Link>

        <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200 min-w-0">
          <div className="px-2 py-1 rounded-md bg-[#0a1420] flex items-center shrink-0">
            <img src="/logo-seleco.png" alt={siteName} className="h-4 w-auto object-contain" />
          </div>
          <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">{siteName}</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={activePage}
            onChange={(e) => onChangePage(e.target.value as PreviewPageId)}
            aria-label="Pilih Halaman"
            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {(Object.keys(PAGE_LABELS) as PreviewPageId[]).map((id) => (
              <option key={id} value={id}>
                Halaman: {PAGE_LABELS[id].label}
              </option>
            ))}
          </select>
        </div>

        {/* Save Status Indicator */}
        <div className="hidden lg:flex items-center gap-1.5 text-xs pl-1">
          {saveStatus === 'saving' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
              <Loader2 className="w-3 h-3 animate-spin" />
              Menyimpan...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3 h-3" />
              Tersimpan
            </span>
          )}
          {saveStatus === 'unsaved' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium">
              Belum disimpan
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium">
              <AlertCircle className="w-3 h-3" />
              Gagal menyimpan
            </span>
          )}
        </div>
      </div>

      {/* Center: Undo/Redo + Responsive Preview + Preview Toggle */}
      <div className="hidden md:flex items-center gap-1.5">
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Urungkan (Undo)"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Ulangi (Redo)"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => onChangeDevice('desktop')}
            title="Tampilan Desktop"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'desktop'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeDevice('tablet')}
            title="Tampilan Tablet"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'tablet'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeDevice('mobile')}
            title="Tampilan Mobile"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              deviceMode === 'mobile'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onTogglePreview}
          title={isPreviewMode ? 'Kembali ke Mode Edit' : 'Pratinjau Penuh'}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            isPreviewMode
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          {isPreviewMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{isPreviewMode ? 'Mode Edit' : 'Pratinjau'}</span>
        </button>
      </div>

      {/* Right: Media Library + Excel + Save Draft + Publish */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenExcelModal}
          title="Export & Import Konten Web (Excel)"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
          <span className="hidden xl:inline">Excel</span>
        </button>

        <button
          type="button"
          onClick={onOpenMediaLibrary}
          title="Perpustakaan Media"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden xl:inline">Media</span>
        </button>

        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 disabled:opacity-50 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5 text-slate-600" />
          <span>Simpan Draft</span>
        </button>

        <button
          type="button"
          onClick={onPublish}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Terbitkan</span>
        </button>

        <Link
          href={`${pageInfo.route}?preview=true`}
          target="_blank"
          title={`Buka ${pageInfo.label} di Tab Baru`}
          className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>
    </header>
  );
}
