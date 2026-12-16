export interface PdfTextRun {
  str: string;
  x: number;
  y: number; // Top-down coordinate (0 at top of page)
  width: number;
  height: number;
  fontSize: number;
  isBold: boolean;
}

export interface PdfLinkAnnotation {
  pageNumber?: number;
  url: string;
  x1: number;
  y1: number; // Top-down
  x2: number;
  y2: number;
  matchedText?: string;
}

export interface ExtractedPage {
  pageNumber: number;
  width: number;
  height: number;
  runs: PdfTextRun[];
  links: PdfLinkAnnotation[];
}

export interface ReconstructedLine {
  text: string;
  pageNumber: number;
  y: number;
  xMin: number;
  xMax: number;
  maxFontSize: number;
  isBold: boolean;
  column: 'full' | 'left' | 'right';
}

export interface AnalyzedDocument {
  lines: ReconstructedLine[];
  links: PdfLinkAnnotation[];
  layoutType: 'single-column' | 'multi-column';
  pageCount: number;
  rawText: string;
}

const DATE_OR_SHORT_META_REGEX =
  /^(\d{1,2}\/)?(20\d{2}|19\d{2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|present|current|ongoing)\b/i;

const PAGE_FOOTER_NOISE_RE = /^(?:page\s+\d+(?:\s+of\s+\d+)?|\d+\s*(?:of|\/)\s*\d+)$/i;

function groupRunsIntoLines(
  runs: PdfTextRun[],
  pageNumber: number,
  column: 'full' | 'left' | 'right'
): ReconstructedLine[] {
  if (runs.length === 0) return [];

  const sorted = [...runs].sort((a, b) => (a.y !== b.y ? a.y - b.y : a.x - b.x));
  const buckets: PdfTextRun[][] = [];

  for (const run of sorted) {
    if (!run.str.trim()) continue;
    const lastBucket = buckets[buckets.length - 1];
    if (!lastBucket) {
      buckets.push([run]);
      continue;
    }
    const avgY = lastBucket.reduce((sum, item) => sum + item.y, 0) / lastBucket.length;
    const refHeight = Math.max(8, lastBucket[0]!.height || lastBucket[0]!.fontSize || 10);
    const tolerance = Math.max(3, refHeight * 0.48);

    if (Math.abs(run.y - avgY) <= tolerance) {
      lastBucket.push(run);
    } else {
      buckets.push([run]);
    }
  }

  return buckets
    .map((bucket) => {
      const ordered = [...bucket].sort((a, b) => a.x - b.x);
      let text = '';
      let prevEnd = 0;
      let totalChars = 0;
      let boldChars = 0;
      let maxFontSize = 0;
      let xMin = Number.POSITIVE_INFINITY;
      let xMax = 0;
      let ySum = 0;

      for (let i = 0; i < ordered.length; i++) {
        const run = ordered[i]!;
        const piece = run.str;
        const cleanLen = piece.trim().length;
        totalChars += cleanLen;
        if (run.isBold) boldChars += cleanLen;
        if (run.fontSize > maxFontSize) maxFontSize = run.fontSize;
        xMin = Math.min(xMin, run.x);
        xMax = Math.max(xMax, run.x + run.width);
        ySum += run.y;

        if (i === 0) {
          text = piece;
          prevEnd = run.x + Math.max(run.width, 0);
          continue;
        }

        const gap = run.x - prevEnd;
        const approxCharWidth = Math.max(3.5, (run.fontSize || 10) * 0.45);
        const endsWithSpace = /\s$/.test(text);
        const startsWithSpace = /^\s/.test(piece);
        const startsWithPunct = /^[,.;:!?)]/.test(piece);

        if (!endsWithSpace && !startsWithSpace) {
          if (gap > approxCharWidth * 5) {
            // Preserve visual column separation for right-aligned dates/locations on the same line
            text += '   ';
          } else if (gap > approxCharWidth * 0.25 && !startsWithPunct) {
            text += ' ';
          }
        }
        text += piece;
        prevEnd = Math.max(prevEnd, run.x + Math.max(run.width, 0));
      }

      const normalized = text.replace(/[ \t]{4,}/g, '   ').trim();
      return {
        text: normalized,
        pageNumber,
        y: ySum / ordered.length,
        xMin: Number.isFinite(xMin) ? xMin : 0,
        xMax,
        maxFontSize,
        isBold: totalChars > 0 && boldChars / totalChars >= 0.55,
        column,
      };
    })
    .filter((line) => line.text.length > 0 && !PAGE_FOOTER_NOISE_RE.test(line.text));
}

interface ColumnDetection {
  isTwoColumn: boolean;
  splitX: number;
  headerCutoffY: number;
}

function detectTwoColumnLayout(page: ExtractedPage): ColumnDetection {
  const runs = page.runs.filter((r) => r.str.trim().length > 0);
  if (runs.length < 10 || page.width <= 0) {
    return { isTwoColumn: false, splitX: 0, headerCutoffY: 0 };
  }

  // Test both full-page two-column and two-column below top header band (top 28%)
  const candidateCutoffs = [0, page.height * 0.14, page.height * 0.22, page.height * 0.28];
  let best: ColumnDetection = { isTwoColumn: false, splitX: 0, headerCutoffY: 0 };
  let bestScore = 0;

  for (const cutoffY of candidateCutoffs) {
    const bodyRuns = runs.filter((r) => r.y >= cutoffY);
    if (bodyRuns.length < 8) continue;

    for (let ratio = 0.28; ratio <= 0.58; ratio += 0.02) {
      const splitX = page.width * ratio;
      const gutterHalf = 6;

      let crossing = 0;
      const leftRuns: PdfTextRun[] = [];
      const rightRuns: PdfTextRun[] = [];

      for (const run of bodyRuns) {
        const start = run.x;
        const end = run.x + Math.max(run.width, 1);
        if (start < splitX - gutterHalf && end > splitX + gutterHalf) {
          crossing++;
        } else if (end <= splitX + gutterHalf) {
          leftRuns.push(run);
        } else {
          rightRuns.push(run);
        }
      }

      if (crossing / bodyRuns.length > 0.05) continue;

      const leftLines = groupRunsIntoLines(leftRuns, page.pageNumber, 'left');
      const rightLines = groupRunsIntoLines(rightRuns, page.pageNumber, 'right');

      if (leftLines.length < 5 || rightLines.length < 5) continue;

      // Reject single-column resumes whose only "right column" is short right-aligned dates
      const substantialRight = rightLines.filter(
        (line) => !DATE_OR_SHORT_META_REGEX.test(line.text) && line.text.length >= 6
      );
      const substantialLeft = leftLines.filter(
        (line) => !DATE_OR_SHORT_META_REGEX.test(line.text) && line.text.length >= 6
      );

      if (substantialRight.length < 4 || substantialLeft.length < 4) continue;

      // Verify overlapping vertical span (columns run side by side, not stacked vertically)
      const leftMinY = Math.min(...leftLines.map((l) => l.y));
      const leftMaxY = Math.max(...leftLines.map((l) => l.y));
      const rightMinY = Math.min(...rightLines.map((l) => l.y));
      const rightMaxY = Math.max(...rightLines.map((l) => l.y));
      const overlapY = Math.max(0, Math.min(leftMaxY, rightMaxY) - Math.max(leftMinY, rightMinY));
      const minSpan = Math.min(leftMaxY - leftMinY, rightMaxY - rightMinY);

      if (minSpan <= 0 || overlapY / minSpan < 0.35) continue;

      const score =
        Math.min(leftLines.length, rightLines.length) * 2 - crossing * 10 - cutoffY * 0.01;
      if (score > bestScore) {
        bestScore = score;
        best = { isTwoColumn: true, splitX, headerCutoffY: cutoffY };
      }
    }
  }

  return best;
}

function attachLinkTextMatches(pages: ExtractedPage[]): PdfLinkAnnotation[] {
  const collected: PdfLinkAnnotation[] = [];

  for (const page of pages) {
    for (const link of page.links) {
      const overlappingRuns = page.runs.filter((run) => {
        const runRight = run.x + run.width;
        const runBottom = run.y + Math.max(run.height, 10);
        const horizontalOverlap = run.x <= link.x2 + 4 && runRight >= link.x1 - 4;
        const verticalOverlap = run.y <= link.y2 + 6 && runBottom >= link.y1 - 6;
        return horizontalOverlap && verticalOverlap;
      });

      const matchedText = overlappingRuns
        .sort((a, b) => a.x - b.x)
        .map((r) => r.str.trim())
        .filter(Boolean)
        .join(' ')
        .trim();

      collected.push({
        ...link,
        pageNumber: page.pageNumber,
        matchedText: matchedText || link.matchedText,
      });
    }
  }

  return collected;
}

/**
 * Reconstructs clean reading-order lines across single-column and multi-column
 * PDF pages while preserving font size, bold styling, and hyperlink annotations.
 */
export function analyzeDocumentLayout(pages: ExtractedPage[]): AnalyzedDocument {
  const allLines: ReconstructedLine[] = [];
  let hasMultiColumn = false;

  for (const page of pages) {
    const detection = detectTwoColumnLayout(page);

    if (!detection.isTwoColumn) {
      allLines.push(...groupRunsIntoLines(page.runs, page.pageNumber, 'full'));
      continue;
    }

    hasMultiColumn = true;
    const headerRuns = page.runs.filter((r) => r.y < detection.headerCutoffY);
    const bodyRuns = page.runs.filter((r) => r.y >= detection.headerCutoffY);

    const leftRuns = bodyRuns.filter((r) => r.x + r.width * 0.5 < detection.splitX);
    const rightRuns = bodyRuns.filter((r) => r.x + r.width * 0.5 >= detection.splitX);

    allLines.push(...groupRunsIntoLines(headerRuns, page.pageNumber, 'full'));
    allLines.push(...groupRunsIntoLines(leftRuns, page.pageNumber, 'left'));
    allLines.push(...groupRunsIntoLines(rightRuns, page.pageNumber, 'right'));
  }

  const links = attachLinkTextMatches(pages);
  const rawText = allLines.map((line) => line.text).join('\n');

  return {
    lines: allLines,
    links,
    layoutType: hasMultiColumn ? 'multi-column' : 'single-column',
    pageCount: pages.length,
    rawText,
  };
}
