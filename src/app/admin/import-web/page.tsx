'use client';

import React from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/layout/admin-layout';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import SiteContentExcelPanel from '@/components/admin/SiteContentExcelPanel';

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
            <div className="flex items-center gap-2">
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
