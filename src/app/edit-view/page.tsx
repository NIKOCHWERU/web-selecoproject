import { Metadata } from 'next';
import dynamic from 'next/dynamic';

const GrapesEditorClient = dynamic(
  () => import('@/app/admin/editor/GrapesEditorClient'),
  { ssr: false }
);

export const metadata: Metadata = {
  title: 'SELECO GrapesJS Visual Editor | /edit-view',
  description: 'Editor visual berbasis GrapesJS untuk mengelola tata letak, teks, gambar, dan gaya website SELECO secara langsung.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function EditViewPage() {
  return <GrapesEditorClient />;
}
