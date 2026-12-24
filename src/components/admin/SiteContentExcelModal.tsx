'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { SiteContent } from '@/data/defaultSiteContent';

interface ExcelChangePreview {
  sheet: string;
  row: number;
  no: string;
  item: string;
  targetPath: string;
  before: string;
  after: string;
  type: 'text' | 'image' | 'article' | 'seo';
}

interface SiteContentExcelModalProps {
  open: boolean;
  onClose: () => void;
  onApplied?: (updatedContent: SiteContent) => void;
}

export default function SiteContentExcelModal({
  open,
  onClose,
  onApplied,
}: SiteContentExcelModalProps) {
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
      // Ignore background status error
    }
  };

  useEffect(() => {
    if (open) {
      setStatusMsg(null);
      refreshBackupStatus();
    }
  }, [open]);

  if (!open) return null;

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
        text: data.message || 'Konten website berhasil dikembalikan ke sebelum import terakhir.',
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

  const typeBadge = (type: ExcelChangePreview['type']) => {
    switch (type) {
      case 'seo':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'image':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'article':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Export &amp; Import Konten Website (Excel)
              </h2>
              <p className="text-xs text-slate-500">
                Kelola teks, gambar, &amp; SEO seluruh halaman melalui Microsoft Excel dengan desain tabel standar SELECO.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {statusMsg && (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-medium flex items-start gap-2.5 border ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : statusMsg.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-blue-50 border-blue-200 text-blue-800'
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

          {/* Export & Undo Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">1. Export Konten Web ke Excel</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unduh file Excel (.xlsx) dengan desain identik berisi sheet{' '}
                <strong>Konten &amp; Gambar Website</strong> dan{' '}
                <strong>Title &amp; SEO Halaman</strong>. Kolom <em>Before</em> otomatis terisi data live website saat ini.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => handleExport(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f2034] hover:bg-[#1a3352] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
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
                  disabled={isExporting}
                  onClick={() => handleExport(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <span>Isi Kolom After Juga</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">2. Import Data dari Excel</h3>
                </div>
                {backupInfo.hasBackup && (
                  <button
                    type="button"
                    disabled={isUndoing}
                    onClick={handleUndoImport}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold cursor-pointer"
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
              <p className="text-xs text-slate-600 leading-relaxed">
                Unggah file Excel yang sudah diisi pada kolom <strong>After</strong> (termasuk gambar URL atau gambar tertanam di sel After). Baris yang kolom After-nya kosong tidak akan diubah.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx"
                  onChange={(e) => handleSelectFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isPreviewing || isApplying}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-600 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isPreviewing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{selectedFile ? 'Pilih File Lain' : 'Pilih File Excel (.xlsx)'}</span>
                </button>
                {selectedFile && (
                  <span className="text-xs text-slate-600 truncate max-w-[190px]">
                    {selectedFile.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Preview Changes Table */}
          {isPreviewing && (
            <div className="py-8 flex flex-col items-center justify-center text-slate-500 text-xs gap-2 border border-dashed border-slate-300 rounded-xl">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Membaca sheet Konten &amp; SEO Halaman...</span>
            </div>
          )}

          {previewChanges && previewChanges.length > 0 && (
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-800">
                  Pratinjau Perubahan Terdeteksi ({previewChanges.length} item akan diperbarui)
                  {scanStats && (
                    <span className="font-normal text-slate-500 ml-2">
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
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isApplying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>Terapkan &amp; Simpan ke Website</span>
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {previewChanges.map((ch, idx) => (
                  <div
                    key={`${ch.sheet}-${ch.row}-${idx}`}
                    className="px-4 py-2.5 text-xs hover:bg-slate-50/80 grid grid-cols-12 gap-3 items-start"
                  >
                    <div className="col-span-12 sm:col-span-4 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] text-slate-400">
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
                      <p className="font-semibold text-slate-800">{ch.item}</p>
                      <p className="text-[10px] text-slate-400">{ch.sheet}</p>
                    </div>
                    <div className="col-span-12 sm:col-span-8 flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-600 line-clamp-3 break-words">
                        <span className="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">
                          Before
                        </span>
                        {ch.before}
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                      <div className="flex-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-emerald-950 line-clamp-3 break-words">
                        <span className="block text-[10px] font-bold text-emerald-700 uppercase mb-0.5">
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

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            Mendukung file <strong>Isi_Web_Seleco.xlsx</strong> dengan sheet{' '}
            <em>Konten &amp; Gambar Website</em> &amp; <em>Title &amp; SEO Halaman</em>.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
