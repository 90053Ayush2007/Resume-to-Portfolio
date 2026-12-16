import type {
  GeneratedPortfolioPayload,
  SampleResumeSummary,
} from '@resume-to-portfolio/shared';

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'REQUEST_FAILED', status = 500) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

interface ErrorResponseShape {
  error?: {
    code?: string;
    message?: string;
  };
}

async function parseErrorResponse(response: Response): Promise<ApiRequestError> {
  try {
    const body = (await response.json()) as ErrorResponseShape;
    const message =
      body.error?.message || `Request failed with HTTP status ${response.status}.`;
    const code = body.error?.code || 'REQUEST_FAILED';
    return new ApiRequestError(message, code, response.status);
  } catch {
    return new ApiRequestError(
      `Server returned unexpected status ${response.status}.`,
      'NETWORK_OR_PARSE_ERROR',
      response.status
    );
  }
}

export async function fetchSampleResumes(): Promise<SampleResumeSummary[]> {
  const response = await fetch('/api/samples');
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  const data = (await response.json()) as { samples: SampleResumeSummary[] };
  return data.samples;
}

export async function uploadResumePdf(file: File): Promise<GeneratedPortfolioPayload> {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await fetch('/api/portfolios/generate', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as GeneratedPortfolioPayload;
}

export async function generateSamplePortfolio(
  sampleId: string
): Promise<GeneratedPortfolioPayload> {
  const response = await fetch(`/api/samples/${encodeURIComponent(sampleId)}/generate`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as GeneratedPortfolioPayload;
}
