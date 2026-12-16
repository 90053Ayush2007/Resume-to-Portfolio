import { describe, expect, it } from 'vitest';
import { analyzeDocumentLayout, type ExtractedPage } from '../src/services/layoutAnalyzer.js';

describe('layoutAnalyzer', () => {
  it('keeps single-column resumes with right-aligned dates as single-column', () => {
    const page: ExtractedPage = {
      pageNumber: 1,
      width: 595,
      height: 842,
      links: [],
      runs: [
        { str: 'Priya Nair', x: 42, y: 40, width: 110, height: 18, fontSize: 18, isBold: true },
        { str: 'EXPERIENCE', x: 42, y: 90, width: 85, height: 11, fontSize: 11, isBold: true },
        { str: 'Backend Engineer — FinPulse', x: 42, y: 112, width: 170, height: 10, fontSize: 10, isBold: true },
        { str: 'Jun 2024 - Dec 2024', x: 430, y: 112, width: 110, height: 10, fontSize: 10, isBold: false },
        { str: '- Built async PDF workers handling 15,000 docs/hour across distributed queues.', x: 42, y: 128, width: 460, height: 10, fontSize: 10, isBold: false },
        { str: '- Reduced p95 latency from 420ms to 115ms via Redis caching.', x: 42, y: 144, width: 430, height: 10, fontSize: 10, isBold: false },
      ],
    };

    const analyzed = analyzeDocumentLayout([page]);
    expect(analyzed.layoutType).toBe('single-column');
    expect(analyzed.lines[2]?.text).toContain('Backend Engineer — FinPulse');
    expect(analyzed.lines[2]?.text).toContain('Jun 2024 - Dec 2024');
  });

  it('detects two-column sidebar layout below full-width header and preserves reading order', () => {
    const page: ExtractedPage = {
      pageNumber: 1,
      width: 595,
      height: 842,
      links: [
        { url: 'https://github.com/alex-dev', x1: 42, y1: 68, x2: 92, y2: 80 },
      ],
      runs: [
        // Top header spanning across split
        { str: 'Alex Sharma — Full Stack Developer in Bengaluru', x: 42, y: 40, width: 390, height: 18, fontSize: 18, isBold: true },
        { str: 'GitHub', x: 42, y: 68, width: 45, height: 10, fontSize: 10, isBold: false },

        // Left sidebar (x: 42..180)
        { str: 'SKILLS', x: 42, y: 140, width: 60, height: 11, fontSize: 11, isBold: true },
        { str: 'TypeScript, Python, SQL', x: 42, y: 158, width: 130, height: 9, fontSize: 9, isBold: false },
        { str: 'React, Next.js, Node.js', x: 42, y: 174, width: 130, height: 9, fontSize: 9, isBold: false },
        { str: 'EDUCATION', x: 42, y: 210, width: 70, height: 11, fontSize: 11, isBold: true },
        { str: 'NIT Computer Science', x: 42, y: 228, width: 125, height: 9, fontSize: 9, isBold: false },
        { str: 'B.Tech 2021 - 2025', x: 42, y: 244, width: 115, height: 9, fontSize: 9, isBold: false },

        // Right main column (x: 230..540)
        { str: 'EXPERIENCE', x: 230, y: 140, width: 85, height: 11, fontSize: 11, isBold: true },
        { str: 'Software Intern | CloudScale', x: 230, y: 158, width: 180, height: 10, fontSize: 10, isBold: true },
        { str: '- Built scalable REST APIs', x: 230, y: 174, width: 190, height: 9, fontSize: 9, isBold: false },
        { str: 'PROJECTS', x: 230, y: 210, width: 70, height: 11, fontSize: 11, isBold: true },
        { str: 'Analytics Dashboard', x: 230, y: 228, width: 140, height: 10, fontSize: 10, isBold: true },
        { str: '- Real-time telemetry charts', x: 230, y: 244, width: 185, height: 9, fontSize: 9, isBold: false },
      ],
    };

    const analyzed = analyzeDocumentLayout([page]);
    expect(analyzed.layoutType).toBe('multi-column');

    const texts = analyzed.lines.map((l) => l.text);
    expect(texts.indexOf('SKILLS')).toBeLessThan(texts.indexOf('EXPERIENCE'));
    expect(texts.indexOf('NIT Computer Science')).toBeLessThan(texts.indexOf('EXPERIENCE'));
    expect(analyzed.links[0]?.matchedText).toBe('GitHub');
  });
});
