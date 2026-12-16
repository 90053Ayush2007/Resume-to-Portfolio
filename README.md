# Resume to Portfolio — Build Your Digital Identity

An end-to-end full-stack web application that automatically transforms an uploaded PDF resume into a responsive, WCAG-accessible, standalone static portfolio website **with zero manual data entry**.

Built for the **Work2Hire Technical Screening Assessment (Campus Recruitment | Full Stack Engineering)**.

---

## Key Features

- **Zero-Manual-Entry Transformation**: Upload a `.pdf` resume (via drag-and-drop or file picker) and immediately view, inspect, share, or download a complete static portfolio website.
- **Coordinate-Aware PDF Parsing Engine**: Extracts text runs with `(x, y)` coordinates, font sizes, bold weights, and **embedded clickable PDF hyperlink annotations** (`mailto:`, GitHub, LinkedIn, project URLs) using `pdfjs-dist`.
- **Single & Multi-Column Resume Support**: Detects vertical sidebar gutters on two-column resumes without misclassifying single-column resumes that use right-aligned dates.
- **Zero-Hallucination & Graceful Section Omission**: Dynamically computes `presentSections` vs. `omittedSections`. Sections missing from the uploaded resume (e.g., Experience, About Me, or Certifications) are omitted from both the navigation bar and page body without empty placeholders or fabricated text.
- **Zero-Config Out-of-the-Box + Optional LLM Enhancement**: Runs 100% locally with zero API keys required via the deterministic parser. Optionally integrates with **Google Gemini** or **OpenAI** when configured in `.env`, with strict schema validation and automatic fallback.
- **Standalone Static HTML Export**: Generates a self-contained, XSS-escaped, responsive HTML5 portfolio file (`/p/:id` live preview and `/api/portfolios/:id/download` `.html` download) ready for GitHub Pages, Netlify Drop, or Vercel.
- **Defense-in-Depth Validation & Error Handling**: Validates file extensions, `%PDF-` magic bytes, 10 MB size cap, corrupted/encrypted PDFs, and image-only/scanned PDFs with clear, recoverable alerts.
- **Accessible & Responsive Design**: Semantic HTML landmarks, skip links, native `<dialog>` JSON inspector, keyboard-navigable controls, `prefers-reduced-motion` support, and Light/Dark/System themes.

---

## Screenshots

### 1. Upload Studio (Desktop)
![Upload Studio Desktop](docs/screenshots/01-upload-studio-desktop.png)

### 2. Generated Portfolio Website (Desktop — Light Mode)
![Generated Portfolio Desktop](docs/screenshots/02-generated-portfolio-desktop.png)

### 3. Generated Portfolio Website (Desktop — Dark Mode)
![Generated Portfolio Dark Mode](docs/screenshots/04-generated-portfolio-dark.png)

### 4. Standalone Static HTML Output (`/p/:id`) & Mobile View (`390px`)
| Standalone Static Site | Mobile Responsive (`390px`) |
| --- | --- |
| ![Standalone Static Portfolio](docs/screenshots/05-standalone-static-portfolio.png) | ![Generated Portfolio Mobile](docs/screenshots/06-generated-portfolio-mobile.png) |

### 5. Structured JSON & Section Audit Dialog
![JSON Inspector Modal](docs/screenshots/03-json-inspector-modal.png)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js (>=20), Express 5, TypeScript, Multer, Zod 4 |
| **PDF Processing** | `pdfjs-dist` (coordinate & hyperlink annotation extraction), `pdfkit` (synthetic demo PDF generation) |
| **Shared Contracts** | `@resume-to-portfolio/shared` workspace package (Zod schemas, URL sanitization, visibility logic) |
| **Testing** | Vitest, Supertest, Testing Library (`@testing-library/react`) |

---

## Project Structure

```text
Resume-to-Portfolio/
├── package.json                     # npm workspaces & root scripts
├── .env.example                     # Environment variable template (no secrets committed)
├── docs/
│   ├── architecture.md              # Pipeline architecture & design decisions
│   └── screenshots/                 # Real browser screenshots (desktop, dark, mobile, modal)
├── shared/
│   └── src/portfolioSchema.ts       # Shared Zod schemas, sanitizeUrl(), section visibility rules
├── backend/
│   ├── src/
│   │   ├── app.ts                   # Express app factory & security headers
│   │   ├── config/env.ts            # Environment loader with zero-config defaults
│   │   ├── middleware/
│   │   │   ├── upload.ts            # Multer memory upload + %PDF- magic-byte validation
│   │   │   └── errorHandler.ts      # Structured JSON API error handler
│   │   ├── services/
│   │   │   ├── pdfExtractor.ts      # PDF.js positioned text + hyperlink annotation extraction
│   │   │   ├── layoutAnalyzer.ts    # Single vs. two-column detection & reading-order builder
│   │   │   ├── resumeParser.ts      # Deterministic section segmentation & entity extraction
│   │   │   ├── llmRefiner.ts        # Optional Gemini/OpenAI refiner with automatic fallback
│   │   │   ├── portfolioGenerator.ts# Self-contained, XSS-safe static HTML5 compiler
│   │   │   ├── portfolioStore.ts    # Bounded in-memory LRU store (database-free)
│   │   │   └── portfolioPipeline.ts # Orchestrates the full PDF-to-portfolio pipeline
│   │   ├── routes/                  # /api/health, /api/samples, /api/portfolios
│   │   └── utils/
│   │       ├── htmlEscape.ts        # HTML entity escaping & safe filename slugification
│   │       └── sampleResumes.ts     # Synthetic anonymised demo resume PDFs
│   └── tests/                       # Unit + Supertest API integration tests
└── frontend/
    └── src/
        ├── App.tsx                  # View state management (Upload -> Processing -> Portfolio)
        ├── styles/tokens.css        # Light/Dark/System CSS tokens (light-dark() + fallback)
        ├── services/api.ts          # Typed API client
        ├── components/
        │   ├── Header.tsx           # Studio header & theme switcher
        │   ├── UploadStudio.tsx     # Drag-and-drop upload & synthetic sample gallery
        │   ├── ProcessingStage.tsx  # Accessible multi-step pipeline progress indicator
        │   ├── ErrorBanner.tsx      # Recoverable validation/processing alert banner
        │   ├── PortfolioPreviewShell.tsx # Viewport toggle, JSON inspector dialog, HTML export
        │   └── PortfolioRenderer.tsx# Generated portfolio website component
        └── tests/app.test.tsx       # Frontend component & security rendering tests
```

---

## Setup & Execution Instructions

### Prerequisites
- **Node.js v20+** (tested on Node v24) and **npm v10+**

### 1. Install Dependencies
From the repository root:

```bash
npm install
```

### 2. Environment Configuration (Optional)
The application works out of the box **with zero `.env` configuration**. If you want to customize ports or enable optional LLM-assisted structuring:

```bash
cp .env.example .env
```

Available options in `.env`:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Backend Express API port |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin in dev mode |
| `MAX_PDF_SIZE_MB` | `10` | Maximum uploaded PDF size in MB |
| `LLM_PROVIDER` | `none` | Optional: `none`, `gemini`, or `openai` |
| `GEMINI_API_KEY` | `""` | Google Gemini API key (only used when `LLM_PROVIDER=gemini`) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model ID |
| `OPENAI_API_KEY` | `""` | OpenAI API key (only used when `LLM_PROVIDER=openai`) |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model ID |

> **Security Note:** Never commit `.env` or real API keys to Git. `.env` is excluded in `.gitignore`.

### 3. Run in Development Mode
Starts both the Express backend (`http://localhost:5000`) and Vite React frontend (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

### 4. Production Build & Single-Server Run
Builds `shared`, `backend`, and `frontend`, then serves the entire app from one Express server on `http://localhost:5000`:

```bash
npm run build
npm start
```

### 5. Run Typechecks & Automated Tests

```bash
npm run typecheck
npm test
```

---

## API Reference

| Method & Endpoint | Description |
| --- | --- |
| `GET /api` | Self-documenting JSON directory of all available REST endpoints. |
| `GET /api/health` | Service status and active parser mode (`deterministic` or `hybrid-*`). |
| `GET /api/samples` | Lists the 3 synthetic anonymised sample resumes (`alex-sharma`, `priya-nair`, `rohan-verma`). |
| `GET /api/samples/:id/pdf` | Downloads a sample resume as a genuine `.pdf` document for drag-and-drop testing. |
| `POST /api/samples/:id/generate` | Runs the full pipeline on a sample resume and returns the generated portfolio payload. |
| `POST /api/portfolios/generate` | Accepts `multipart/form-data` (`resume` field), validates & parses the PDF, compiles static HTML, and returns `201 Created` with `id`, `profile`, `standaloneUrl`, and `downloadUrl`. |
| `GET /api/portfolios/:id` | Retrieves structured JSON metadata for a generated portfolio. |
| `GET /p/:id` | Serves the compiled standalone static HTML5 portfolio directly in the browser. |
| `GET /api/portfolios/:id/download` | Downloads the self-contained `<name>-portfolio.html` file. |

---

## Brief Explanation of Implementation Approach

1. **Spatial PDF Extraction over Raw Text Dumping**: Standard PDF text dumpers concatenate adjacent columns horizontally on two-column resumes. Using `pdfjs-dist` text coordinates and font metadata, `layoutAnalyzer.ts` detects vertical column gutters, reconstructs accurate reading order, and associates clickable PDF link annotations (such as hidden GitHub or project URLs) with their matching lines.
2. **Deterministic Parsing First, Optional LLM Second**: Relying strictly on external LLM keys causes friction during local evaluation. Our heuristic parser segments sections via normalized heading patterns, merges wrapped bullet lines, separates roles/companies/dates, and strictly avoids inventing unstated details. An optional LLM refinement pass (`llmRefiner.ts`) can be toggled via `.env` and validates responses with Zod before merging.
3. **Static HTML Compilation & Security**: Both the interactive React preview (`PortfolioRenderer.tsx`) and the backend static compiler (`portfolioGenerator.ts`) share the exact `@resume-to-portfolio/shared` schema, sanitize every extracted URL (`http`, `https`, `mailto`, `tel` only), escape HTML entities, and dynamically render only sections present in the resume.

See [`docs/architecture.md`](docs/architecture.md) for a deeper technical breakdown.
