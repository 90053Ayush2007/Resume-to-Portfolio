import type { GeneratedPortfolioPayload } from '@resume-to-portfolio/shared';
import {
  CheckCircle2,
  Code,
  Download,
  ExternalLink,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PortfolioRenderer } from './PortfolioRenderer';

interface PortfolioPreviewShellProps {
  data: GeneratedPortfolioPayload;
}

export function PortfolioPreviewShell({ data }: PortfolioPreviewShellProps) {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { profile } = data;

  // Progressive fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const openInspector = () => {
    dialogRef.current?.showModal();
  };

  return (
    <div className="fade-enter space-y-5">
      {/* Studio Utility Toolbar */}
      <section
        aria-label="Generated portfolio controls"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-ink)',
            }}
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>Portfolio Ready</span>
          </span>
          <span className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
            {profile.meta.sourceFileName}
          </span>
          <span className="text-xs" style={{ color: 'var(--muted)' }}>
            {profile.meta.layoutType === 'multi-column' ? 'Multi-column PDF' : 'Single-column PDF'}
            {' · '}
            {profile.meta.presentSections.length} active sections
            {profile.meta.omittedSections.length > 0
              ? ` · ${profile.meta.omittedSections.length} absent omitted`
              : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop / Mobile responsive preview toggle */}
          <div
            className="hidden sm:flex items-center rounded-xl border p-1"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface-alt)',
            }}
          >
            <button
              type="button"
              aria-pressed={viewportMode === 'desktop'}
              onClick={() => setViewportMode('desktop')}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer border-0"
              style={
                viewportMode === 'desktop'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }
                  : { backgroundColor: 'transparent', color: 'var(--muted)' }
              }
            >
              <Monitor size={14} aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              aria-pressed={viewportMode === 'mobile'}
              onClick={() => setViewportMode('mobile')}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer border-0"
              style={
                viewportMode === 'mobile'
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }
                  : { backgroundColor: 'transparent', color: 'var(--muted)' }
              }
            >
              <Smartphone size={14} aria-hidden="true" />
              <span>Mobile</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openInspector}
            className="touch-btn inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--surface-alt)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <Code size={15} aria-hidden="true" />
            <span>Inspect JSON</span>
          </button>

          <a
            href={data.standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-btn inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold no-underline"
            style={{
              backgroundColor: 'var(--surface-alt)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <ExternalLink size={15} aria-hidden="true" />
            <span>Open Static Site</span>
          </a>

          <a
            href={data.downloadUrl}
            download
            className="touch-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold no-underline"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)',
            }}
          >
            <Download size={15} aria-hidden="true" />
            <span>Download HTML</span>
          </a>
        </div>
      </section>

      {/* Live Generated Portfolio Frame */}
      <div className="portfolio-frame" data-viewport={viewportMode}>
        <PortfolioRenderer profile={profile} />
      </div>

      {/* Native Accessible Modal Dialog for Structured Data Audit */}
      <dialog
        ref={dialogRef}
        aria-labelledby="json-inspector-title"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div
          className="sticky top-0 flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <div>
            <h1 id="json-inspector-title" className="m-0 text-lg font-bold" style={{ color: 'var(--ink)' }}>
              Extracted Portfolio Data (JSON)
            </h1>
            <p className="m-0 text-xs" style={{ color: 'var(--muted)' }}>
              Parser engine: <code>{profile.meta.parserEngine}</code> · Present:{' '}
              {profile.meta.presentSections.join(', ')}
              {profile.meta.omittedSections.length > 0
                ? ` · Omitted (absent in PDF): ${profile.meta.omittedSections.join(', ')}`
                : ''}
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              value="close"
              autoFocus
              aria-label="Close extracted JSON dialog"
              className="touch-btn inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-alt)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            >
              <X size={15} aria-hidden="true" />
              <span>Close</span>
            </button>
          </form>
        </div>

        <div className="p-5">
          <pre
            role="region"
            aria-label="Structured portfolio JSON payload"
            tabIndex={0}
            className="m-0 max-h-[60dvh] overflow-auto rounded-xl border p-4 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--surface-alt)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <code>{JSON.stringify(profile, null, 2)}</code>
          </pre>
        </div>
      </dialog>
    </div>
  );
}
