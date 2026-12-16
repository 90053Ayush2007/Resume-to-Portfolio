import type { SampleResumeSummary } from '@resume-to-portfolio/shared';
import PDFDocument from 'pdfkit';

export interface SampleResumeDefinition extends SampleResumeSummary {
  fileName: string;
  buildPdf: () => Promise<Buffer>;
}

function renderPdfBuffer(draw: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 42 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    draw(doc);
    doc.end();
  });
}

/**
 * Generates synthetic, anonymised demonstration resume PDFs in memory so
 * evaluators can test single-column, multi-column, and partial-section resumes
 * with zero personal data committed to the repository.
 */
export const SAMPLE_RESUMES: readonly SampleResumeDefinition[] = [
  {
    id: 'alex-sharma',
    name: 'Alex Sharma',
    headline: 'Full Stack Developer',
    description: '2-column layout with embedded links, internships, projects, skills, education & certifications.',
    layoutHint: 'Two-column modern PDF',
    highlights: ['2-column sidebar layout', 'Clickable PDF hyperlinks', 'All 7 portfolio sections'],
    fileName: 'alex-sharma-resume.pdf',
    buildPdf: () =>
      renderPdfBuffer((doc) => {
        // Full-width top header
        doc.font('Helvetica-Bold').fontSize(22).fillColor('#0f172a').text('Alex Sharma', 42, 38);
        doc.font('Helvetica').fontSize(12).fillColor('#1d4ed8').text('Full Stack Developer', 42, 64);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text('Bengaluru, India  |  alex.sharma@example.dev  |  +91 98765 43210', 42, 82);

        const linkY = 98;
        doc.fillColor('#1d4ed8').text('GitHub', 42, linkY, {
          link: 'https://github.com/alex-sharma-dev',
          underline: true,
        });
        doc.text('LinkedIn', 95, linkY, {
          link: 'https://linkedin.com/in/alex-sharma-dev',
          underline: true,
        });
        doc.text('alexsharma.dev', 155, linkY, {
          link: 'https://alexsharma.dev',
          underline: true,
        });

        doc.moveTo(42, 118).lineTo(553, 118).strokeColor('#cbd5e1').stroke();

        // Left Sidebar Column (x: 42..195)
        let leftY = 134;
        const leftWidth = 152;

        const leftHeading = (title: string) => {
          doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(title, 42, leftY, { width: leftWidth });
          leftY = doc.y + 5;
        };

        leftHeading('TECHNICAL SKILLS');
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#1e293b').text('Languages:', 42, leftY, { width: leftWidth });
        doc.font('Helvetica').fontSize(9).fillColor('#475569').text('TypeScript, Python, JavaScript, SQL', 42, doc.y + 1, { width: leftWidth });
        leftY = doc.y + 6;

        doc.font('Helvetica-Bold').fontSize(9).fillColor('#1e293b').text('Frontend:', 42, leftY, { width: leftWidth });
        doc.font('Helvetica').fontSize(9).fillColor('#475569').text('React, Next.js, Tailwind CSS, HTML5', 42, doc.y + 1, { width: leftWidth });
        leftY = doc.y + 6;

        doc.font('Helvetica-Bold').fontSize(9).fillColor('#1e293b').text('Backend & Cloud:', 42, leftY, { width: leftWidth });
        doc.font('Helvetica').fontSize(9).fillColor('#475569').text('Node.js, Express, FastAPI, PostgreSQL, Docker, AWS', 42, doc.y + 1, { width: leftWidth });
        leftY = doc.y + 16;

        leftHeading('EDUCATION');
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0f172a').text('National Institute of Technology', 42, leftY, { width: leftWidth });
        doc.font('Helvetica').fontSize(9).fillColor('#334155').text('B.Tech in Computer Science', 42, doc.y + 2, { width: leftWidth });
        doc.text('2021 - 2025 | CGPA: 9.1/10', 42, doc.y + 2, { width: leftWidth });
        leftY = doc.y + 16;

        leftHeading('CERTIFICATIONS');
        doc.font('Helvetica').fontSize(9).fillColor('#334155').text('- AWS Certified Cloud Practitioner | Amazon Web Services | 2024', 42, leftY, { width: leftWidth });
        leftY = doc.y + 6;
        doc.text('- Full Stack Web Engineering | Meta | 2023', 42, leftY, { width: leftWidth });
        leftY = doc.y + 6;
        doc.text('- Smart India Hackathon Finalist | 2024', 42, leftY, { width: leftWidth });

        // Right Main Column (x: 220..553)
        let rightY = 134;
        const rightX = 220;
        const rightWidth = 333;

        const rightHeading = (title: string) => {
          doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(title, rightX, rightY, { width: rightWidth });
          rightY = doc.y + 6;
        };

        rightHeading('ABOUT ME');
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text(
            'Full stack engineer focused on building resilient web platforms, automated developer workflows, and accessible user interfaces with React, TypeScript, and Python.',
            rightX,
            rightY,
            { width: rightWidth }
          );
        rightY = doc.y + 14;

        rightHeading('WORK EXPERIENCE');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Software Engineering Intern | CloudScale Labs | May 2024 - Aug 2024', rightX, rightY, { width: rightWidth });
        rightY = doc.y + 3;
        doc.font('Helvetica').fontSize(9).fillColor('#334155');
        doc.text('- Engineered REST API endpoints in Node.js and PostgreSQL serving 40k daily requests with 99.95% uptime.', rightX, rightY, { width: rightWidth });
        doc.text('- Reduced React bundle size by 32% via code-splitting and optimized dashboard rendering.', rightX, doc.y + 2, { width: rightWidth });
        rightY = doc.y + 10;

        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Open Source Contributor | DevTools Collective | Jan 2023 - Apr 2024', rightX, rightY, { width: rightWidth });
        rightY = doc.y + 3;
        doc.font('Helvetica').fontSize(9).fillColor('#334155');
        doc.text('- Implemented accessible keyboard navigation and automated Vitest integration tests across 12 UI primitives.', rightX, rightY, { width: rightWidth });
        rightY = doc.y + 14;

        rightHeading('PROJECTS');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#1d4ed8').text('Analytics Dashboard | React, Python, PostgreSQL', rightX, rightY, {
          width: rightWidth,
          link: 'https://github.com/alex-sharma-dev/analytics-dashboard',
        });
        rightY = doc.y + 3;
        doc.font('Helvetica').fontSize(9).fillColor('#334155');
        doc.text('- Built a real-time telemetry workspace visualizing funnel conversions and query latency with sub-second filters.', rightX, rightY, { width: rightWidth });
        rightY = doc.y + 9;

        doc.font('Helvetica-Bold').fontSize(10).fillColor('#1d4ed8').text('Career Platform | Next.js, Node.js, Docker', rightX, rightY, {
          width: rightWidth,
          link: 'https://github.com/alex-sharma-dev/career-platform',
        });
        rightY = doc.y + 3;
        doc.font('Helvetica').fontSize(9).fillColor('#334155');
        doc.text('- Designed an end-to-end campus placement tracker matching student profiles against structured job descriptions.', rightX, rightY, { width: rightWidth });
      }),
  },
  {
    id: 'priya-nair',
    name: 'Priya Nair',
    headline: 'AI & Backend Systems Engineer',
    description: 'Clean single-column ATS resume with internships, research projects, and academic awards.',
    layoutHint: 'Single-column ATS PDF',
    highlights: ['Single-column ATS format', 'Right-aligned dates', 'Achievements & coursework'],
    fileName: 'priya-nair-resume.pdf',
    buildPdf: () =>
      renderPdfBuffer((doc) => {
        const w = 510;
        doc.font('Helvetica-Bold').fontSize(20).fillColor('#0f172a').text('Priya Nair', 42, 40);
        doc.font('Helvetica').fontSize(11.5).fillColor('#1d4ed8').text('AI & Backend Systems Engineer', 42, doc.y + 2);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text(
            'Hyderabad, India | priya.nair@example.dev | +91 91234 56789 | https://github.com/priya-nair-ml | https://linkedin.com/in/priya-nair-ml',
            42,
            doc.y + 4,
            { width: w }
          );

        const sectionHeader = (title: string) => {
          doc.moveDown(0.8);
          doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(title, 42, doc.y, { width: w });
          doc.moveTo(42, doc.y + 2).lineTo(552, doc.y + 2).strokeColor('#cbd5e1').stroke();
          doc.moveDown(0.4);
        };

        sectionHeader('PROFESSIONAL SUMMARY');
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text(
            'Backend and applied ML engineer specializing in distributed document pipelines, FastAPI microservices, and high-throughput vector retrieval systems.',
            42,
            doc.y,
            { width: w }
          );

        sectionHeader('TECHNICAL SKILLS');
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('Programming: Python, Go, TypeScript, C++, SQL', 42, doc.y, { width: w });
        doc.text('Frameworks & Data: FastAPI, PyTorch, Hugging Face, Redis, PostgreSQL, Kafka', 42, doc.y + 2, { width: w });
        doc.text('Infrastructure: Kubernetes, Docker, GitHub Actions, AWS ECS', 42, doc.y + 2, { width: w });

        sectionHeader('EXPERIENCE & INTERNSHIPS');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Backend Engineering Intern — FinPulse Technologies   Jun 2024 - Dec 2024', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('- Built asynchronous PDF invoice extraction workers in Python processing 15,000+ documents per hour.', 42, doc.y + 2, { width: w });
        doc.text('- Cut p95 API latency from 420ms to 115ms using Redis read-through caching and connection pooling.', 42, doc.y + 2, { width: w });

        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Undergraduate Research Assistant — IIIT Systems Lab   Aug 2023 - May 2024', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('- Evaluated hybrid BM25 + dense semantic search pipelines across 120k technical papers.', 42, doc.y + 2, { width: w });

        sectionHeader('PROJECTS');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('DocuGraph Search Engine | Python, FastAPI, FAISS | https://github.com/priya-nair-ml/docugraph', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('- Multi-stage semantic search engine indexing structured tables and citations from academic PDFs.', 42, doc.y + 2, { width: w });

        doc.moveDown(0.4);
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('StreamGuard Rate Limiter | Go, Redis, Docker | https://github.com/priya-nair-ml/streamguard', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('- Distributed token-bucket API gateway middleware sustaining 25k RPS across clustered nodes.', 42, doc.y + 2, { width: w });

        sectionHeader('EDUCATION');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('International Institute of Information Technology | B.Tech in Data Science | 2021 - 2025 | GPA: 3.9/4.0', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('- Coursework: Distributed Systems, Information Retrieval, Database Internals, Machine Learning', 42, doc.y + 2, { width: w });

        sectionHeader('ACHIEVEMENTS');
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
        doc.text('- Winner, National Cloud & AI Systems Hackathon | 2024', 42, doc.y, { width: w });
        doc.text('- Dean Merit Scholarship Recipient | IIIT Academic Senate | 2023', 42, doc.y + 2, { width: w });
      }),
  },
  {
    id: 'rohan-verma',
    name: 'Rohan Verma',
    headline: 'Junior Frontend Developer',
    description: 'Minimal resume intentionally omitting Experience, About & Certifications to prove zero-hallucination handling.',
    layoutHint: 'Partial-sections test PDF',
    highlights: ['Omits Experience & Certifications', 'Zero empty sections rendered', 'No fabricated bio text'],
    fileName: 'rohan-verma-minimal.pdf',
    buildPdf: () =>
      renderPdfBuffer((doc) => {
        const w = 510;
        doc.font('Helvetica-Bold').fontSize(20).fillColor('#0f172a').text('Rohan Verma', 42, 48);
        doc.font('Helvetica').fontSize(11.5).fillColor('#1d4ed8').text('Junior Frontend Developer', 42, doc.y + 3);
        doc
          .font('Helvetica')
          .fontSize(9.5)
          .fillColor('#334155')
          .text('Pune, India | rohan.verma@example.dev | https://github.com/rohan-verma-ui', 42, doc.y + 6, { width: w });

        const sectionHeader = (title: string) => {
          doc.moveDown(1);
          doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(title, 42, doc.y, { width: w });
          doc.moveTo(42, doc.y + 2).lineTo(552, doc.y + 2).strokeColor('#cbd5e1').stroke();
          doc.moveDown(0.5);
        };

        sectionHeader('SKILLS');
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('React, TypeScript, CSS Grid, Accessibility (WCAG), Vite, Git', 42, doc.y, { width: w });

        sectionHeader('PROJECTS');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Accessible Task Board | React, TypeScript, CSS', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('- Keyboard-navigable Kanban workspace built with native HTML dialogs and responsive CSS Grid.', 42, doc.y + 2, { width: w });

        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Weather & Air Quality Tracker | JavaScript, REST APIs', 42, doc.y, { width: w });
        doc.font('Helvetica').fontSize(9.5).fillColor('#334155').text('- Responsive forecast viewer supporting unit toggles and offline caching.', 42, doc.y + 2, { width: w });

        sectionHeader('EDUCATION');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a').text('Pune Institute of Computer Technology | B.E. in Information Technology | 2022 - 2026 | CGPA: 8.7/10', 42, doc.y, { width: w });
      }),
  },
];

export function findSampleResume(id: string): SampleResumeDefinition | undefined {
  return SAMPLE_RESUMES.find((item) => item.id === id);
}
