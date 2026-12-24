'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/admin-layout';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import { FileSpreadsheet } from 'lucide-react';
import SiteContentExcelModal from '@/components/admin/SiteContentExcelModal';
import AdminTour from '@/components/admin/AdminTour';
import type { Step } from 'react-joyride';

const HUB_TOUR_STEPS: Step[] = [
  {
    target: 'body',
    placement: 'center',
    title: 'Selamat Datang di Dashboard Admin SELECO',
    content:
      'Ini adalah pusat kendali website dan artikel SELECO. Mari ikuti panduan singkat seluruh fitur agar pengelolaan konten website mudah dilakukan tanpa perlu coding.',
  },
  {
    target: '[data-tour="admin-header-mode"]',
    title: 'Status Website (Mode Dev / Live)',
    content:
      'Gunakan tombol ini untuk mengganti status akses website: Mode Dev (pengunjung melihat halaman pemeliharaan) atau Live (Online untuk publik).',
  },
  {
    target: '[data-tour="hub-status-card"]',
    title: 'Ringkasan Status & Artikel',
    content:
      'Pantau status akses publik dan jumlah artikel yang sudah terbit maupun masih draft langsung dari kartu ringkasan di atas.',
  },
  {
    target: '[data-tour="hub-module-import-web"]',
    title: '1. Import & Export Isi Web (Excel)',
    content:
      'Untuk mengubah teks, gambar, video, kontak, maupun SEO website: buka Import Isi Web, download dulu template Excel-nya, edit kolom After di Excel, lalu import kembali file yang sudah Anda ubah.',
  },
  {
    target: '[data-tour="hub-popup-excel"]',
    title: 'Popup Cepat Export / Import',
    content:
      'Anda juga dapat langsung mengunduh template Excel, melihat pratinjau perubahan, atau menekan "Kembalikan Seperti Awal" dari popup cepat ini.',
  },
  {
    target: '[data-tour="hub-module-articles"]',
    title: '2. Dashboard Artikel & Portal Berita',
    content:
      'Kelola ratusan artikel regulasi & insight SELECO, import massal dari Excel/Google Docs, serta tulis artikel baru di menu ini.',
  },
  {
    target: '[data-tour="admin-sidebar-nav"]',
    title: 'Navigasi Cepat Semua Fitur',
    content:
      'Gunakan menu samping kiri untuk berpindah antara Dashboard Utama, Import Isi Web, Kelola Artikel, dan Kelola Pengguna kapan saja.',
  },
];

export default function AdminClient() {
  const [articleCount, setArticleCount] = useState<number>(0);
  const [publishedCount, setPublishedCount] = useState<number>(0);
  const [siteMode, setSiteMode] = useState<'maintenance' | 'live'>('maintenance');
  const [loading, setLoading] = useState<boolean>(true);
  const [excelModalOpen, setExcelModalOpen] = useState<boolean>(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [contentRes, articlesRes] = await Promise.all([
        fetch('/api/admin/content', { cache: 'no-store' }),
        fetch('/api/admin/articles', { cache: 'no-store' }),
      ]);

      if (contentRes.ok) {
        const data = await contentRes.json();
        if (data.content?.siteMode?.status) {
          setSiteMode(data.content.siteMode.status);
        }
      }

      if (articlesRes.ok) {
        const artData = await articlesRes.json();
        if (artData.articles) {
          setArticleCount(artData.articles.length);
          const pub = artData.articles.filter((a: any) => a.status === 'published').length;
          setPublishedCount(pub);
        }
      }
    } catch (e) {
      console.error('Failed to load stats:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout
      activeNav="hub"
      title="Dashboard Utama"
      breadcrumbTitle="Admin"
      breadcrumbHref="/admin"
      authNamespace="hub"
    >
      <PageContainer>
        {/* Header Heading with Actions */}
        <Heading
          title="Dashboard Utama"
          description="Pusat kendali pengaturan tampilan website dan publikasi artikel berita SELECO."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <AdminTour tourKey="hub" steps={HUB_TOUR_STEPS} triggerLabel="Panduan Dashboard" />
              <Button variant="outline" size="sm" asChild>
                <Link href="/" target="_blank">
                  <Icons.externalLink className="size-3.5 text-[#dfa82e] mr-1.5" />
                  <span>Lihat Web Publik</span>
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/admin/articles">
                  <Icons.add className="size-3.5 mr-1.5" />
                  <span>Tulis Artikel</span>
                </Link>
              </Button>
            </div>
          }
        />

        {/* METRIC CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" data-tour="hub-status-card">
          {/* Card 1: Site Status */}
          <Card>
            <CardHeader>
              <CardDescription>Status Akses Website</CardDescription>
              <CardTitle className="text-2xl font-bold tracking-tight">
                {siteMode === 'live' ? 'Live (Online)' : 'Mode Dev'}
              </CardTitle>
              <CardAction>
                <Badge variant={siteMode === 'live' ? 'success' : 'warning'}>
                  {siteMode === 'live' ? (
                    <>
                      <Icons.circleCheck className="size-3 mr-1" />
                      Live (Online)
                    </>
                  ) : (
                    <>
                      <Icons.clock className="size-3 mr-1" />
                      Mode Dev
                    </>
                  )}
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={`size-2 rounded-full ${siteMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <span>{siteMode === 'live' ? 'Web aktif diakses klien publik' : 'Hanya tim internal dengan sandi'}</span>
              </div>
            </CardFooter>
          </Card>

          {/* Card 2: Total Articles */}
          <Card>
            <CardHeader>
              <CardDescription>Total Publikasi Artikel</CardDescription>
              <CardTitle className="text-2xl font-bold tracking-tight tabular-nums">
                {articleCount}
              </CardTitle>
              <CardAction>
                <Badge variant="default">
                  <Icons.post className="size-3 mr-1" />
                  Insight Hub
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icons.check className="size-3 text-emerald-400" />
                <span>{publishedCount} terbit aktif, {articleCount - publishedCount} draft</span>
              </div>
            </CardFooter>
          </Card>

          {/* Card 3: Pilar Layanan */}
          <Card>
            <CardHeader>
              <CardDescription>Pilar Layanan Hukum</CardDescription>
              <CardTitle className="text-2xl font-bold tracking-tight tabular-nums">
                5 Layanan
              </CardTitle>
              <CardAction>
                <Badge variant="secondary">
                  <Icons.product className="size-3 mr-1" />
                  Legal Pillar
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icons.sparkles className="size-3 text-[#dfa82e]" />
                <span>Perizinan, Pajak, Imigrasi, Tanah, SDM</span>
              </div>
            </CardFooter>
          </Card>

          {/* Card 4: Visual Sections */}
          <Card>
            <CardHeader>
              <CardDescription>Visual Builder Section</CardDescription>
              <CardTitle className="text-2xl font-bold tracking-tight tabular-nums">
                7 Modul
              </CardTitle>
              <CardAction>
                <Badge variant="outline">
                  <Icons.forms className="size-3 mr-1" />
                  WYSIWYG
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icons.trendingUp className="size-3 text-emerald-400" />
                <span>Live editor teks, media &amp; layout</span>
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* TABS & MAIN MODULES */}
        <Tabs defaultValue="modules" className="space-y-4">
          <TabsList>
            <TabsTrigger value="modules">
              <Icons.dashboard className="size-3.5 mr-1.5" />
              Modul Utama
            </TabsTrigger>
            <TabsTrigger value="quick-access">
              <Icons.settings className="size-3.5 mr-1.5" />
              Pengaturan &amp; Akses
            </TabsTrigger>
          </TabsList>

          <TabsContent value="modules" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* MODUL 1: IMPORT & EXPORT ISI WEB (EXCEL) */}
              <Card data-tour="hub-module-import-web" className="flex flex-col justify-between hover:border-emerald-500/50 transition-all">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                      <FileSpreadsheet className="size-5" />
                    </div>
                    <Badge variant="success">Excel Sync</Badge>
                  </div>
                  <CardTitle className="text-xl">1. Import &amp; Export Isi Web</CardTitle>
                  <CardDescription>
                    Kelola seluruh teks, gambar, video, layanan, kontak, dan Title/SEO halaman website secara terpusat melalui file Excel standar SELECO.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5 space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Export template Excel 2 sheet dengan desain asli identik</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Import otomatis isi website dari kolom After (.xlsx)</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Pratinjau perubahan Before → After sebelum disimpan</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Tombol Undo 1-klik ke kondisi sebelum import terakhir</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-4 flex flex-col sm:flex-row gap-2">
                  <Button asChild className="flex-1">
                    <Link href="/admin/import-web" className="flex items-center justify-center gap-2">
                      <span>Buka Import Isi Web</span>
                      <Icons.arrowRight className="size-4" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    data-tour="hub-popup-excel"
                    variant="outline"
                    onClick={() => setExcelModalOpen(true)}
                    className="border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10"
                  >
                    <FileSpreadsheet className="size-4 mr-1.5" />
                    <span>Popup Cepat</span>
                  </Button>
                </CardFooter>
              </Card>

              {/* MODUL 2: DASHBOARD ARTIKEL */}
              <Card data-tour="hub-module-articles" className="flex flex-col justify-between hover:border-emerald-500/50 transition-all">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                      <Icons.post className="size-5" />
                    </div>
                    <Badge variant="success">Newsroom Editorial</Badge>
                  </div>
                  <CardTitle className="text-xl">2. Dashboard Artikel (Portal Berita)</CardTitle>
                  <CardDescription>
                    Pusat penulisan berita &amp; insight regulasi hukum SELECO. Dilengkapi Gutenberg block editor, pengaturan SEO, slug otomatis, kategori 5 pilar, dan manajemen draft.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="rounded-lg border border-border/60 bg-muted/30 p-3.5 space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Tabel berita lengkap dengan filter status &amp; pencarian</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Gutenberg Block Editor untuk heading, kutipan &amp; gambar</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Kategori 5 pilar: Perizinan, Pajak, Imigrasi, Pertanahan, SDM</span>
                    </div>
                    <div className="flex items-center gap-2 text-foreground font-medium">
                      <Icons.check className="size-3.5 text-emerald-400" />
                      <span>Kelola artikel unggulan (featured) di beranda</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-4">
                  <Button asChild variant="outline" className="w-full border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10">
                    <Link href="/admin/articles" className="flex items-center justify-center gap-2">
                      <span>Buka Dashboard Artikel</span>
                      <Icons.arrowRight className="size-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="quick-access">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Pengelolaan Akun &amp; Keamanan</CardTitle>
                <CardDescription>
                  Atur administrator yang memiliki izin mengedit website atau menulis artikel.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-2">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground">
                    <Icons.teams className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Kelola Pengguna Admin</p>
                    <p className="text-xs text-muted-foreground">
                      Ubah kata sandi admin, kelola akun tim editor internal SELECO.
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/admin/users">
                    <Icons.settings className="size-3.5 mr-1.5" />
                    <span>Buka Kelola Pengguna</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </PageContainer>

      <SiteContentExcelModal
        open={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        onApplied={(updated) => {
          if (updated?.siteMode?.status) {
            setSiteMode(updated.siteMode.status);
          }
          fetchStats();
        }}
      />
    </AdminLayout>
  );
}
