import type { SampleResumeSummary } from '@resume-to-portfolio/shared';
import {
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useId, useState, type ChangeEvent, type DragEvent } from 'react';
import { ErrorBanner } from './ErrorBanner';

interface UploadStudioProps {
  samples: SampleResumeSummary[];
  samplesLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onFileSelected: (file: File) => void;
  onSampleSelected: (sampleId: string, sampleName: string) => void;
}

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function UploadStudio({
  samples,
  samplesLoading,
  errorMessage,
  onDismissError,
  onFileSelected,
  onSampleSelected,
}: UploadStudioProps) {
  const inputId = useId();
  const helpId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const visibleError = localError || errorMessage;

  const validateAndSubmit = (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    onDismissError();

    const isPdfName = file.name.toLowerCase().endsWith('.pdf');
    const isPdfMime = file.type === 'application/pdf' || file.type === 'application/x-pdf';
    if (!isPdfName && !isPdfMime) {
      setLocalError(
        `"${file.name}" is not a PDF document. Please select a valid .pdf resume file.`
      );
      return;
    }

    if (file.size === 0) {
      setLocalError(`"${file.name}" is empty (0 bytes). Please choose a non-empty PDF resume.`);
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setLocalError(
        `"${file.name}" exceeds the 10 MB limit. Please upload a compact PDF under 10 MB.`
      );
      return;
    }

    onFileSelected(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    validateAndSubmit(file);
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    validateAndSubmit(file);
  };

  return (
    <div className="fade-enter space-y-6">
      <section className="grid items-center gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent-soft-ink)',
            }}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>Zero Manual Data Entry</span>
          </div>

          <h1
            id="main-content"
            tabIndex={-1}
            className="studio-heading m-0 text-3xl font-extrabold tracking-tight sm:text-4xl"
            style={{ color: 'var(--ink)', lineHeight: 1.12 }}
          >
            Turn any PDF resume into a polished portfolio website.
          </h1>

          <p
            className="studio-prose m-0 max-w-[56ch] text-sm sm:text-base"
            style={{ color: 'var(--muted)' }}
          >
            Upload a text-based PDF resume and automatically get a responsive, accessible static
            portfolio website — complete with structured sections, clickable project links, and
            one-click HTML export.
          </p>

          <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
            {[
              { icon: Layers, text: 'Single & two-column PDF layout detection' },
              { icon: CheckCircle2, text: 'Omits absent sections — zero invented details' },
              { icon: ShieldCheck, text: 'Strict PDF validation & XSS-safe static output' },
              { icon: Download, text: 'Download standalone deploy-ready HTML file' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.text}
                  className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs sm:text-sm"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink)',
                  }}
                >
                  <Icon
                    size={16}
                    className="mt-0.5 shrink-0"
                    style={{ color: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-3 lg:col-span-6">
          {visibleError && (
            <ErrorBanner
              message={visibleError}
              onDismiss={() => {
                setLocalError(null);
                onDismissError();
              }}
            />
          )}

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            data-dragging={isDragging}
            className="dropzone-card p-6 text-center sm:p-8"
          >
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-soft-ink)',
              }}
              aria-hidden="true"
            >
              <FileUp size={26} />
            </div>

            <h2
              className="studio-heading m-0 mt-4 text-lg font-bold sm:text-xl"
              style={{ color: 'var(--ink)' }}
            >
              Upload your resume PDF
            </h2>
            <p id={helpId} className="m-0 mt-1.5 text-sm" style={{ color: 'var(--muted)' }}>
              Drag and drop your <code>.pdf</code> resume here, or browse from your device. Max 10 MB.
            </p>

            <input
              id={inputId}
              type="file"
              accept=".pdf,application/pdf"
              aria-describedby={helpId}
              onChange={handleInputChange}
              className="visually-hidden"
            />

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <label
                htmlFor={inputId}
                className="touch-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-opacity hover:opacity-95"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-ink)',
                }}
              >
                <FileUp size={17} aria-hidden="true" />
                <span>Choose PDF Resume</span>
              </label>
            </div>

            <p className="m-0 mt-3 text-xs" style={{ color: 'var(--muted)' }}>
              Works with ATS single-column, multi-column sidebar, and hyperlink-annotated PDFs.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="samples-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="samples-heading"
              className="studio-heading m-0 text-xl font-bold"
              style={{ color: 'var(--ink)' }}
            >
              Or try a synthetic demonstration resume
            </h2>
            <p className="m-0 mt-1 text-sm" style={{ color: 'var(--muted)' }}>
              Click Generate for instant 1-click transformation, or download a sample PDF to test drag-and-drop.
            </p>
          </div>
        </div>

        {samplesLoading ? (
          <div
            className="rounded-xl border p-5 text-sm"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--muted)',
            }}
          >
            Loading synthetic sample resumes…
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {samples.map((sample) => (
              <article
                key={sample.id}
                className="flex flex-col justify-between rounded-2xl border p-5"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--border)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-soft-ink)',
                      }}
                    >
                      <FileText size={13} aria-hidden="true" />
                      {sample.layoutHint}
                    </span>
                  </div>

                  <h3 className="m-0 mt-3 text-lg font-bold" style={{ color: 'var(--ink)' }}>
                    {sample.name}
                  </h3>
                  <p className="m-0 text-sm font-semibold" style={{ color: 'var(--accent)' }}>
                    {sample.headline}
                  </p>
                  <p className="studio-prose m-0 mt-2 text-sm" style={{ color: 'var(--muted)' }}>
                    {sample.description}
                  </p>

                  <ul className="m-0 mt-3 list-none space-y-1 p-0 text-xs" style={{ color: 'var(--muted)' }}>
                    {sample.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-1.5">
                        <CheckCircle2
                          size={13}
                          style={{ color: 'var(--accent)' }}
                          aria-hidden="true"
                        />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => onSampleSelected(sample.id, `${sample.name} PDF`)}
                    className="touch-btn flex-1 rounded-xl px-4 py-2 text-sm font-bold cursor-pointer border-0"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: 'var(--accent-ink)',
                    }}
                  >
                    Generate Portfolio
                  </button>
                  <a
                    href={`/api/samples/${encodeURIComponent(sample.id)}/pdf`}
                    download
                    aria-label={`Download ${sample.name} sample PDF`}
                    className="touch-btn inline-flex items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold no-underline"
                    style={{
                      backgroundColor: 'var(--surface-alt)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    <Download size={15} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
