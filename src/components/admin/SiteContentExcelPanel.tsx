'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { SiteContent } from '@/data/defaultSiteContent';

export interface ExcelChangePreview {
  sheet: string;
  row: number;
  no: string;
  item: string;
  targetPath: string;
  before: string;
  after: string;
  type: 'text' | 'image' | 'article' | 'seo';
}

interface SiteContentExcelPanelProps {
  variant?: 'page' | 'modal';
  onApplied?: (updatedContent: SiteContent) => void;
}

export default function SiteContentExcelPanel({
  variant = 'page',
  onApplied,
}: SiteContentExcelPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewChanges, setPreviewChanges] = useState<ExcelChangePreview[] | null>(null);
  const [scanStats, setScanStats] = useState<{
    totalRowsScanned: number;
    skippedUnchanged: number;
    articlesModified: boolean;
  } | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const [backupInfo, setBackupInfo] = useState<{
    hasBackup: boolean;
    timestamp?: string | null;
    changeCount?: number;
  }>({ hasBackup: false });

  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const refreshBackupStatus = async () => {
    try {
      const res = await fetch('/api/admin/content/excel?backupStatus=true', {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setBackupInfo({
          hasBackup: Boolean(data.hasBackup),
          timestamp: data.backupTimestamp,
          changeCount: data.backupChangeCount,
        });
      }
    } catch {
      // Ignore background status check failure
    }
  };

  useEffect(() => {
    refreshBackupStatus();
  }, []);

  const handleExport = async (prefillAfter: boolean) => {
    setIsExporting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/admin/content/excel${prefillAfter ? '?prefill=after' : ''}`,
        { cache: 'no-store' }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal mengunduh file Excel.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const dateTag = new Date().toISOString().split('T')[0];
      a.download = `Isi_Web_SELECO_${dateTag}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setStatusMsg({
        type: 'success',
        text: prefillAfter
          ? 'File Excel lengkap berhasil diunduh. Ubah kolom After lalu unggah kembali di sini.'
          : 'Template Excel berhasil diunduh (kolom Before berisi data website aktif saat ini).',
      });
    } catch (error: any) {
      setStatusMsg({
        type: 'error',
        text: error.message || 'Terjadi kesalahan saat mengekspor Excel.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectFile = async (file: File | null) => {
    if (!file) return;
    setSelectedFile(file);
    setPreviewChanges(null);
    setScanStats(null);
    setStatusMsg(null);
    setIsPreviewing(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', 'preview');

      const res = await fetch('/api/admin/content/excel', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal membaca file Excel.');
      }

      setPreviewChanges(data.changes || []);
      setScanStats({
        totalRowsScanned: data.totalRowsScanned || 0,
        skippedUnchanged: data.skippedUnchanged || 0,
        articlesModified: Boolean(data.articlesModified),
      });

      if ((data.changes || []).length === 0) {
        setStatusMsg({
          type: 'info',
          text: 'File terbaca, namun tidak ada perbedaan di kolom After dibanding isi website saat ini.',
        });
      }
    } catch (error: any) {
      setStatusMsg({
        type: 'error',
        text: error.message || 'Gagal memproses pratinjau file Excel.',
      });
      setSelectedFile(null);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleApplyImport = async () => {
    if (!selectedFile) return;
    setIsApplying(true);
    setStatusMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('mode', 'apply');

      const res = await fetch('/api/admin/content/excel', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menerapkan perubahan dari Excel.');
      }

      setStatusMsg({
        type: 'success',
        text:
          data.message ||
          `Berhasil memperbarui ${(data.changes || []).length} bagian konten website.`,
      });
      setPreviewChanges(null);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      setBackupInfo({
        hasBackup: Boolean(data.hasBackup),
        timestamp: data.backupTimestamp,
        changeCount: data.backupChangeCount,
      });

      if (data.content && onApplied) {
        onApplied(data.content);
      }
    } catch (error: any) {
      setStatusMsg({
        type: 'error',
        text: error.message || 'Terjadi kesalahan saat menyimpan ke website.',
      });
    } finally {
      setIsApplying(false);
    }
  };

  const handleUndoImport = async () => {
    setIsUndoing(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/content/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'undo' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mengembalikan data sebelumnya.');
      }

      setStatusMsg({
        type: 'success',
        text: data.message || 'Konten website berhasil dikembalikan ke sebelum perubahan terakhir.',
      });
      setBackupInfo({ hasBackup: false });

      if (data.content && onApplied) {
        onApplied(data.content);
      }
    } catch (error: any) {
      setStatusMsg({
        type: 'error',
        text: error.message || 'Gagal menjalankan undo.',
      });
    } finally {
      setIsUndoing(false);
    }
  };

  const handleResetToInitial = async () => {
    if (
      !window.confirm(
        'Kembalikan seluruh teks, gambar, kontak, dan SEO website ke desain awal sekarang? Perubahan sebelumnya masih bisa dibatalkan dengan tombol Undo.'
      )
    ) {
      return;
    }
    setIsResetting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/content/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resetToInitial' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mengembalikan ke tampilan awal.');
      }

      setStatusMsg({
        type: 'success',
        text:
          data.message ||
          'Seluruh isi website berhasil dikembalikan seperti desain awal!',
      });
      setPreviewChanges(null);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setBackupInfo({
        hasBackup: Boolean(data.hasBackup),
        timestamp: data.backupTimestamp,
        changeCount: data.backupChangeCount,
      });

      if (data.content && onApplied) {
        onApplied(data.content);
      }
    } catch (error: any) {
      setStatusMsg({
        type: 'error',
        text: error.message || 'Gagal mengembalikan website seperti awal.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const isLight = variant === 'modal';

  const typeBadge = (type: ExcelChangePreview['type']) => {
    switch (type) {
      case 'seo':
        return isLight
          ? 'bg-purple-50 text-purple-700 border-purple-200'
          : 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      case 'image':
        return isLight
          ? 'bg-blue-50 text-blue-700 border-blue-200'
          : 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'article':
        return isLight
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      default:
        return isLight
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    }
  };

  return (
    <div className="space-y-5">
      {statusMsg && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-medium flex items-start gap-2.5 border ${
            statusMsg.type === 'success'
              ? isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : statusMsg.type === 'error'
              ? isLight
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : isLight
              ? 'bg-blue-50 border-blue-200 text-blue-800'
              : 'bg-blue-500/10 border-blue-500/30 text-blue-300'
          }`}
        >
          {statusMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Two main action cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className={`rounded-xl border p-5 space-y-3 ${
            isLight ? 'border-slate-200 bg-slate-50/70' : 'border-border bg-card'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                isLight ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-foreground'}`}>
                1. Export Konten Web ke Excel
              </h3>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
                Format identik 2 sheet: Konten &amp; Gambar Website + Title &amp; SEO Halaman
              </p>
            </div>
          </div>

          <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-muted-foreground'}`}>
            Unduh file Excel (.xlsx) dengan desain standar SELECO. Kolom{' '}
            <strong>Before</strong> otomatis berisi seluruh teks, gambar, kontak, dan SEO website saat ini.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              data-tour="excel-download-template"
              disabled={isExporting}
              onClick={() => handleExport(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#dfa82e] hover:brightness-105 text-[#0a1420] text-xs font-bold disabled:opacity-50 cursor-pointer transition-all"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Download Excel (After Kosong)</span>
            </button>
            <button
              type="button"
              data-tour="excel-download-full"
              disabled={isExporting}
              onClick={() => handleExport(true)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                  : 'border-border bg-muted/40 hover:bg-muted text-foreground'
              }`}
            >
              <span>Isi Kolom After Juga</span>
            </button>
          </div>
        </div>

        <div
          className={`rounded-xl border p-5 space-y-3 ${
            isLight ? 'border-slate-200 bg-slate-50/70' : 'border-border bg-card'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isLight ? 'bg-blue-100 text-blue-700' : 'bg-blue-500/15 text-blue-400'
                }`}
              >
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-foreground'}`}>
                  2. Import Data dari Excel
                </h3>
                <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
                  Otomatis memperbarui isi website dari kolom After
                </p>
              </div>
            </div>

            {backupInfo.hasBackup && (
              <button
                type="button"
                disabled={isUndoing}
                onClick={handleUndoImport}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                  isLight
                    ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800'
                    : 'border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300'
                }`}
                title="Kembalikan konten sebelum import Excel terakhir"
              >
                {isUndoing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RotateCcw className="w-3 h-3" />
                )}
                <span>Undo Import Terakhir</span>
              </button>
            )}
          </div>

          <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-muted-foreground'}`}>
            Unggah file Excel yang sudah diisi pada kolom <strong>After</strong> (mendukung teks, URL media, maupun gambar langsung di sel After). Baris dengan kolom After kosong tidak akan diubah.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              data-tour="excel-upload-file"
              disabled={isPreviewing || isApplying || isResetting}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isPreviewing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>{selectedFile ? 'Pilih File Excel Lain' : 'Pilih File Excel (.xlsx)'}</span>
            </button>

            <button
              type="button"
              data-tour="excel-reset-initial"
              disabled={isResetting || isApplying || isPreviewing}
              onClick={handleResetToInitial}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold disabled:opacity-50 cursor-pointer ${
                isLight
                  ? 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
                  : 'border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300'
              }`}
              title="Kembalikan seluruh konten website ke desain awal sekarang"
            >
              {isResetting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <History className="w-3.5 h-3.5" />
              )}
              <span>Kembalikan Seperti Awal</span>
            </button>

            {selectedFile && (
              <span className={`text-xs truncate max-w-[200px] ${isLight ? 'text-slate-600' : 'text-muted-foreground'}`}>
                {selectedFile.name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Preview loading */}
      {isPreviewing && (
        <div
          className={`py-10 flex flex-col items-center justify-center text-xs gap-2 border border-dashed rounded-xl ${
            isLight ? 'border-slate-300 text-slate-500' : 'border-border text-muted-foreground'
          }`}
        >
          <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
          <span>Membaca sheet Konten &amp; Gambar Website dan Title &amp; SEO Halaman...</span>
        </div>
      )}

      {/* Preview Table */}
      {previewChanges && previewChanges.length > 0 && (
        <div
          className={`rounded-xl border overflow-hidden ${
            isLight ? 'border-slate-200 bg-white' : 'border-border bg-card'
          }`}
        >
          <div
            className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-muted/30 border-border'
            }`}
          >
            <div className={`text-xs font-bold ${isLight ? 'text-slate-800' : 'text-foreground'}`}>
              Pratinjau Perubahan Terdeteksi ({previewChanges.length} item akan diperbarui)
              {scanStats && (
                <span className={`font-normal ml-2 ${isLight ? 'text-slate-500' : 'text-muted-foreground'}`}>
                  · {scanStats.totalRowsScanned} baris dipindai
                  {scanStats.skippedUnchanged > 0
                    ? ` · ${scanStats.skippedUnchanged} sudah sama`
                    : ''}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={isApplying}
              onClick={handleApplyImport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isApplying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>Terapkan &amp; Simpan ke Website</span>
            </button>
          </div>

          <div
            className={`${variant === 'page' ? 'max-h-[540px]' : 'max-h-72'} overflow-y-auto divide-y ${
              isLight ? 'divide-slate-100' : 'divide-border/60'
            }`}
          >
            {previewChanges.map((ch, idx) => (
              <div
                key={`${ch.sheet}-${ch.row}-${idx}`}
                className={`px-4 py-3 text-xs grid grid-cols-12 gap-3 items-start ${
                  isLight ? 'hover:bg-slate-50/80' : 'hover:bg-muted/20'
                }`}
              >
                <div className="col-span-12 sm:col-span-4 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`font-mono text-[10px] ${isLight ? 'text-slate-400' : 'text-muted-foreground'}`}>
                      #{ch.no || ch.row}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold uppercase ${typeBadge(
                        ch.type
                      )}`}
                    >
                      {ch.type}
                    </span>
                  </div>
                  <p className={`font-semibold ${isLight ? 'text-slate-800' : 'text-foreground'}`}>
                    {ch.item}
                  </p>
                  <p className={`text-[10px] ${isLight ? 'text-slate-400' : 'text-muted-foreground'}`}>
                    {ch.sheet}
                  </p>
                </div>
                <div className="col-span-12 sm:col-span-8 flex flex-col sm:flex-row sm:items-center gap-2">
                  <div
                    className={`flex-1 rounded-lg px-2.5 py-1.5 line-clamp-3 break-words ${
                      isLight ? 'bg-slate-100 text-slate-600' : 'bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase opacity-70 mb-0.5">
                      Before
                    </span>
                    {ch.before}
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 hidden sm:block ${isLight ? 'text-slate-400' : 'text-muted-foreground'}`} />
                  <div
                    className={`flex-1 rounded-lg border px-2.5 py-1.5 line-clamp-3 break-words ${
                      isLight
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    }`}
                  >
                    <span className="block text-[10px] font-bold text-emerald-500 uppercase mb-0.5">
                      After
                    </span>
                    {ch.after}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
