import type {
  GeneratedPortfolioPayload,
  SampleResumeSummary,
} from '@resume-to-portfolio/shared';
import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { PortfolioPreviewShell } from './components/PortfolioPreviewShell';
import { ProcessingStage } from './components/ProcessingStage';
import { UploadStudio } from './components/UploadStudio';
import {
  ApiRequestError,
  fetchSampleResumes,
  generateSamplePortfolio,
  uploadResumePdf,
} from './services/api';

type ViewState =
  | { phase: 'upload' }
  | { phase: 'processing'; fileName: string }
  | { phase: 'portfolio'; payload: GeneratedPortfolioPayload };

export function App() {
  const [view, setView] = useState<ViewState>({ phase: 'upload' });
  const [samples, setSamples] = useState<SampleResumeSummary[]>([]);
  const [samplesLoading, setSamplesLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSampleResumes()
      .then((list) => {
        if (active) setSamples(list);
      })
      .catch(() => {
        // Non-blocking: upload zone still works even if samples endpoint is unavailable
      })
      .finally(() => {
        if (active) setSamplesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (view.phase === 'portfolio') {
      const { name, headline } = view.payload.profile;
      document.title = headline ? `${name} — ${headline} | Portfolio` : `${name} — Portfolio`;
    } else if (view.phase === 'processing') {
      document.title = `Generating Portfolio… | Resume to Portfolio`;
    } else {
      document.title = 'Resume to Portfolio — Build Your Digital Identity';
    }
  }, [view]);

  const handleFileUpload = async (file: File) => {
    setErrorMessage(null);
    setView({ phase: 'processing', fileName: file.name });

    try {
      const payload = await uploadResumePdf(file);
      setView({ phase: 'portfolio', payload });
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to reach the resume processing server. Please check that the backend is running.';
      setErrorMessage(message);
      setView({ phase: 'upload' });
    }
  };

  const handleSampleGenerate = async (sampleId: string, sampleName: string) => {
    setErrorMessage(null);
    setView({ phase: 'processing', fileName: sampleName });

    try {
      const payload = await generateSamplePortfolio(sampleId);
      setView({ phase: 'portfolio', payload });
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to generate portfolio from sample resume.';
      setErrorMessage(message);
      setView({ phase: 'upload' });
    }
  };

  const handleReset = () => {
    setErrorMessage(null);
    setView({ phase: 'upload' });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header hasPortfolio={view.phase === 'portfolio'} onReset={handleReset} />

      <main className="studio-shell flex-1 py-8 sm:py-10">
        {view.phase === 'upload' && (
          <UploadStudio
            samples={samples}
            samplesLoading={samplesLoading}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            onFileSelected={handleFileUpload}
            onSampleSelected={handleSampleGenerate}
          />
        )}

        {view.phase === 'processing' && <ProcessingStage fileName={view.fileName} />}

        {view.phase === 'portfolio' && <PortfolioPreviewShell data={view.payload} />}
      </main>
    </div>
  );
}

export default App;
