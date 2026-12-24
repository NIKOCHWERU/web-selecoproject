'use client';

import React from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/admin-layout';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import SiteContentExcelPanel from '@/components/admin/SiteContentExcelPanel';
import AdminTour from '@/components/admin/AdminTour';
import type { Step } from 'react-joyride';

const IMPORT_WEB_TOUR_STEPS: Step[] = [
  {
    target: 'body',
    placement: 'center',
    title: 'Panduan Import & Export Isi Website',
    content:
      'Fitur ini memungkinkan Anda mengubah seluruh teks, gambar, video, layanan, kontak, hingga Title & SEO website lewat Microsoft Excel tanpa menyentuh kode.',
  },
  {
    target: '[data-tour="excel-download-template"]',
    title: 'Langkah 1: Download Dulu Template Excel-nya',
    content:
      'WAJIB unduh dulu template Excel standar di sini. Kolom Before sudah otomatis berisi data website aktif saat ini, dan kolom After siap Anda isi dengan perubahan baru.',
  },
  {
    target: '[data-tour="excel-download-full"]',
    title: 'Opsi Tambahan: Isi Kolom After Juga',
    content:
      'Klik tombol ini jika Anda ingin kolom After langsung terisi teks yang ada saat ini agar lebih mudah mengedit sebagian kalimat.',
  },
  {
    target: '[data-tour="excel-upload-file"]',
    title: 'Langkah 2: Import File Excel yang Sudah Diedit',
    content:
      'Setelah selesai mengedit kolom After di Excel, pilih file .xlsx di sini. Sistem akan menampilkan pratinjau Before → After lebih dulu sebelum diterapkan ke website.',
  },
  {
    target: '[data-tour="excel-reset-initial"]',
    title: 'Langkah 3: Kembalikan Seperti Awal',
    content:
      'Jika ingin mengembalikan seluruh konten & tampilan website kembali ke desain awal sekarang, cukup klik tombol Kembalikan Seperti Awal ini.',
  },
];

export default function ImportWebPage() {
  return (
    <AdminLayout
      activeNav="editor"
      title="Import Isi Web"
      breadcrumbTitle="Import Isi Web"
      breadcrumbHref="/admin/import-web"
      authNamespace="editor"
    >
      <PageContainer>
        <Heading
          title="Import & Export Isi Website (Excel)"
          description="Kelola seluruh konten teks, gambar, video, dan SEO website melalui file Excel standar SELECO."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <AdminTour
                tourKey="import_web"
                steps={IMPORT_WEB_TOUR_STEPS}
                triggerLabel="Panduan Import Web"
              />
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin">
                  <Icons.chevronLeft className="size-3.5 mr-1" />
                  <span>Dashboard</span>
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/?preview=true" target="_blank">
                  <Icons.externalLink className="size-3.5 text-[#dfa82e] mr-1.5" />
                  <span>Lihat Website</span>
                </Link>
              </Button>
            </div>
          }
        />

        <SiteContentExcelPanel variant="page" />
      </PageContainer>
    </AdminLayout>
  );
}
