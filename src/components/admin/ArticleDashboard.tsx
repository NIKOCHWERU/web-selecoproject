'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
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
import { Input } from '@/components/ui/input';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/icons';
import { Article } from '@/types/article';
import GutenbergEditor from './GutenbergEditor';
import {
  ImportedArticleRow,
  parseHtmlTableToTsv,
  parseSpreadsheetRows,
} from '@/lib/articleImportParser';
import { compressImageToDataUrl } from '@/lib/imageUtils';
import {
  FileSpreadsheet,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Link2,
  Download,
  Undo2,
  Save,
  Eye,
} from 'lucide-react';
import AdminTour from '@/components/admin/AdminTour';
import type { Step } from 'react-joyride';

const ARTICLES_TOUR_STEPS: Step[] = [
  {
    target: 'body',
    placement: 'center',
    title: 'Panduan Dashboard Artikel & Portal Berita',
    content:
      'Di halaman ini Anda dapat menulis artikel baru, melakukan import massal dari Excel & Google Docs, mengekspor data artikel ke Excel, serta mengatur status terbit.',
  },
  {
    target: '[data-tour="articles-export-excel"]',
    title: 'Export Excel Artikel',
    content:
      'Unduh seluruh artikel yang ada ke dalam format Excel (.xlsx) untuk cadangan atau pengeditan.',
  },
  {
    target: '[data-tour="articles-import-excel"]',
    title: 'Import Excel / Tabel & Google Docs',
    content:
      'Unggah file Excel atau tempel tabel beserta link Google Docs untuk mengimpor artikel secara otomatis lengkap dengan isi & gambar sampul.',
  },
  {
    target: '[data-tour="articles-create-new"]',
    title: 'Tulis Artikel Baru',
    content:
      'Buka editor blok Gutenberg untuk menulis satu artikel secara manual lengkap dengan pengaturan SEO.',
  },
  {
    target: '[data-tour="articles-filter-bar"]',
    title: 'Cari, Filter Kategori & Status',
    content:
      'Gunakan kotak pencarian, filter kategori 5 pilar, status Terbit/Draft, serta pengubah tampilan Tabel atau Grid kartu.',
  },
];

export default function ArticleDashboard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Editor mode state
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Import modal state
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importTab, setImportTab] = useState<'bulk' | 'single'>('bulk');
  const [rawImportText, setRawImportText] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ImportedArticleRow[]>([]);
  const [importStatus, setImportStatus] = useState<'published' | 'draft'>('published');
  const [fetchGoogleDocs, setFetchGoogleDocs] = useState<boolean>(true);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [isUploadingExcel, setIsUploadingExcel] = useState<boolean>(false);
  const [isCommittingImport, setIsCommittingImport] = useState<boolean>(false);
  const [isUndoingImport, setIsUndoingImport] = useState<boolean>(false);
  const [canUndoImport, setCanUndoImport] = useState<{ canUndo: boolean; importedCount?: number }>({ canUndo: false });
  const [importResults, setImportResults] = useState<any[] | null>(null);
  const [stagedArticles, setStagedArticles] = useState<Article[] | null>(null);
  const [expandedStageIdx, setExpandedStageIdx] = useState<number | null>(null);
  const [importProgress, setImportProgress] = useState<{
    done: number;
    total: number;
    phase: 'fetch' | 'save';
  } | null>(null);
  const importAbortRef = useRef<AbortController | null>(null);
  const [singleForm, setSingleForm] = useState<ImportedArticleRow>({
    no: '1',
    targetPemasaran: '',
    bidang: 'Pertanahan',
    berwenang: 'Seleco Project',
    jasaDitawarkan: '',
    artikelTitle: '',
    artikelUrl: '',
    gambar: '',
    artikelBody: '',
  });

  const fetchArticles = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/articles', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.articles) {
          setArticles(data.articles);
        }
      }
    } catch (err) {
      console.error('Failed to load articles:', err);
    } finally {
      setLoading(false);
    }
  };

  const checkUndoStatus = async () => {
    try {
      const res = await fetch('/api/admin/articles/import/undo', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCanUndoImport({ canUndo: Boolean(data.canUndo), importedCount: data.importedCount });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchArticles();
    checkUndoStatus();
  }, []);

  const triggerToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleCreateNew = () => {
    setCurrentArticle(null);
    setIsEditing(true);
  };

  const handleEditArticle = (article: Article) => {
    setCurrentArticle(article);
    setIsEditing(true);
  };

  const handleDeleteArticle = async (id: string, title: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus artikel "${title}"?`)) return;

    try {
      const res = await fetch(`/api/admin/articles?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setArticles((prev) => prev.filter((a) => a.id !== id));
        triggerToast('Artikel berhasil dihapus!');
      } else {
        triggerToast(data.error || 'Gagal menghapus artikel', 'error');
      }
    } catch (err) {
      triggerToast('Terjadi kesalahan jaringan', 'error');
    }
  };

  const handleSaveArticle = async (savedArticle: Article) => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article: savedArticle }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        triggerToast('Artikel berhasil disimpan!');
        setIsEditing(false);
        fetchArticles();
      } else {
        triggerToast(data.error || 'Gagal menyimpan artikel', 'error');
      }
    } catch (err) {
      triggerToast('Terjadi kesalahan saat menyimpan artikel', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (article: Article) => {
    const newStatus = article.status === 'published' ? 'draft' : 'published';
    const updated: Article = { ...article, status: newStatus, updatedAt: new Date().toISOString() };
    await handleSaveArticle(updated);
  };

  const handleToggleFeatured = async (article: Article) => {
    const updated: Article = { ...article, featured: !article.featured, updatedAt: new Date().toISOString() };
    await handleSaveArticle(updated);
  };

  const handleRawImportChange = (val: string) => {
    setRawImportText(val);
    setImportResults(null);
    setStagedArticles(null);
    setParsedRows(parseSpreadsheetRows(val));
  };

  const handlePasteSpreadsheet = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData?.getData('text/html');
    if (html) {
      const tsv = parseHtmlTableToTsv(html);
      if (tsv) {
        e.preventDefault();
        handleRawImportChange(tsv);
      }
    }
  };

  const handleUploadSpreadsheetFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (ext === 'xlsx' || ext === 'xls') {
      setIsUploadingExcel(true);
      setImportResults(null);
      setStagedArticles(null);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/admin/articles/excel', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data.success && Array.isArray(data.rows)) {
          setParsedRows(data.rows);
          setRawImportText(
            data.rows
              .map((r: ImportedArticleRow) =>
                [
                  r.no || '',
                  r.targetPemasaran,
                  r.bidang,
                  r.berwenang,
                  r.jasaDitawarkan,
                  r.artikelUrl ? `[${r.artikelTitle}](${r.artikelUrl})` : r.artikelTitle,
                  r.gambar || '',
                ].join('\t')
              )
              .join('\n')
          );
          triggerToast(data.message || `${data.rows.length} baris Excel berhasil dibaca!`);
        } else {
          triggerToast(data.error || 'Gagal membaca file Excel', 'error');
        }
      } catch {
        triggerToast('Terjadi kesalahan saat membaca file Excel.', 'error');
      } finally {
        setIsUploadingExcel(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      handleRawImportChange(content);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadTemplateExcel = () => {
    window.location.href = '/api/admin/articles/excel?mode=template';
  };

  const handleExportExcel = () => {
    window.location.href = '/api/admin/articles/excel?mode=export';
  };

  const handleUploadSingleCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1400, 1400, 0.84);
      setSingleForm((prev) => ({ ...prev, gambar: dataUrl }));
    } catch {
      triggerToast('Gagal memproses file gambar.', 'error');
    }
    e.target.value = '';
  };

  // Tahap 1: Proses & Ambil Isi Google Docs per batch kecil agar tidak timeout (dryRun = true)
  const handleRunImportPreview = async () => {
    const rowsToImport =
      importTab === 'bulk'
        ? parsedRows
        : singleForm.artikelTitle.trim() || singleForm.artikelUrl?.trim() || singleForm.artikelBody?.trim()
        ? [singleForm]
        : [];

    if (rowsToImport.length === 0) {
      triggerToast('Isi, tempel tabel, atau upload file Excel minimal 1 baris artikel terlebih dahulu.', 'error');
      return;
    }

    const controller = new AbortController();
    importAbortRef.current = controller;

    setIsImporting(true);
    setImportResults([]);
    setStagedArticles(null);
    setImportProgress({ done: 0, total: rowsToImport.length, phase: 'fetch' });

    const CHUNK_SIZE = 15;
    const allResults: any[] = [];
    const allStaged: Article[] = [];
    let wasAborted = false;

    try {
      for (let start = 0; start < rowsToImport.length; start += CHUNK_SIZE) {
        if (controller.signal.aborted) {
          wasAborted = true;
          break;
        }
        const chunk = rowsToImport.slice(start, start + CHUNK_SIZE);
        const res = await fetch('/api/admin/articles/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            rows: chunk,
            status: importStatus,
            fetchGoogleDocs,
            dryRun: true,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || `Gagal memproses batch baris ${start + 1}-${start + chunk.length}`);
        }

        const chunkResults = data.results || [];
        allResults.push(...chunkResults);
        const chunkValid = chunkResults.filter((r: any) => r.article).map((r: any) => r.article as Article);
        allStaged.push(...chunkValid);

        setImportResults([...allResults]);
        setImportProgress({
          done: Math.min(start + chunk.length, rowsToImport.length),
          total: rowsToImport.length,
          phase: 'fetch',
        });
      }

      if (allStaged.length > 0) {
        setStagedArticles(allStaged);
        triggerToast(
          wasAborted
            ? `Proses dihentikan: ${allStaged.length} artikel sudah diproses dan siap ditinjau.`
            : `${allStaged.length} artikel siap ditinjau. Klik "Simpan Semua Perubahan" untuk menyimpan.`
        );
      } else {
        setImportResults(null);
        triggerToast('Tidak ada artikel yang berhasil diproses.', 'error');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        if (allStaged.length > 0) {
          setStagedArticles(allStaged);
          triggerToast(`Proses dihentikan: ${allStaged.length} artikel sudah siap ditinjau.`);
        } else {
          setImportResults(null);
          triggerToast('Proses import dibatalkan.');
        }
      } else {
        if (allStaged.length > 0) {
          setStagedArticles(allStaged);
        }
        triggerToast(err?.message || 'Terjadi kesalahan saat memproses import.', 'error');
      }
    } finally {
      importAbortRef.current = null;
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  // Tahap 2: Simpan Semua Perubahan ke database secara bertahap (dengan 1 backup untuk Undo)
  const handleCommitStagedImport = async () => {
    if (!stagedArticles || stagedArticles.length === 0) return;
    setIsCommittingImport(true);
    setImportProgress({ done: 0, total: stagedArticles.length, phase: 'save' });

    const SAVE_CHUNK_SIZE = 50;
    let totalSaved = 0;

    try {
      for (let start = 0; start < stagedArticles.length; start += SAVE_CHUNK_SIZE) {
        const chunk = stagedArticles.slice(start, start + SAVE_CHUNK_SIZE);
        const res = await fetch('/api/admin/articles/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            articles: chunk,
            status: importStatus,
            dryRun: false,
            skipBackup: start > 0,
            totalCount: stagedArticles.length,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Gagal menyimpan hasil import');
        }
        totalSaved += data.importedCount || chunk.length;
        setImportProgress({
          done: Math.min(start + chunk.length, stagedArticles.length),
          total: stagedArticles.length,
          phase: 'save',
        });
      }

      triggerToast(`${totalSaved} artikel berhasil disimpan!`);
      setStagedArticles(null);
      setImportResults(null);
      setShowImportModal(false);
      await fetchArticles();
      await checkUndoStatus();
    } catch (err: any) {
      triggerToast(err?.message || 'Terjadi kesalahan jaringan saat menyimpan.', 'error');
    } finally {
      setIsCommittingImport(false);
      setImportProgress(null);
    }
  };

  // Undo Import Terakhir
  const handleUndoLastImport = async () => {
    if (!confirm('Batalkan hasil import terakhir dan kembalikan daftar artikel seperti sebelumnya?')) return;
    setIsUndoingImport(true);
    try {
      const res = await fetch('/api/admin/articles/import/undo', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        triggerToast(data.message || 'Import terakhir berhasil dibatalkan!');
        setCanUndoImport({ canUndo: false });
        fetchArticles();
      } else {
        triggerToast(data.error || 'Gagal membatalkan import', 'error');
      }
    } catch {
      triggerToast('Terjadi kesalahan jaringan saat undo import.', 'error');
    } finally {
      setIsUndoingImport(false);
    }
  };

  // If in Gutenberg editor mode
  if (isEditing) {
    return (
      <div className="h-full flex flex-col bg-background">
        <GutenbergEditor
          initialArticle={currentArticle}
          onSave={handleSaveArticle}
          onCancel={() => setIsEditing(false)}
          isSaving={isSaving}
        />
      </div>
    );
  }

  const filteredArticles = articles.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.tags && item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const totalPublished = articles.filter((a) => a.status === 'published').length;
  const totalDraft = articles.filter((a) => a.status === 'draft').length;
  const totalFeatured = articles.filter((a) => a.featured).length;
  const uniqueCategories = Array.from(new Set(articles.map((a) => a.category).filter(Boolean)));

  return (
    <PageContainer>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-[9999] flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold shadow-2xl border ${
            toastMessage.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300'
              : 'bg-rose-950/90 border-rose-500/50 text-rose-300'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <Icons.circleCheck className="size-4" />
          ) : (
            <Icons.alertCircle className="size-4" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header Heading with New Article Action */}
      <Heading
        title="Dashboard Artikel &amp; Publikasi"
        description="Kelola artikel regulasi, import/export Excel (.xlsx), dan ambil isi artikel langsung dari Google Docs."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <AdminTour
              tourKey="articles"
              steps={ARTICLES_TOUR_STEPS}
              triggerLabel="Panduan Artikel"
            />
            {canUndoImport.canUndo && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleUndoLastImport}
                disabled={isUndoingImport}
                className="border-amber-500/50 text-amber-300 hover:bg-amber-500/10"
              >
                <Undo2 className="size-4 mr-1.5" />
                <span>{isUndoingImport ? 'Membatalkan...' : 'Undo Import Terakhir'}</span>
              </Button>
            )}
            <Button
              data-tour="articles-export-excel"
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
            >
              <Download className="size-4 mr-1.5 text-emerald-400" />
              <span>Export Excel (.xlsx)</span>
            </Button>
            <Button
              data-tour="articles-import-excel"
              variant="outline"
              size="sm"
              onClick={() => {
                setImportResults(null);
                setStagedArticles(null);
                setExpandedStageIdx(null);
                setShowImportModal(true);
              }}
            >
              <FileSpreadsheet className="size-4 mr-1.5 text-[#dfa82e]" />
              <span>Import Excel / Tabel</span>
            </Button>
            <Button data-tour="articles-create-new" onClick={handleCreateNew} size="sm">
              <Icons.add className="size-4 mr-1.5" />
              <span>Tulis Artikel Baru</span>
            </Button>
          </div>
        }
      />

      {canUndoImport.canUndo && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-amber-200">
            Tersedia titik pemulihan dari <strong>Import Terakhir</strong> ({canUndoImport.importedCount || 0} artikel). Jika ada kesalahan, Anda bisa mengembalikan data sebelumnya.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleUndoLastImport}
            disabled={isUndoingImport}
            className="h-7 border-amber-500/50 text-amber-300 hover:bg-amber-500/15"
          >
            <Undo2 className="size-3.5 mr-1" />
            <span>Undo Import</span>
          </Button>
        </div>
      )}

      {/* METRIC CARDS (Shadcn UI Dashboard format) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Total */}
        <Card>
          <CardHeader>
            <CardDescription>Total Seluruh Artikel</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight tabular-nums">
              {articles.length}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <Icons.post className="size-3 mr-1 text-[#dfa82e]" />
                Articles
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter>
            <span className="text-xs text-muted-foreground">Seluruh naskah terdaftar di database</span>
          </CardFooter>
        </Card>

        {/* Metric 2: Published */}
        <Card>
          <CardHeader>
            <CardDescription>Artikel Terbit (Online)</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight tabular-nums text-emerald-400">
              {totalPublished}
            </CardTitle>
            <CardAction>
              <Badge variant="success">
                <Icons.circleCheck className="size-3 mr-1" />
                Online
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter>
            <span className="text-xs text-muted-foreground">Dapat dibaca oleh publik &amp; terindeks Google</span>
          </CardFooter>
        </Card>

        {/* Metric 3: Draft */}
        <Card>
          <CardHeader>
            <CardDescription>Naskah Dalam Draft</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight tabular-nums text-amber-400">
              {totalDraft}
            </CardTitle>
            <CardAction>
              <Badge variant="warning">
                <Icons.clock className="size-3 mr-1" />
                Draft
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter>
            <span className="text-xs text-muted-foreground">Menunggu peninjauan &amp; jadwal rilis redaksi</span>
          </CardFooter>
        </Card>

        {/* Metric 4: Featured */}
        <Card>
          <CardHeader>
            <CardDescription>Pilihan Redaksi (Featured)</CardDescription>
            <CardTitle className="text-2xl font-bold tracking-tight tabular-nums text-[#dfa82e]">
              {totalFeatured}
            </CardTitle>
            <CardAction>
              <Badge variant="default">
                <Icons.exclusive className="size-3 mr-1 fill-current" />
                Featured
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter>
            <span className="text-xs text-muted-foreground">Ditampilkan di highlight beranda web</span>
          </CardFooter>
        </Card>
      </div>

      {/* FILTER & TOOLBAR (Matching next-shadcn-dashboard-starter DataTableToolbar) */}
      <Card data-tour="articles-filter-bar" className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Icons.search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari judul, kategori, atau tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9"
            />
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
            {/* Category Select */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-lg border border-input bg-card/60 px-3 py-1 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all">Semua Kategori ({articles.length})</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {/* Status Pills */}
            <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
              <button
                onClick={() => setStatusFilter('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-card text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Semua ({articles.length})
              </button>
              <button
                onClick={() => setStatusFilter('published')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === 'published'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Terbit ({totalPublished})
              </button>
              <button
                onClick={() => setStatusFilter('draft')}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === 'draft'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Draft ({totalDraft})
              </button>
            </div>

            {/* View Mode Toggle (Table vs Grid) */}
            <div className="flex items-center rounded-lg border border-border bg-muted/40 p-1">
              <Button
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setViewMode('table')}
                title="Tampilan Tabel"
              >
                <Icons.post className="size-3.5" />
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="sm"
                className="h-7 w-7 p-0"
                onClick={() => setViewMode('grid')}
                title="Tampilan Grid Kartu"
              >
                <Icons.dashboard className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* ARTICLES CONTENT (TABLE OR GRID) */}
      {loading ? (
        <Card className="py-20 text-center">
          <Icons.spinner className="size-8 animate-spin mx-auto text-[#dfa82e] mb-3" />
          <p className="text-xs text-muted-foreground">Memuat data artikel...</p>
        </Card>
      ) : filteredArticles.length === 0 ? (
        <Card className="py-16 text-center">
          <Icons.post className="size-12 text-muted-foreground/40 mx-auto mb-3" />
          <CardTitle className="text-lg">
            {searchQuery ? 'Tidak ada artikel yang cocok' : 'Belum ada artikel'}
          </CardTitle>
          <CardDescription className="max-w-sm mx-auto mt-1">
            {searchQuery
              ? 'Coba sesuaikan kata kunci atau filter status Anda'
              : 'Mulai publikasi insight hukum dengan menekan tombol buat artikel di bawah.'}
          </CardDescription>
          {!searchQuery && (
            <Button onClick={handleCreateNew} size="sm" className="mt-4">
              <Icons.add className="size-4 mr-1.5" />
              <span>Mulai Tulis Artikel</span>
            </Button>
          )}
        </Card>
      ) : viewMode === 'table' ? (
        /* SHADCN DATA TABLE VIEW */
        <Card className="p-0 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="py-3 px-4 font-semibold text-xs">Artikel</TableHead>
                <TableHead className="py-3 px-4 font-semibold text-xs">Kategori</TableHead>
                <TableHead className="py-3 px-4 font-semibold text-xs">Featured</TableHead>
                <TableHead className="py-3 px-4 font-semibold text-xs">Tanggal &amp; Waktu</TableHead>
                <TableHead className="py-3 px-4 font-semibold text-xs">Status</TableHead>
                <TableHead className="py-3 px-4 font-semibold text-xs text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredArticles.map((article) => (
                <TableRow key={article.id} className="hover:bg-muted/30">
                  {/* Article Thumbnail & Title */}
                  <TableCell className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="size-12 rounded-lg overflow-hidden shrink-0 border border-border bg-muted">
                        <img
                          src={article.coverImage}
                          alt={article.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 max-w-md">
                        <h4
                          onClick={() => handleEditArticle(article)}
                          className="font-medium text-foreground text-sm line-clamp-1 hover:text-[#dfa82e] transition-colors cursor-pointer"
                        >
                          {article.title}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {article.excerpt}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  {/* Category */}
                  <TableCell className="py-3 px-4">
                    <Badge variant="outline" className="text-xs text-[#dfa82e] border-[#dfa82e]/30">
                      {article.category}
                    </Badge>
                  </TableCell>

                  {/* Featured */}
                  <TableCell className="py-3 px-4">
                    <button
                      onClick={() => handleToggleFeatured(article)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                        article.featured
                          ? 'bg-[#dfa82e]/20 border-[#dfa82e]/50 text-[#dfa82e]'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      }`}
                      title={article.featured ? 'Hapus dari Pilihan Redaksi' : 'Jadikan Pilihan Redaksi'}
                    >
                      <Icons.exclusive className={`size-3.5 ${article.featured ? 'fill-current' : ''}`} />
                    </button>
                  </TableCell>

                  {/* Date & Read Time */}
                  <TableCell className="py-3 px-4 text-xs text-muted-foreground">
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{article.publishedAt}</span>
                      <span className="text-xs text-muted-foreground">{article.readTime}</span>
                    </div>
                  </TableCell>

                  {/* Status */}
                  <TableCell className="py-3 px-4">
                    <button
                      onClick={() => handleToggleStatus(article)}
                      className="cursor-pointer"
                      title="Klik untuk ubah status tayang"
                    >
                      <Badge variant={article.status === 'published' ? 'success' : 'warning'}>
                        <span
                          className={`size-1.5 rounded-full mr-1 ${
                            article.status === 'published' ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        {article.status === 'published' ? 'Terbit' : 'Draft'}
                      </Badge>
                    </button>
                  </TableCell>

                  {/* Actions Dropdown */}
                  <TableCell className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditArticle(article)}
                        className="h-8 gap-1 text-xs"
                      >
                        <Icons.edit className="size-3.5 mr-1" />
                        <span>Edit</span>
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Icons.ellipsis className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem asChild>
                            <Link href={`/insight/${article.slug}`} target="_blank" className="flex items-center gap-2">
                              <Icons.externalLink className="size-3.5 text-muted-foreground" />
                              <span>Lihat di Publik</span>
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleStatus(article)} className="flex items-center gap-2">
                            <Icons.circleCheck className="size-3.5 text-muted-foreground" />
                            <span>{article.status === 'published' ? 'Jadikan Draft' : 'Terbitkan Artikel'}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleFeatured(article)} className="flex items-center gap-2">
                            <Icons.exclusive className="size-3.5 text-muted-foreground" />
                            <span>{article.featured ? 'Batal Featured' : 'Pilihan Redaksi'}</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeleteArticle(article.id, article.title)}
                            className="text-red-400 focus:text-red-300 focus:bg-destructive/20 flex items-center gap-2"
                          >
                            <Icons.trash className="size-3.5" />
                            <span>Hapus Artikel</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((article) => (
            <Card
              key={article.id}
              className="p-0 overflow-hidden hover:border-[#dfa82e]/50 transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Cover Image */}
                <div className="relative h-44 bg-muted overflow-hidden">
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Badge variant="outline" className="bg-background/80 text-[#dfa82e] border-[#dfa82e]/30">
                      {article.category}
                    </Badge>
                    {article.featured && (
                      <Badge variant="default" className="p-1 px-1.5">
                        <Icons.exclusive className="size-3 fill-current" />
                      </Badge>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    <button onClick={() => handleToggleStatus(article)} className="cursor-pointer">
                      <Badge variant={article.status === 'published' ? 'success' : 'warning'} className="">
                        {article.status === 'published' ? 'Terbit' : 'Draft'}
                      </Badge>
                    </button>
                  </div>
                  <div className="absolute bottom-2 right-2 text-xs text-white bg-black/60 px-2 py-0.5 rounded font-mono">
                    {article.blocks?.length || 0} Blok
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Icons.calendar className="size-3" />
                    <span>{article.publishedAt}</span>
                    <span>•</span>
                    <Icons.clock className="size-3" />
                    <span>{article.readTime}</span>
                  </div>

                  <h3
                    onClick={() => handleEditArticle(article)}
                    className="font-bold text-foreground group-hover:text-[#dfa82e] transition-colors line-clamp-2 cursor-pointer text-base"
                  >
                    {article.title}
                  </h3>

                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {article.excerpt}
                  </p>
                </div>
              </div>

              {/* Card Footer Actions */}
              <CardFooter className="justify-between px-5 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" asChild className="h-8 w-8 text-muted-foreground">
                    <Link href={`/insight/${article.slug}`} target="_blank" title="Pratinjau Publik">
                      <Icons.externalLink className="size-3.5" />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleToggleFeatured(article)}
                    className={`h-8 w-8 ${article.featured ? 'text-[#dfa82e]' : 'text-muted-foreground'}`}
                    title="Toggle Featured"
                  >
                    <Icons.exclusive className={`size-3.5 ${article.featured ? 'fill-current' : ''}`} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteArticle(article.id, article.title)}
                    className="h-8 w-8 text-muted-foreground hover:text-red-400"
                    title="Hapus"
                  >
                    <Icons.trash className="size-3.5" />
                  </Button>
                </div>

                <Button size="sm" onClick={() => handleEditArticle(article)} className="h-8">
                  <Icons.edit className="size-3.5 mr-1" />
                  <span>Edit</span>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* IMPORT MODAL (FORMAT: NO | TARGET PEMASARAN | BIDANG | BERWENANG | JASA YANG DITAWARKAN | ARTIKEL) */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-border flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-[#dfa82e]" />
                  Import Artikel (Format Tabel &amp; Google Docs)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Judul &amp; isi diambil langsung dari Google Docs. Kolom lain menjadi kategori, penulis, gambar, dan referensi hashtag/tag.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border bg-muted/30 px-5 gap-4 text-xs">
              <button
                type="button"
                onClick={() => {
                  setImportTab('bulk');
                  setImportResults(null);
                }}
                className={`py-3 font-bold border-b-2 transition-colors cursor-pointer ${
                  importTab === 'bulk'
                    ? 'border-[#dfa82e] text-[#dfa82e]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Copy-Paste Tabel / Upload CSV (Banyak Baris)
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportTab('single');
                  setImportResults(null);
                }}
                className={`py-3 font-bold border-b-2 transition-colors cursor-pointer ${
                  importTab === 'single'
                    ? 'border-[#dfa82e] text-[#dfa82e]'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Input Cepat 1 Artikel
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
              {importTab === 'bulk' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 border border-border rounded-xl p-3">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-foreground">
                        Upload file Excel (.xlsx) agar link Google Docs terbaca utuh, atau Ctrl+C / Ctrl+V langsung dari Google Sheets.
                      </p>
                      <p className="text-muted-foreground">
                        Pastikan Google Docs diset Share: <strong>Siapa saja yang memiliki link (Anyone with the link)</strong> agar isi artikel terambil otomatis.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplateExcel}>
                        <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
                        Template Excel (.xlsx)
                      </Button>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] font-bold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isUploadingExcel ? 'Membaca Excel...' : 'Upload Excel (.xlsx) / CSV'}</span>
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv,.tsv,.txt"
                          onChange={handleUploadSpreadsheetFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <textarea
                    rows={6}
                    value={rawImportText}
                    onChange={(e) => handleRawImportChange(e.target.value)}
                    onPaste={handlePasteSpreadsheet}
                    placeholder="Tempel (Ctrl+V) baris dari Google Sheets / Excel di sini..."
                    className="w-full rounded-xl border border-input bg-background p-3 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-[#dfa82e]"
                  />

                  {parsedRows.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-bold text-foreground">
                        Preview Terdeteksi ({parsedRows.length} Artikel):
                      </p>
                      <div className="border border-border rounded-xl overflow-x-auto max-h-52">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-muted/60 text-muted-foreground">
                            <tr>
                              <th className="p-2.5">No</th>
                              <th className="p-2.5">Judul Artikel</th>
                              <th className="p-2.5">Bidang</th>
                              <th className="p-2.5">Berwenang</th>
                              <th className="p-2.5">Google Docs</th>
                              <th className="p-2.5">Gambar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {parsedRows.map((row, idx) => (
                              <tr key={idx}>
                                <td className="p-2.5 font-mono text-muted-foreground">{row.no || idx + 1}</td>
                                <td className="p-2.5 font-semibold text-foreground">{row.artikelTitle}</td>
                                <td className="p-2.5">
                                  <Badge variant="outline" className="text-[#dfa82e] border-[#dfa82e]/30">
                                    {row.bidang}
                                  </Badge>
                                </td>
                                <td className="p-2.5 text-muted-foreground">{row.berwenang}</td>
                                <td className="p-2.5">
                                  {row.artikelUrl ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                      <Link2 className="w-3 h-3" /> Terhubung
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">Kerangka</span>
                                  )}
                                </td>
                                <td className="p-2.5">
                                  {row.gambar ? (
                                    <div className="flex items-center gap-1.5">
                                      <img src={row.gambar} alt="" className="w-8 h-6 rounded object-cover border border-border" />
                                      <span className="text-emerald-400 font-semibold">Custom</span>
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground">Otomatis</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-foreground block mb-1">Bidang (Kategori) *</label>
                    <Input
                      value={singleForm.bidang}
                      onChange={(e) => setSingleForm({ ...singleForm, bidang: e.target.value })}
                      placeholder="Contoh: Pertanahan"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-foreground block mb-1">Berwenang (Penulis)</label>
                    <Input
                      value={singleForm.berwenang}
                      onChange={(e) => setSingleForm({ ...singleForm, berwenang: e.target.value })}
                      placeholder="Seleco Project"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">Judul Artikel *</label>
                    <Input
                      value={singleForm.artikelTitle}
                      onChange={(e) => setSingleForm({ ...singleForm, artikelTitle: e.target.value })}
                      placeholder="Contoh: BENARKAH SAAT HGB HABIS, TANAH LANGSUNG JADI MILIK NEGARA?"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">Link Google Docs (Opsional)</label>
                    <Input
                      value={singleForm.artikelUrl || ''}
                      onChange={(e) => setSingleForm({ ...singleForm, artikelUrl: e.target.value })}
                      placeholder="https://docs.google.com/document/d/..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">Target Pemasaran</label>
                    <Input
                      value={singleForm.targetPemasaran}
                      onChange={(e) => setSingleForm({ ...singleForm, targetPemasaran: e.target.value })}
                      placeholder="Developer properti, perusahaan pemegang HGB, investor..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">Jasa yang Ditawarkan (pisahkan dengan koma)</label>
                    <textarea
                      rows={2}
                      value={singleForm.jasaDitawarkan}
                      onChange={(e) => setSingleForm({ ...singleForm, jasaDitawarkan: e.target.value })}
                      placeholder="Konsultasi status tanah HGB, perpanjangan HGB, legal due diligence tanah..."
                      className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">Gambar Cover (URL atau Upload Foto)</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        value={singleForm.gambar?.startsWith('data:') ? '' : singleForm.gambar || ''}
                        onChange={(e) => setSingleForm({ ...singleForm, gambar: e.target.value })}
                        placeholder={
                          singleForm.gambar?.startsWith('data:')
                            ? '(Menggunakan foto hasil upload)'
                            : 'https://... atau link Google Drive (kosongkan untuk otomatis)'
                        }
                        className="flex-1"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-secondary hover:bg-secondary/80 text-secondary-foreground font-semibold cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Foto</span>
                        <input type="file" accept="image/*" onChange={handleUploadSingleCover} className="hidden" />
                      </label>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="font-bold text-foreground block mb-1">
                      Isi Naskah Langsung (opsional jika link Google Docs kosong/privat)
                    </label>
                    <textarea
                      rows={4}
                      value={singleForm.artikelBody || ''}
                      onChange={(e) => setSingleForm({ ...singleForm, artikelBody: e.target.value })}
                      placeholder="Tempel isi teks artikel di sini jika tidak mengambil dari Google Docs..."
                      className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground"
                    />
                  </div>
                </div>
              )}

              {/* Opsi Import */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
                <label className="inline-flex items-center gap-2 cursor-pointer text-foreground font-medium">
                  <input
                    type="checkbox"
                    checked={fetchGoogleDocs}
                    onChange={(e) => setFetchGoogleDocs(e.target.checked)}
                    className="accent-[#dfa82e]"
                  />
                  <span>Ambil judul &amp; isi artikel otomatis dari link Google Docs</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground font-semibold">Status setelah import:</span>
                  <select
                    value={importStatus}
                    onChange={(e) => setImportStatus(e.target.value as 'published' | 'draft')}
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
                  >
                    <option value="published">Langsung Terbit (Online)</option>
                    <option value="draft">Simpan sebagai Draft</option>
                  </select>
                </div>
              </div>

              {/* Progress Bar Saat Memproses / Menyimpan Batch */}
              {importProgress && (
                <div className="rounded-xl border border-[#dfa82e]/40 bg-[#dfa82e]/5 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>
                      {importProgress.phase === 'fetch'
                        ? `Mengambil artikel dari Google Docs: ${importProgress.done} / ${importProgress.total}`
                        : `Menyimpan artikel ke website: ${importProgress.done} / ${importProgress.total}`}
                    </span>
                    <span className="text-[#dfa82e]">
                      {Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-[#dfa82e] transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round((importProgress.done / Math.max(1, importProgress.total)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Hasil Cek Google Docs & Pratinjau Sebelum Disimpan */}
              {importResults && importResults.length > 0 && (
                <div className="rounded-xl border border-[#dfa82e]/40 bg-[#dfa82e]/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#dfa82e]" />
                      <span>
                        Pratinjau Hasil Import ({stagedArticles?.length || 0} Artikel) — Belum Disimpan ke Website
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setImportResults(null);
                        setStagedArticles(null);
                      }}
                      className="text-xs text-rose-400 hover:underline font-semibold cursor-pointer"
                    >
                      Batalkan Pratinjau
                    </button>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {importResults.slice(0, 150).map((r, i) => (
                      <div key={i} className="rounded-lg bg-background/80 border border-border p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-foreground font-semibold truncate">{r.title}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={r.docOk ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                              {r.docStatus}
                            </span>
                            {r.article && (
                              <button
                                type="button"
                                onClick={() => setExpandedStageIdx(expandedStageIdx === i ? null : i)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted hover:bg-muted/80 text-foreground text-[11px] font-semibold cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{expandedStageIdx === i ? 'Tutup' : 'Cek Isi'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                        {expandedStageIdx === i && r.article && (
                          <div className="mt-1.5 pt-2 border-t border-border text-[11px] text-muted-foreground space-y-1 max-h-36 overflow-y-auto">
                            <div>
                              <strong className="text-foreground">Kategori:</strong> {r.article.category} ·{' '}
                              <strong className="text-foreground">Penulis:</strong> {r.article.author} ·{' '}
                              <strong className="text-foreground">Total Blok:</strong> {r.article.blocks?.length || 0}
                            </div>
                            {r.article.tags && r.article.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                <strong className="text-foreground mr-1">Hashtag/Tags:</strong>
                                {r.article.tags.map((t: string, idx: number) => (
                                  <span key={idx} className="px-1.5 py-0.5 rounded bg-muted text-foreground/90">
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}
                            <div className="text-foreground/90 whitespace-pre-line">
                              {(r.article.blocks || [])
                                .slice(0, 4)
                                .map((b: any) => b.content?.text || (b.content?.items || []).join('; '))
                                .filter(Boolean)
                                .join('\n')}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
              <div className="text-[11px] text-muted-foreground">
                {stagedArticles && stagedArticles.length > 0
                  ? 'Periksa hasil di atas, lalu klik "Simpan Semua Perubahan" untuk menyimpan ke website.'
                  : 'Langkah 1: Proses & Cek Google Docs -> Langkah 2: Simpan Semua Perubahan.'}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (isImporting && importAbortRef.current) {
                      importAbortRef.current.abort();
                      return;
                    }
                    setStagedArticles(null);
                    setImportResults(null);
                    setShowImportModal(false);
                  }}
                >
                  {isImporting ? 'Hentikan Proses' : stagedArticles ? 'Batalkan' : 'Tutup'}
                </Button>

                {stagedArticles && stagedArticles.length > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCommitStagedImport}
                    disabled={isCommittingImport}
                    className="bg-[#dfa82e] hover:bg-[#eab946] text-[#0a1420] font-bold"
                  >
                    {isCommittingImport ? (
                      <>
                        <Icons.spinner className="size-3.5 animate-spin mr-1.5" />
                        <span>
                          {importProgress
                            ? `Menyimpan (${importProgress.done}/${importProgress.total})...`
                            : 'Menyimpan...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Save className="size-3.5 mr-1.5" />
                        <span>Simpan Semua Perubahan ({stagedArticles.length})</span>
                      </>
                    )}
                  </Button>
                ) : (
                  <Button type="button" size="sm" onClick={handleRunImportPreview} disabled={isImporting}>
                    {isImporting ? (
                      <>
                        <Icons.spinner className="size-3.5 animate-spin mr-1.5" />
                        <span>
                          {importProgress
                            ? `Mengambil (${importProgress.done}/${importProgress.total})...`
                            : 'Mengambil Google Docs...'}
                        </span>
                      </>
                    ) : (
                      <span>
                        Proses &amp; Cek {importTab === 'bulk' ? `${parsedRows.length || 0} ` : ''}Artikel
                      </span>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
