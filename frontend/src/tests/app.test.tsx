import type { PortfolioProfile } from '@resume-to-portfolio/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PortfolioPreviewShell } from '../components/PortfolioPreviewShell';
import { PortfolioRenderer } from '../components/PortfolioRenderer';
import { UploadStudio } from '../components/UploadStudio';

const MINIMAL_PROFILE: PortfolioProfile = {
  name: 'Rohan Verma',
  headline: 'Frontend Developer',
  brandHandle: 'ROHAN.DEV',
  contact: {
    email: 'rohan@example.dev',
    location: 'Pune, India',
    links: [
      { label: 'GitHub', url: 'https://github.com/rohan-ui', kind: 'github' },
      { label: 'Unsafe', url: 'javascript:alert(1)', kind: 'other' },
    ],
  },
  skills: [{ category: 'Frontend', items: ['React', 'TypeScript'] }],
  experience: [],
  projects: [
    {
      name: 'Kanban Board',
      url: 'javascript:void(0)',
      techStack: ['React'],
      highlights: ['Keyboard accessible workflow.'],
    },
  ],
  education: [
    {
      institution: 'PICT Pune',
      degree: 'B.E. IT',
      duration: '2022 - 2026',
      details: [],
    },
  ],
  certifications: [],
  meta: {
    parserEngine: 'deterministic',
    sourceFileName: 'rohan.pdf',
    pageCount: 1,
    layoutType: 'single-column',
    presentSections: ['skills', 'projects', 'education', 'contact'],
    omittedSections: ['about', 'experience', 'certifications'],
    parseTimeMs: 14,
    wordCount: 92,
    linkCount: 1,
    parsedAt: '2026-12-16T00:00:00.000Z',
  },
};

describe('UploadStudio & PortfolioRenderer', () => {
  it('shows accessible validation error when a non-PDF file is selected', () => {
    const onFileSelected = vi.fn();
    render(
      <UploadStudio
        samples={[]}
        samplesLoading={false}
        errorMessage={null}
        onDismissError={vi.fn()}
        onFileSelected={onFileSelected}
        onSampleSelected={vi.fn()}
      />
    );

    const fileInput = screen.getByLabelText(/choose pdf resume/i);
    const badFile = new File(['hello world'], 'resume.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(onFileSelected).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/not a pdf document/i);
  });

  it('renders present portfolio sections while hiding omitted sections and blocking unsafe URLs', () => {
    render(<PortfolioRenderer profile={MINIMAL_PROFILE} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Rohan Verma/);
    expect(screen.getByText('Frontend')).toBeInTheDocument();
    expect(screen.getByText('Kanban Board')).toBeInTheDocument();
    expect(screen.getByText('PICT Pune')).toBeInTheDocument();

    // Missing sections must NOT be rendered
    expect(screen.queryByText(/About Me/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Work Experience/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Certifications/i)).not.toBeInTheDocument();

    // Unsafe javascript: links must be stripped
    expect(screen.queryByText('Unsafe')).not.toBeInTheDocument();
    const links = screen.getAllByRole('link');
    for (const link of links) {
      expect(link.getAttribute('href') ?? '').not.toMatch(/^javascript:/i);
    }
  });

  it('displays extraction telemetry and HTML/JSON export links in PortfolioPreviewShell', () => {
    render(
      <PortfolioPreviewShell
        data={{
          id: 'abc123',
          profile: MINIMAL_PROFILE,
          standaloneUrl: '/p/abc123',
          downloadUrl: '/api/portfolios/abc123/download',
        }}
      />
    );

    expect(screen.getByText(/Parsed in 14ms/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Static Site/i })).toHaveAttribute('href', '/p/abc123');
    expect(screen.getByRole('link', { name: /Download HTML/i })).toHaveAttribute(
      'href',
      '/api/portfolios/abc123/download'
    );
  });
});
