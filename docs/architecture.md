# Architecture & Implementation Approach

This document explains the technical design behind **Resume to Portfolio** so reviewers and interviewers can quickly inspect every stage of the pipeline, data boundaries, security controls, and extension points.

## 1. End-to-End Pipeline

```
PDF Upload (multipart/form-data)
  │
  ▼
[1. Upload & Signature Guard] ──► Rejects missing/empty/oversized/non-PDF/%PDF- magic mismatch
  │
  ▼
[2. PDF.js Extractor] ──────────► Extracts text runs (x, y, width, height, fontSize, isBold)
  │                                + clickable hyperlink annotations (mailto, GitHub, LinkedIn)
  │                                + rejects password-protected / corrupt / image-only PDFs
  ▼
[3. Spatial Layout Analyzer] ───► Detects vertical column gutters (single vs. 2-column sidebar)
  │                                Reconstructs natural reading-order lines & preserves font hints
  ▼
[4. Deterministic Parser] ──────► Zero-hallucination section segmentation & entity extraction
  │                                Computes presentSections vs. omittedSections dynamically
  ▼
[5. Optional LLM Refiner] ──────► Off by default (LLM_PROVIDER=none); refines JSON via Gemini/OpenAI
  │                                when API key is set, with Zod validation & automatic fallback
  ▼
[6. Static HTML Compiler] ──────► Generates standalone, XSS-escaped, WCAG-accessible HTML5 + CSS
  │
  ▼
[7. React Preview + Export] ────► Renders live portfolio preview, Desktop/Mobile frame switch,
                                  standalone /p/:id view, JSON audit dialog, and .html download
```

## 2. Key Engineering Decisions

### Coordinate-Aware Multi-Column Detection (`layoutAnalyzer.ts`)
Naive text extraction merges left-sidebar text and right-main-column text onto the same line. Instead, `pdfExtractor.ts` pulls each PDF text run's viewport coordinates and font metadata. `layoutAnalyzer.ts` searches for a continuous vertical whitespace gutter in the body region while ensuring right-aligned dates on single-column resumes do not trigger false column splits. When a two-column resume is detected, full-width header lines are emitted first, followed by the left column top-to-bottom and then the right column top-to-bottom.

### Zero-Hallucination & Graceful Omission (`portfolioSchema.ts` & `resumeParser.ts`)
`computeSectionVisibility()` inspects the parsed `PortfolioProfile` and calculates `presentSections` and `omittedSections`. Both the React portfolio renderer (`PortfolioRenderer.tsx`) and the static HTML compiler (`portfolioGenerator.ts`) build their navigation menus and page sections solely from `presentSections`, ensuring missing sections never appear as empty shells or fabricated placeholders.

### Zero-Config Out-of-the-Box + Optional LLM Enhancement (`llmRefiner.ts`)
Evaluators can run the application immediately with zero API keys or external accounts. When `LLM_PROVIDER=gemini` or `LLM_PROVIDER=openai` and the corresponding key are provided via environment variables, the refiner runs with strict JSON schema validation and automatically falls back to the deterministic result on network failure or timeout.

### Defense-in-Depth Security
- **Upload Integrity**: Validates both `.pdf` MIME/extension and raw `%PDF-` file header bytes (`upload.ts`).
- **URL Allowlisting**: `sanitizeUrl()` permits only `http:`, `https:`, `mailto:`, and `tel:`, stripping `javascript:` or `data:` payloads extracted from untrusted PDFs.
- **Static HTML Escaping**: `escapeHtml()` encodes all dynamic text before embedding it into the compiled HTML document, served with `X-Content-Type-Options: nosniff` and a restrictive `Content-Security-Policy`.

## 3. Quick Extension Guide (Interview Walkthrough)

| Desired Change | Primary File(s) |
| --- | --- |
| Add a new resume section or heading synonym | `shared/src/portfolioSchema.ts` & `backend/src/services/resumeParser.ts` (`SECTION_PATTERNS`) |
| Adjust portfolio color palette or typography | `frontend/src/styles/tokens.css` & `backend/src/services/portfolioGenerator.ts` |
| Swap or extend LLM provider | `backend/src/services/llmRefiner.ts` |
| Add a new synthetic demo resume | `backend/src/utils/sampleResumes.ts` (`SAMPLE_RESUMES`) |
| Adjust file size or upload constraints | `backend/src/config/env.ts` & `backend/src/middleware/upload.ts` |
