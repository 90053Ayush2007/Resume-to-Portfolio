import PDFDocument from 'pdfkit';
import { describe, expect, it } from 'vitest';
import { analyzeDocumentLayout } from '../src/services/layoutAnalyzer.js';
import { extractPdfPages } from '../src/services/pdfExtractor.js';
import { parseResumeDocument } from '../src/services/resumeParser.js';
import { findSampleResume } from '../src/utils/sampleResumes.js';

function createMultiPageCompanyFirstPdf(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.font('Helvetica-Bold').fontSize(20).text('Meera Kulkarni');
    doc.font('Helvetica').fontSize(11).text('Platform Engineer');
    doc.text('meera@example.dev | leetcode.com/u/meera-k | github.com/meera-k');
    doc.moveDown();
    doc.font('Helvetica-Bold').fontSize(11).text('WORK EXPERIENCE');
    doc.font('Helvetica-Bold').fontSize(10).text('NovaGrid Systems');
    doc.font('Helvetica').fontSize(10).text('Backend Software Engineer | Jan 2023 - Present');
    doc.text('- Designed event-driven billing workers in TypeScript and PostgreSQL.');
    doc.fontSize(8).text('Page 1 of 2', 45, 780);

    doc.addPage();
    doc.font('Helvetica-Bold').fontSize(11).text('SKILLS');
    doc.font('Helvetica').fontSize(10).text('TypeScript, Go, Kubernetes, PostgreSQL');
    doc.fontSize(8).text('Page 2 of 2', 45, 780);

    doc.end();
  });
}

describe('resumeParser', () => {
  it('parses two-column synthetic resume with clickable annotation links and all sections', async () => {
    const sample = findSampleResume('alex-sharma')!;
    const buffer = await sample.buildPdf();
    const pages = await extractPdfPages(buffer);
    const analyzed = analyzeDocumentLayout(pages);
    const profile = parseResumeDocument(analyzed, sample.fileName);

    expect(profile.name).toBe('Alex Sharma');
    expect(profile.headline).toBe('Full Stack Developer');
    expect(profile.brandHandle).toBe('ALEX.DEV');
    expect(profile.contact.email).toBe('alex.sharma@example.dev');
    expect(profile.contact.location).toBe('Bengaluru, India');
    expect(profile.contact.links.some((l) => l.kind === 'github')).toBe(true);
    expect(profile.contact.links.some((l) => l.kind === 'linkedin')).toBe(true);
    expect(profile.about).toContain('Full stack engineer');
    expect(profile.skills.length).toBeGreaterThanOrEqual(2);
    expect(profile.experience.length).toBe(2);
    expect(profile.experience[0]?.isInternship).toBe(true);
    expect(profile.projects.length).toBe(2);
    expect(profile.projects[0]?.url).toContain('github.com/alex-sharma-dev/analytics-dashboard');
    expect(profile.education.length).toBe(1);
    expect(profile.education[0]?.grade).toContain('9.1/10');
    expect(profile.certifications.length).toBeGreaterThanOrEqual(2);
    expect(profile.certifications[0]?.url).toBeUndefined();
    expect(profile.meta.layoutType).toBe('multi-column');
    expect(profile.meta.omittedSections).toHaveLength(0);
  });

  it('parses single-column ATS resume cleanly', async () => {
    const sample = findSampleResume('priya-nair')!;
    const buffer = await sample.buildPdf();
    const pages = await extractPdfPages(buffer);
    const analyzed = analyzeDocumentLayout(pages);
    const profile = parseResumeDocument(analyzed, sample.fileName);

    expect(profile.name).toBe('Priya Nair');
    expect(profile.headline).toBe('AI & Backend Systems Engineer');
    expect(profile.about).toContain('high-throughput');
    expect(profile.contact.links.find((l) => l.kind === 'linkedin')?.url).toBe(
      'https://linkedin.com/in/priya-nair-ml'
    );
    expect(profile.meta.layoutType).toBe('single-column');
    expect(profile.experience.length).toBe(2);
    expect(profile.projects.length).toBe(2);
    expect(profile.projects[0]?.url).toBe('https://github.com/priya-nair-ml/docugraph');
    expect(profile.certifications.some((c) => c.kind === 'achievement')).toBe(true);
  });

  it('gracefully omits missing sections without inventing placeholder details', async () => {
    const sample = findSampleResume('rohan-verma')!;
    const buffer = await sample.buildPdf();
    const pages = await extractPdfPages(buffer);
    const analyzed = analyzeDocumentLayout(pages);
    const profile = parseResumeDocument(analyzed, sample.fileName);

    expect(profile.name).toBe('Rohan Verma');
    expect(profile.about).toBeUndefined();
    expect(profile.experience).toHaveLength(0);
    expect(profile.certifications).toHaveLength(0);
    expect(profile.skills.length).toBeGreaterThan(0);
    expect(profile.projects.length).toBe(2);
    expect(profile.education.length).toBe(1);
    expect(profile.meta.omittedSections).toEqual(['about', 'experience', 'certifications']);
  });

  it('handles multi-page PDFs, strips page footers, parses company-first entries, and classifies LeetCode links', async () => {
    const buffer = await createMultiPageCompanyFirstPdf();
    const pages = await extractPdfPages(buffer);
    const analyzed = analyzeDocumentLayout(pages);
    const profile = parseResumeDocument(analyzed, 'meera-resume.pdf');

    expect(profile.meta.pageCount).toBe(2);
    expect(profile.contact.links.some((l) => l.label === 'LeetCode')).toBe(true);
    expect(profile.experience).toHaveLength(1);
    expect(profile.experience[0]?.company).toBe('NovaGrid Systems');
    expect(profile.experience[0]?.role).toBe('Backend Software Engineer');
    expect(profile.experience[0]?.highlights[0]).not.toContain('Page 1 of 2');
    expect(profile.skills[0]?.items).toContain('Kubernetes');
  });
});
