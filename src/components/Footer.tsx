'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUp, ExternalLink, Mail, Phone, Shield } from 'lucide-react';
import { useContent } from '@/context/ContentContext';
import { EditableText, EditableSection } from './EditableElement';

const DEFAULT_FOOTER_LINKS = [
  { name: 'Konsultan Perizinan (242)', href: '/layanan?cat=perizinan' },
  { name: 'Konsultan Imigrasi (36)', href: '/layanan?cat=imigrasi' },
  { name: 'Konsultan Pajak (86)', href: '/layanan?cat=pajak' },
  { name: 'Konsultan Pertanahan (45)', href: '/layanan?cat=pertanahan' },
  { name: 'Konsultan SDM (36)', href: '/layanan?cat=sdm' },
];

export default function Footer() {
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const { content } = useContent();
  const global = content?.global;
  const footer = content?.footer;

  useEffect(() => {
    const checkMode = () => {
      const mode = sessionStorage.getItem('seleco_editor_mode');
      setIsEditMode(mode === 'click_to_edit');
    };
    checkMode();

    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'SET_EDITOR_MODE') {
        setIsEditMode(e.data.mode === 'click_to_edit');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setShowTopBtn(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waNum = global?.whatsappNumber || '6282211020022';
  const footerLinks = footer?.links?.length ? footer.links : DEFAULT_FOOTER_LINKS;
  const socialLinks = footer?.socialLinks || [];
  const accentColor = footer?.accentColor || '#dfa82e';
  const bgColor = footer?.bgColor || '#0a1420';
  const logoHeightPx = footer?.logoHeight ? `${footer.logoHeight}px` : undefined;
  const showAdminLink = footer?.showAdminLink !== false;

  return (
    <EditableSection
      id="footer"
      name="Footer Situs Section"
      tag="footer"
      style={{ backgroundColor: bgColor }}
      className="bg-[#0a1420] text-white pt-16 border-t border-white/10 relative"
    >
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_1.05fr_1.15fr_1fr] gap-8 lg:gap-10 mb-12">
          {/* Brand Column */}
          <div className="flex flex-col">
            <Link href="/" className="flex items-center gap-3 mb-5">
              <img
                src={global?.logo || '/logo-seleco.png'}
                alt={global?.brandName || 'SELECO'}
                className="h-11 w-auto max-w-[210px] object-contain"
                style={logoHeightPx ? { height: logoHeightPx } : undefined}
              />
            </Link>
            <p className="text-slate-300 text-sm mb-4 leading-relaxed max-w-md">
              {isEditMode ? (
                <EditableText
                  fieldPath="footer.description"
                  fallback="Sebagai bagian dari PT SELECO SWAKARYA NUSANTARA, SELECO (Sedana Legal Consultant) menghadirkan layanan konsultasi bisnis korporasi yang komprehensif dan terintegrasi. Berbasis di Jakarta Pusat, kami menyatukan keahlian di bidang perizinan usaha, keimigrasian, perpajakan, pertanahan, serta ketenagakerjaan untuk mendukung kebutuhan klien di seluruh Indonesia. #YouBetterWithUs"
                  label="Deskripsi Footer"
                  multiline={true}
                />
              ) : (
                (
                  footer?.description ||
                  'Sebagai bagian dari PT SELECO SWAKARYA NUSANTARA, SELECO (Sedana Legal Consultant) menghadirkan layanan konsultasi bisnis korporasi yang komprehensif dan terintegrasi. Berbasis di Jakarta Pusat, kami menyatukan keahlian di bidang perizinan usaha, keimigrasian, perpajakan, pertanahan, serta ketenagakerjaan untuk mendukung kebutuhan klien di seluruh Indonesia. #YouBetterWithUs'
                )
                  .split(/(#YouBetterWithUs)/g)
                  .map((part: string, i: number) =>
                    part === '#YouBetterWithUs' ? (
                      <span key={i} className="font-bold" style={{ color: accentColor }}>
                        {part}
                      </span>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )
              )}
            </p>
          </div>

          {/* Services Links Column */}
          <div>
            <h4 className="text-lg font-bold mb-5" style={{ color: accentColor }}>
              {footer?.servicesTitle || 'Layanan Kami'}
            </h4>
            <ul className="space-y-2.5 text-[13px] xl:text-sm text-slate-300">
              {footerLinks.map((item, idx) => (
                <li key={idx}>
                  <Link
                    href={item.href || '/layanan'}
                    onClick={(e) => {
                      if (isEditMode) {
                        e.preventDefault();
                        e.stopPropagation();
                      }
                    }}
                    className="hover:text-[#dfa82e] transition-colors inline-block leading-snug whitespace-nowrap"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Office Column */}
          <div>
            <h4 className="text-lg font-bold mb-5" style={{ color: accentColor }}>
              {footer?.officeTitle || 'Kantor Pusat'}
            </h4>
            <div className="space-y-3 text-sm text-slate-300">
              <div>
                <p className="font-bold text-white mb-1.5">
                  {global?.companyName || 'PT. SELECO SWAKARYA NUSANTARA'}
                </p>
                <p className="leading-relaxed text-[13px] xl:text-sm">
                  <EditableText
                    fieldPath="global.address"
                    fallback="Jl. M.H. Thamrin No. 9 Lt 12, Kebon Sirih, Menteng, DKI Jakarta 10340"
                    label="Alamat Kantor"
                  />
                </p>
              </div>
              <div className="pt-1">
                <p className="text-xs text-slate-400 italic whitespace-nowrap">
                  {footer?.operatingHours || 'Senin – Jumat | 09:00 – 17:00 WIB'}
                </p>
              </div>
            </div>
          </div>

          {/* Contacts & Social Column */}
          <div>
            <h4 className="text-lg font-bold mb-5" style={{ color: accentColor }}>
              {footer?.contactTitle || 'Kontak'}
            </h4>
            <div className="space-y-4 text-sm text-slate-300">
              <div>
                <p className="font-bold text-white mb-1">Telepon / WhatsApp</p>
                <a
                  href={`https://wa.me/${waNum}?text=${encodeURIComponent('Halo SELECO, saya ingin berkonsultasi mengenai layanan Anda.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (isEditMode) {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  className="inline-flex items-center gap-2 hover:text-[#dfa82e] transition whitespace-nowrap"
                >
                  <Phone size={15} className="shrink-0" style={{ color: accentColor }} />
                  <span>{global?.phone || '+62 822-1102-0022'}</span>
                </a>
              </div>
              <div>
                <p className="font-bold text-white mb-1">Email Resmi</p>
                <a
                  href={`mailto:${global?.email || 'hello@selecoproject.com'}`}
                  onClick={(e) => {
                    if (isEditMode) {
                      e.preventDefault();
                      e.stopPropagation();
                    }
                  }}
                  className="inline-flex items-center gap-2 hover:text-[#dfa82e] transition"
                >
                  <Mail size={15} className="shrink-0" style={{ color: accentColor }} />
                  <span className="break-all sm:break-normal">
                    <EditableText
                      fieldPath="global.email"
                      fallback="hello@selecoproject.com"
                      label="Email Resmi"
                    />
                  </span>
                </a>
              </div>

              {socialLinks.length > 0 && (
                <div>
                  <p className="font-bold text-white mb-1.5">Media Sosial</p>
                  <div className="flex flex-wrap gap-2">
                    {socialLinks.map((soc, idx) => (
                      <a
                        key={idx}
                        href={soc.url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 bg-white/5 hover:border-[#dfa82e] text-xs text-slate-200 hover:text-[#dfa82e] transition-colors"
                      >
                        <span>{soc.platform}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400 tracking-wide">
            <EditableText
              fieldPath="footer.copyright"
              fallback="© 2026 PT SELECO SWAKARYA NUSANTARA. Seluruh hak dilindungi undang-undang."
              label="Teks Copyright"
            />
          </p>
          {showAdminLink && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-[#dfa82e] uppercase tracking-widest transition-colors"
            >
              <Shield size={13} />
              Portal Admin
            </Link>
          )}
        </div>
      </div>

      {/* Back to Top */}
      {showTopBtn && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-20 right-4 sm:bottom-24 sm:right-6 w-11 h-11 rounded-lg bg-[#0f2034] border border-[#dfa82e]/50 text-[#dfa82e] flex items-center justify-center hover:bg-[#dfa82e] hover:text-[#0a1420] transition-colors z-40 cursor-pointer"
          aria-label="Scroll back to top"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </EditableSection>
  );
}
