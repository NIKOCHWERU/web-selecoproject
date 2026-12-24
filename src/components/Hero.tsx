'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useContent } from '@/context/ContentContext';
import { defaultHeroSettings, defaultSiteContent } from '@/data/defaultSiteContent';
import { EditableText, EditableSection } from './EditableElement';

const CONTAINER_WIDTH_CLASSES: Record<string, string> = {
  'max-w-4xl': 'max-w-4xl',
  'max-w-5xl': 'max-w-5xl',
  'max-w-6xl': 'max-w-6xl',
  'max-w-7xl': 'max-w-7xl',
  'max-w-full': 'max-w-full',
};

const VERTICAL_ALIGN_CLASSES: Record<string, string> = {
  top: 'items-start',
  center: 'items-center',
  bottom: 'items-end',
};

const TEXT_ALIGN_CLASSES: Record<string, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export default function Hero() {
  const { content } = useContent();
  const [isEditMode, setIsEditMode] = useState(false);
  const hero = content?.hero;
  const global = content?.global;
  const totalServices = global?.totalServices || '445+';

  const settings = {
    ...defaultHeroSettings,
    ...(hero?.settings || {}),
  };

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

  const bgType = settings.backgroundType || 'video';
  const resolvedVideo =
    hero?.bgVideo !== undefined ? hero.bgVideo : defaultSiteContent.hero.bgVideo || '/bg_hero.mp4';
  const resolvedImage =
    hero?.bgImage !== undefined ? hero.bgImage : defaultSiteContent.hero.bgImage;

  const containerWidthClass =
    CONTAINER_WIDTH_CLASSES[settings.containerWidth || 'max-w-5xl'] || 'max-w-5xl';
  const verticalAlignClass =
    VERTICAL_ALIGN_CLASSES[settings.verticalAlign || 'center'] || 'items-center';
  const textAlign = settings.textAlign || 'left';
  const textAlignClass = TEXT_ALIGN_CLASSES[textAlign] || 'text-left';

  const ctaJustifyClass =
    textAlign === 'center'
      ? 'justify-center'
      : textAlign === 'right'
      ? 'justify-end'
      : 'justify-start';

  const horizontalMarginClass =
    settings.horizontalAlign === 'left'
      ? 'mr-auto'
      : settings.horizontalAlign === 'right'
      ? 'ml-auto'
      : 'mx-auto';

  const sectionBackgroundStyle: React.CSSProperties = {
    backgroundColor:
      bgType === 'solid'
        ? settings.solidColor || '#0a1420'
        : '#0a1420',
    backgroundImage:
      bgType === 'gradient'
        ? `linear-gradient(${settings.gradientDirection || 'to bottom right'}, ${
            settings.gradientFrom || '#0a1420'
          }, ${settings.gradientTo || '#142740'})`
        : undefined,
    minHeight:
      settings.heroHeight && settings.heroHeight !== 'auto'
        ? settings.heroHeight
        : settings.minHeight || '560px',
    marginTop: settings.marginTop || '0px',
    marginBottom: settings.marginBottom || '0px',
  };

  const overlayOpacityDecimal =
    typeof settings.overlayOpacity === 'number'
      ? Math.max(0, Math.min(100, settings.overlayOpacity)) / 100
      : 0.75;

  return (
    <EditableSection
      id="hero"
      name="Hero Banner Section"
      className={`relative overflow-hidden flex ${verticalAlignClass} text-white`}
      style={sectionBackgroundStyle}
    >
      {/* Background Media Layer */}
      <div
        className={`absolute inset-0 w-full h-full overflow-hidden ${
          bgType === 'video' && settings.videoControls ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {bgType === 'video' && resolvedVideo ? (
          <video
            key={`${resolvedVideo}-${settings.videoAutoplay}-${settings.videoMuted}-${settings.videoLoop}-${settings.videoControls}`}
            autoPlay={settings.videoAutoplay !== false}
            loop={settings.videoLoop !== false}
            muted={settings.videoMuted !== false}
            controls={Boolean(settings.videoControls)}
            poster={settings.videoPoster || undefined}
            playsInline
            preload="auto"
            className="absolute top-0 left-0 w-full h-full"
            style={{
              objectFit: settings.videoObjectFit || 'cover',
              objectPosition: settings.videoPosition || 'center center',
            }}
          >
            <source src={resolvedVideo} type="video/mp4" />
          </video>
        ) : null}

        {bgType === 'image' && resolvedImage ? (
          <img
            src={resolvedImage}
            alt={hero?.headlinePart1 || 'SELECO Hero Background'}
            className="absolute top-0 left-0 w-full h-full"
            style={{
              objectFit: settings.bgImageSize === 'contain' ? 'contain' : 'cover',
              objectPosition: settings.bgImagePosition || 'center center',
            }}
          />
        ) : null}

        {/* Readability Overlay */}
        <div
          className="absolute inset-0 pointer-events-none transition-colors"
          style={{
            backgroundColor: settings.overlayColor || '#0a1420',
            opacity: overlayOpacityDecimal,
          }}
        />
      </div>

      {/* Hero Foreground Content */}
      <div
        className={`container ${horizontalMarginClass} px-4 ${containerWidthClass} ${textAlignClass} relative z-10`}
        style={{
          paddingTop: settings.paddingTop || '96px',
          paddingBottom: settings.paddingBottom || '56px',
        }}
      >
        <span
          data-cms-element="badge"
          className="inline-block px-3.5 py-1 rounded-full bg-[#dfa82e]/20 border border-[#dfa82e]/40 text-[#dfa82e] text-[11px] font-bold uppercase tracking-widest mb-4"
        >
          <EditableText
            fieldPath="hero.topBadge"
            fallback="Satu Mitra untuk Beragam Kebutuhan Profesional"
            label="Label Atas Hero"
          />
        </span>

        <h1
          data-cms-element="heading"
          className={`text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] font-bold mb-4 leading-[1.18] tracking-tight uppercase font-sans max-w-4xl ${
            textAlign === 'center' ? 'mx-auto' : textAlign === 'right' ? 'ml-auto' : ''
          }`}
          style={{
            color: settings.headingColor || '#ffffff',
            fontSize: settings.headingSize || undefined,
          }}
        >
          <EditableText
            fieldPath="hero.headlinePart1"
            fallback="Solusi Terintegrasi untuk Mendukung Kebutuhan Hukum dan Bisnis Anda"
            label="Judul Bagian 1"
          />{' '}
          <span style={{ color: settings.accentColor || '#dfa82e' }}>
            <EditableText
              fieldPath="hero.headlineItalic"
              fallback="di Seluruh Indonesia"
              label="Judul Accent"
            />
          </span>
        </h1>

        <p
          data-cms-element="description"
          className={`text-sm md:text-[15px] mb-7 max-w-2xl leading-relaxed font-normal ${
            textAlign === 'center'
              ? 'mx-auto'
              : textAlign === 'right'
              ? 'ml-auto border-r-4 pr-4 border-[#dfa82e]'
              : 'border-l-4 pl-4 border-[#dfa82e]'
          }`}
          style={{
            color: settings.descriptionColor || '#e2e8f0',
            fontSize: settings.descriptionSize || undefined,
          }}
        >
          {isEditMode ? (
            <EditableText
              fieldPath="hero.subheadline"
              fallback="SELECO menghadirkan layanan profesional yang komprehensif dan terintegrasi dalam bidang hukum, perizinan, keimigrasian, perpajakan, pertanahan, serta pengembangan sumber daya manusia. Dengan pendekatan strategis dan berorientasi pada kebutuhan klien, SELECO menjadi mitra terpercaya dalam menghadirkan solusi yang tepat, efektif, dan berkelanjutan. #YouBetterWithUs"
              label="Subjudul Hero"
              multiline={true}
            />
          ) : (
            (
              hero?.subheadline ||
              'SELECO menghadirkan layanan profesional yang komprehensif dan terintegrasi dalam bidang hukum, perizinan, keimigrasian, perpajakan, pertanahan, serta pengembangan sumber daya manusia. Dengan pendekatan strategis dan berorientasi pada kebutuhan klien, SELECO menjadi mitra terpercaya dalam menghadirkan solusi yang tepat, efektif, dan berkelanjutan. #YouBetterWithUs'
            )
              .split(/(#YouBetterWithUs)/g)
              .map((part: string, i: number) =>
                part === '#YouBetterWithUs' ? (
                  <span
                    key={i}
                    className="font-bold tracking-wide"
                    style={{ color: settings.accentColor || '#dfa82e' }}
                  >
                    {part}
                  </span>
                ) : (
                  <span key={i}>{part}</span>
                )
              )
          )}
        </p>

        <div className={`flex flex-wrap items-center gap-3 ${ctaJustifyClass}`}>
          <Link
            href={hero?.ctaButton1Link || '/layanan'}
            data-cms-element="button"
            onClick={(e) => {
              if (isEditMode) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            className="inline-flex items-center gap-2 px-6 py-3.5 font-bold uppercase tracking-widest text-xs hover:brightness-110 transition-all shadow-xl"
            style={{
              backgroundColor: settings.primaryButtonBg || '#dfa82e',
              color: settings.primaryButtonTextColor || '#0a1420',
              borderRadius: settings.buttonRadius || '6px',
            }}
          >
            <EditableText
              fieldPath="hero.ctaButton1Text"
              fallback={`Jelajahi ${totalServices} Layanan`}
              label="Tombol 1 (Teks & Link)"
              linkPath="hero.ctaButton1Link"
              fallbackLink="/layanan"
            />
            <ArrowRight size={15} />
          </Link>

          <Link
            href={hero?.ctaButton2Link || '/kontak'}
            data-cms-element="button"
            onClick={(e) => {
              if (isEditMode) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            className="inline-flex items-center gap-2 border px-6 py-3.5 font-bold uppercase tracking-widest text-xs hover:bg-white/10 transition-all"
            style={{
              borderColor: settings.secondaryButtonBorderColor || 'rgba(255, 255, 255, 0.8)',
              color: settings.secondaryButtonTextColor || '#ffffff',
              borderRadius: settings.buttonRadius || '6px',
            }}
          >
            <EditableText
              fieldPath="hero.ctaButton2Text"
              fallback="Jadwalkan Konsultasi"
              label="Tombol 2 (Teks & Link)"
              linkPath="hero.ctaButton2Link"
              fallbackLink="/kontak"
            />
          </Link>
        </div>

        {/* 5 Pillar Strip */}
        <div
          className={`mt-10 pt-6 border-t border-white/15 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-200 ${ctaJustifyClass}`}
        >
          {(
            hero?.featurePills || [
              'Perizinan Usaha & Legalitas',
              'Keimigrasian & Tenaga Kerja Asing',
              'Perpajakan Korporasi',
              'Pertanahan & Administrasi Pertanahan',
              'Ketenagakerjaan & Pengembangan SDM',
            ]
          ).map((pill, idx) => (
            <span key={idx} className="inline-flex items-center gap-2 font-medium">
              <span className="font-bold" style={{ color: settings.accentColor || '#dfa82e' }}>
                0{idx + 1}
              </span>
              <EditableText
                fieldPath={`hero.featurePills.${idx}`}
                fallback={pill}
                label={`Fitur Pill #${idx + 1}`}
              />
            </span>
          ))}
        </div>
      </div>
    </EditableSection>
  );
}
