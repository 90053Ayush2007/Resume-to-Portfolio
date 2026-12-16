import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../middleware/errorHandler.js';
import type { ExtractedPage, PdfLinkAnnotation, PdfTextRun } from './layoutAnalyzer.js';

const require = createRequire(import.meta.url);
const pdfjsPkgDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
const workerUrl = pathToFileURL(path.join(pdfjsPkgDir, 'legacy', 'build', 'pdf.worker.mjs')).href;
const standardFontDataUrl =
  pathToFileURL(path.join(pdfjsPkgDir, 'standard_fonts')).href.replace(/\/?$/, '/');

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface PdfTextItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  fontName?: string;
}

interface PdfAnnotationLike {
  subtype?: string;
  url?: string;
  unsafeUrl?: string;
  rect?: number[];
}

function isBoldFont(fontName: string | undefined, styles: Record<string, { fontFamily?: string }>): boolean {
  const family = fontName ? styles[fontName]?.fontFamily ?? '' : '';
  const combined = `${fontName ?? ''} ${family}`;
  return /bold|black|heavy|semibold|demi|medi/i.test(combined);
}

/**
 * Extracts positioned text runs (including font size & boldness) and clickable
 * hyperlink annotations from a PDF buffer using PDF.js.
 */
export async function extractPdfPages(buffer: Buffer): Promise<ExtractedPage[]> {
  let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      standardFontDataUrl,
      useWorkerFetch: false,
      verbosity: pdfjsLib.VerbosityLevel.ERRORS,
    });

    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const errName = err instanceof Error ? err.name : '';
    const errMessage = err instanceof Error ? err.message : '';

    if (errName === 'PasswordException' || /password/i.test(errMessage)) {
      throw new AppError(
        422,
        'PASSWORD_PROTECTED_PDF',
        'This PDF is password-protected. Please upload an unlocked, text-based PDF resume.'
      );
    }

    throw new AppError(
      422,
      'CORRUPT_PDF',
      'Unable to read this PDF document. The file may be corrupted or use an unsupported encoding.'
    );
  }

  try {
    const pages: ExtractedPage[] = [];
    let nonWhitespaceChars = 0;

    for (let pageIndex = 1; pageIndex <= pdfDoc.numPages; pageIndex++) {
      const page = await pdfDoc.getPage(pageIndex);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const styles = (textContent.styles ?? {}) as Record<string, { fontFamily?: string }>;

      const runs: PdfTextRun[] = [];
      for (const rawItem of textContent.items) {
        const item = rawItem as PdfTextItemLike;
        if (typeof item.str !== 'string' || !Array.isArray(item.transform)) continue;

        const trimmedLen = item.str.replace(/\s+/g, '').length;
        nonWhitespaceChars += trimmedLen;
        if (item.str.length === 0) continue;

        const tx = item.transform[4] ?? 0;
        const ty = item.transform[5] ?? 0;
        const [vx, vy] = viewport.convertToViewportPoint(tx, ty);
        const fontSize = Math.hypot(item.transform[0] ?? 0, item.transform[1] ?? 0) || item.height || 10;
        const height = item.height && item.height > 0 ? item.height : fontSize;

        runs.push({
          str: item.str,
          x: vx,
          // Top-down baseline adjusted slightly toward top of text box
          y: vy - height * 0.85,
          width: item.width ?? 0,
          height,
          fontSize,
          isBold: isBoldFont(item.fontName, styles),
        });
      }

      const annotations = (await page.getAnnotations()) as PdfAnnotationLike[];
      const links: PdfLinkAnnotation[] = [];
      for (const annot of annotations) {
        if (annot.subtype !== 'Link') continue;
        const href = annot.url || annot.unsafeUrl;
        if (!href || !Array.isArray(annot.rect) || annot.rect.length < 4) continue;

        const [rx1, ry1] = viewport.convertToViewportPoint(
          annot.rect[0] ?? 0,
          annot.rect[1] ?? 0
        );
        const [rx2, ry2] = viewport.convertToViewportPoint(
          annot.rect[2] ?? 0,
          annot.rect[3] ?? 0
        );
        links.push({
          url: href,
          x1: Math.min(Number(rx1 ?? 0), Number(rx2 ?? 0)),
          y1: Math.min(Number(ry1 ?? 0), Number(ry2 ?? 0)),
          x2: Math.max(Number(rx1 ?? 0), Number(rx2 ?? 0)),
          y2: Math.max(Number(ry1 ?? 0), Number(ry2 ?? 0)),
        });
      }

      pages.push({
        pageNumber: pageIndex,
        width: viewport.width,
        height: viewport.height,
        runs,
        links,
      });
    }

    if (nonWhitespaceChars < 25) {
      throw new AppError(
        422,
        'EMPTY_OR_SCANNED_PDF',
        'No selectable text was found in this PDF. Scanned or image-only PDFs cannot be parsed — please export your resume as a text-based PDF.'
      );
    }

    return pages;
  } finally {
    await pdfDoc.cleanup();
  }
}
