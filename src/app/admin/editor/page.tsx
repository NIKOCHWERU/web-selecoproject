import { Metadata } from 'next';
import dynamic from 'next/dynamic';

const GrapesEditorClient = dynamic(
  () => import('./GrapesEditorClient'),
  { ssr: false }
);

export const metadata: Metadata = {
  title: 'SELECO GrapesJS Web Builder | /admin/editor',
  description: 'Editor visual berbasis GrapesJS untuk mengelola tata letak, teks, gambar, dan gaya halaman website SELECO.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function WebEditorPage() {
  return <GrapesEditorClient />;
}
