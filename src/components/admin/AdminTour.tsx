'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ACTIONS, EventData, Joyride, STATUS, Step } from 'react-joyride';
import { HelpCircle } from 'lucide-react';

export interface AdminTourProps {
  tourKey: string;
  steps: Step[];
  autoStart?: boolean;
  triggerLabel?: string;
  triggerClassName?: string;
  hideTrigger?: boolean;
  runKey?: number;
}

export default function AdminTour({
  tourKey,
  steps,
  autoStart = true,
  triggerLabel = 'Panduan Fitur',
  triggerClassName,
  hideTrigger = false,
  runKey,
}: AdminTourProps) {
  const [mounted, setMounted] = useState(false);
  const [run, setRun] = useState(false);
  const [tourInstanceKey, setTourInstanceKey] = useState(0);
  const [resolvedSteps, setResolvedSteps] = useState<Step[]>(steps);

  const storageKey = `seleco_joyride_seen_${tourKey}`;

  const prepareAndRun = useCallback(() => {
    if (typeof document === 'undefined') return;
    const valid = steps.filter(
      (s) => s.target === 'body' || Boolean(document.querySelector(String(s.target)))
    );
    if (valid.length === 0) return;
    setResolvedSteps(valid);
    setTourInstanceKey((prev) => prev + 1);
    setRun(true);
  }, [steps]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auto-start tour once on first visit per feature page
  useEffect(() => {
    if (!mounted || !autoStart) return;
    const seen = localStorage.getItem(storageKey);
    if (seen === 'true') return;

    const timer = setTimeout(() => {
      prepareAndRun();
    }, 650);

    return () => clearTimeout(timer);
  }, [mounted, autoStart, storageKey, prepareAndRun]);

  // Allow external trigger re-runs
  useEffect(() => {
    if (mounted && runKey && runKey > 0) {
      prepareAndRun();
    }
  }, [mounted, runKey, prepareAndRun]);

  const handleEvent = (data: EventData) => {
    if (
      data.status === STATUS.FINISHED ||
      data.status === STATUS.SKIPPED ||
      data.action === ACTIONS.CLOSE
    ) {
      setRun(false);
      localStorage.setItem(storageKey, 'true');
    }
  };

  if (!mounted) return null;

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={prepareAndRun}
          className={
            triggerClassName ||
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dfa82e]/40 bg-[#dfa82e]/10 hover:bg-[#dfa82e]/20 text-[#dfa82e] text-xs font-semibold transition-colors cursor-pointer'
          }
          title="Putar ulang panduan interaktif halaman ini"
        >
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{triggerLabel}</span>
        </button>
      )}

      <Joyride
        key={`${tourKey}-${tourInstanceKey}`}
        steps={resolvedSteps}
        run={run}
        continuous
        scrollToFirstStep
        onEvent={handleEvent}
        options={{
          arrowColor: '#0f2034',
          backgroundColor: '#0f2034',
          overlayColor: 'rgba(6, 12, 22, 0.72)',
          primaryColor: '#dfa82e',
          textColor: '#f8fafc',
          zIndex: 10000,
          showProgress: true,
          buttons: ['back', 'close', 'primary', 'skip'],
          overlayClickAction: 'close',
        }}
        locale={{
          back: 'Kembali',
          close: 'Tutup',
          last: 'Selesai',
          next: 'Lanjut',
          nextWithProgress: 'Lanjut ({current}/{total})',
          skip: 'Lewati',
        }}
        styles={{
          tooltip: {
            borderRadius: '14px',
            border: '1px solid rgba(223, 168, 46, 0.45)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
            padding: '16px 18px',
          },
          tooltipTitle: {
            color: '#dfa82e',
            fontSize: '14px',
            fontWeight: 700,
            marginBottom: '6px',
          },
          tooltipContent: {
            fontSize: '12.5px',
            lineHeight: 1.55,
            color: '#e2e8f0',
            padding: '4px 0',
          },
          buttonPrimary: {
            backgroundColor: '#dfa82e',
            color: '#0a1420',
            fontWeight: 700,
            fontSize: '12px',
            borderRadius: '8px',
            padding: '7px 14px',
          },
          buttonBack: {
            color: '#cbd5e1',
            fontSize: '12px',
            marginRight: '8px',
          },
          buttonSkip: {
            color: '#94a3b8',
            fontSize: '12px',
          },
        }}
      />
    </>
  );
}
