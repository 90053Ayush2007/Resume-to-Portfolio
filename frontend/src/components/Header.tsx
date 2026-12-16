import { ArrowLeft, Monitor, Moon, Sparkles, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

function readInitialPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem('studio-color-scheme');
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
  return 'system';
}

function applyThemePreference(pref: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const contentValue = pref === 'system' ? 'light dark' : pref;
  if (meta) {
    meta.setAttribute('content', contentValue);
  }
  try {
    if (pref === 'system') {
      localStorage.removeItem('studio-color-scheme');
    } else {
      localStorage.setItem('studio-color-scheme', pref);
    }
  } catch {
    // Ignore storage persistence errors
  }
}

interface HeaderProps {
  hasPortfolio: boolean;
  onReset: () => void;
}

export function Header({ hasPortfolio, onReset }: HeaderProps) {
  const [theme, setTheme] = useState<ThemePreference>(readInitialPreference);

  useEffect(() => {
    applyThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== 'studio-color-scheme') return;
      if (event.newValue === 'light' || event.newValue === 'dark') {
        setTheme(event.newValue);
      } else {
        setTheme('system');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const themeOptions: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
    { value: 'system', label: 'System', icon: Monitor },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'color-mix(in oklab, var(--bg) 88%, transparent)',
      }}
    >
      <div className="studio-shell flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl font-bold"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)',
            }}
            aria-hidden="true"
          >
            <Sparkles size={20} />
          </div>
          <div>
            <p className="m-0 text-base font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
              Resume to Portfolio
            </p>
            <p className="m-0 text-xs" style={{ color: 'var(--muted)' }}>
              Automatic PDF-to-Static-Site Studio
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasPortfolio && (
            <button
              type="button"
              onClick={onReset}
              className="touch-btn inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--ink)',
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Upload Another Resume</span>
            </button>
          )}

          <fieldset
            className="m-0 flex items-center rounded-lg border p-1"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
            }}
          >
            <legend className="visually-hidden">Color theme preference</legend>
            {themeOptions.map((option) => {
              const Icon = option.icon;
              const selected = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme(option.value)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer border-0"
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-ink)',
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: 'var(--muted)',
                        }
                  }
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </fieldset>
        </div>
      </div>
    </header>
  );
}
