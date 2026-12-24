import { Metadata } from 'next';
import VisualCmsEditor from '@/components/web-editor/VisualCmsEditor';

export const metadata: Metadata = {
  title: 'SELECO Visual CMS Builder | /admin/editor',
  description: 'Editor visual bergaya Elementor untuk mengelola konten, Hero video/gambar, dan tampilan website SELECO.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function WebEditorPage() {
  return <VisualCmsEditor />;
}
