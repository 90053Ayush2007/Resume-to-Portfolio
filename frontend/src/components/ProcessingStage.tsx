import { CheckCircle2, FileSearch, Layers, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ProcessingStageProps {
  fileName: string;
}

const PIPELINE_STEPS = [
  { label: 'Validating PDF signature & text layer', icon: FileSearch },
  { label: 'Analyzing single/multi-column layout & hyperlinks', icon: Layers },
  { label: 'Structuring skills, experience, projects & education', icon: Sparkles },
  { label: 'Compiling standalone responsive static HTML portfolio', icon: CheckCircle2 },
] as const;

export function ProcessingStage({ fileName }: ProcessingStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev));
    }, 320);
    return () => window.clearInterval(timer);
  }, []);

  const progressValue = Math.round(((activeIndex + 1) / PIPELINE_STEPS.length) * 100);

  return (
    <section
      aria-labelledby="processing-heading"
      className="fade-enter mx-auto max-w-2xl rounded-2xl border p-6 sm:p-8"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <h2 id="processing-heading" className="studio-heading m-0 text-xl font-bold" style={{ color: 'var(--ink)' }}>
        Building portfolio from <span style={{ color: 'var(--accent)' }}>{fileName}</span>
      </h2>
      <p className="m-0 mt-1.5 text-sm" style={{ color: 'var(--muted)' }}>
        Zero manual data entry — automatically extracting and organizing every section.
      </p>

      <div className="mt-5">
        <label htmlFor="pipeline-progress" className="visually-hidden">
          Portfolio generation progress
        </label>
        <progress
          id="pipeline-progress"
          value={progressValue}
          max={100}
          className="h-2.5 w-full overflow-hidden rounded-full"
        />
      </div>

      <ol className="m-0 mt-5 grid list-none gap-3 p-0">
        {PIPELINE_STEPS.map((step, index) => {
          const Icon = step.icon;
          const isComplete = index < activeIndex;
          const isCurrent = index === activeIndex;
          return (
            <li
              key={step.label}
              className="flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm"
              style={{
                borderColor: isCurrent ? 'var(--accent)' : 'var(--border)',
                backgroundColor: isCurrent
                  ? 'color-mix(in oklab, var(--accent-soft) 35%, var(--surface))'
                  : 'var(--surface-alt)',
                color: isComplete || isCurrent ? 'var(--ink)' : 'var(--muted)',
              }}
            >
              <Icon
                size={18}
                aria-hidden="true"
                style={{ color: isComplete || isCurrent ? 'var(--accent)' : 'var(--muted)' }}
              />
              <span className="font-medium">{step.label}</span>
              <span className="ml-auto text-xs font-semibold">
                {isComplete ? 'Done' : isCurrent ? 'Running…' : 'Queued'}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="visually-hidden" role="status" aria-live="polite">
        Processing resume {fileName}: {PIPELINE_STEPS[activeIndex]?.label}
      </p>
    </section>
  );
}
