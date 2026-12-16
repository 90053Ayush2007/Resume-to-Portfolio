import { describe, expect, it } from 'vitest';
import { analyzeDocumentLayout } from '../src/services/layoutAnalyzer.js';
import { extractPdfPages } from '../src/services/pdfExtractor.js';
import { parseResumeDocument } from '../src/services/resumeParser.js';
import { findSampleResume } from '../src/utils/sampleResumes.js';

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
});
