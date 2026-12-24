'use client';

import React from 'react';
import { FileSpreadsheet, X } from 'lucide-react';
import { SiteContent } from '@/data/defaultSiteContent';
import SiteContentExcelPanel from './SiteContentExcelPanel';
import AdminTour from './AdminTour';
import type { Step } from 'react-joyride';

const MODAL_EXCEL_TOUR_STEPS: Step[] = [
  {
    target: '[data-tour="excel-download-template"]',
    title: '1. Download Dulu Template Excel-nya',
    content:
      'Klik tombol ini untuk mengunduh template Excel berisi isi website sekarang di kolom Before. Edit perubahan Anda pada kolom After.',
  },
  {
    target: '[data-tour="excel-upload-file"]',
    title: '2. Import Excel yang Sudah Diedit',
    content:
      'Setelah file Excel selesai diedit, unggah di sini untuk mengecek pratinjau perubahan lalu simpan ke website.',
  },
  {
    target: '[data-tour="excel-reset-initial"]',
    title: '3. Kembalikan Seperti Awal',
    content:
      'Gunakan tombol ini kapan saja untuk memulihkan website ke desain awal sekarang.',
  },
];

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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden text-slate-900">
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

          <div className="flex items-center gap-2">
            <AdminTour
              tourKey="import_web_modal"
              steps={MODAL_EXCEL_TOUR_STEPS}
              autoStart={false}
              triggerLabel="Panduan"
              triggerClassName="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          <SiteContentExcelPanel variant="modal" onApplied={onApplied} />
        </div>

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
