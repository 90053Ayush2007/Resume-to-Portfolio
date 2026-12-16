import type { PortfolioProfile } from '@resume-to-portfolio/shared';
import { describe, expect, it } from 'vitest';
import { generateStaticPortfolioHtml } from '../src/services/portfolioGenerator.js';

describe('portfolioGenerator', () => {
  it('escapes untrusted HTML content and strips unsafe javascript: URLs', () => {
    const profile: PortfolioProfile = {
      name: 'Taylor <script>alert(1)</script>',
      headline: 'Security Engineer',
      brandHandle: 'TAYLOR.DEV',
      about: 'Focused on <img src=x onerror=alert(2)> defensive engineering.',
      contact: {
        email: 'taylor@example.dev',
        links: [
          { label: 'Evil', url: 'javascript:alert(3)', kind: 'other' },
          { label: 'GitHub', url: 'https://github.com/taylor', kind: 'github' },
        ],
      },
      skills: [{ category: 'Core', items: ['TypeScript', '<b>Rust</b>'] }],
      experience: [],
      projects: [
        {
          name: 'Scanner',
          url: 'javascript:void(0)',
          techStack: ['Go'],
          highlights: ['Detects XSS vectors safely.'],
        },
      ],
      education: [],
      certifications: [],
      meta: {
        parserEngine: 'deterministic',
        sourceFileName: 'test.pdf',
        pageCount: 1,
        layoutType: 'single-column',
        presentSections: ['about', 'skills', 'projects', 'contact'],
        omittedSections: ['experience', 'education', 'certifications'],
        parseTimeMs: 12,
        wordCount: 45,
        linkCount: 1,
        parsedAt: '2026-12-16T00:00:00.000Z',
      },
    };

    const html = generateStaticPortfolioHtml(profile);

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('javascript:alert(3)');
    expect(html).not.toContain('javascript:void(0)');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('https://github.com/taylor');
    expect(html).toContain('data:image/svg+xml');
    // Omitted sections must not appear in nav or page sections
    expect(html).not.toContain('href="#experience"');
    expect(html).not.toContain('href="#education"');
    expect(html).not.toContain('href="#certifications"');
    expect(html).not.toContain('Work Experience');
  });
});
