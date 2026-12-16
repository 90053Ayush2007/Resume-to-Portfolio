import {
  deriveInitials,
  sanitizeUrl,
  type PortfolioProfile,
  type SectionKey,
} from '@resume-to-portfolio/shared';
import { escapeHtml } from '../utils/htmlEscape.js';

const SECTION_LABELS: Record<SectionKey, string> = {
  about: 'About',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Credentials',
  contact: 'Contact',
};

function renderContactLinks(profile: PortfolioProfile): string {
  return profile.contact.links
    .map((link) => {
      const safe = sanitizeUrl(link.url);
      if (!safe) return '';
      return `<a class="pill-link" href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} <span aria-hidden="true">&#8599;</span></a>`;
    })
    .filter(Boolean)
    .join('\n          ');
}

function renderAboutSection(profile: PortfolioProfile): string {
  if (!profile.about) return '';

  const stats: Array<{ label: string; value: string }> = [];
  if (profile.experience.length > 0) {
    stats.push({ label: 'Roles', value: String(profile.experience.length) });
  }
  if (profile.projects.length > 0) {
    stats.push({ label: 'Projects', value: String(profile.projects.length) });
  }
  const totalSkills = profile.skills.reduce((sum, g) => sum + g.items.length, 0);
  if (totalSkills > 0) {
    stats.push({ label: 'Skills', value: String(totalSkills) });
  }

  const statsHtml =
    stats.length > 0
      ? `<dl class="stat-grid">
        ${stats
          .map(
            (s) => `<div class="stat-card">
          <dt>${escapeHtml(s.label)}</dt>
          <dd>${escapeHtml(s.value)}</dd>
        </div>`
          )
          .join('\n        ')}
      </dl>`
      : '';

  return `
    <section id="about" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Profile</span>
        <h2>About Me</h2>
      </div>
      <div class="about-layout">
        <p class="prose-lead">${escapeHtml(profile.about)}</p>
        ${statsHtml}
      </div>
    </section>`;
}

function renderSkillsSection(profile: PortfolioProfile): string {
  if (profile.skills.length === 0) return '';

  return `
    <section id="skills" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Capabilities</span>
        <h2>Technical &amp; Professional Skills</h2>
      </div>
      <div class="skills-grid">
        ${profile.skills
          .map(
            (group) => `<article class="card skill-card">
          <h3>${escapeHtml(group.category)}</h3>
          <ul class="chip-list">
            ${group.items.map((skill) => `<li class="chip">${escapeHtml(skill)}</li>`).join('\n            ')}
          </ul>
        </article>`
          )
          .join('\n        ')}
      </div>
    </section>`;
}

function renderExperienceSection(profile: PortfolioProfile): string {
  if (profile.experience.length === 0) return '';

  return `
    <section id="experience" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Career Journey</span>
        <h2>Work Experience &amp; Internships</h2>
      </div>
      <ol class="timeline">
        ${profile.experience
          .map((item) => {
            const badge = item.isInternship ? '<span class="badge">Internship</span>' : '';
            const metaParts = [item.company, item.location].filter(Boolean).map((p) => escapeHtml(p!));
            const highlightsHtml =
              item.highlights.length > 0
                ? `<ul class="bullet-list">
            ${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('\n            ')}
          </ul>`
                : '';

            return `<li class="card timeline-card">
          <div class="card-header">
            <div>
              <div class="title-row">
                <h3>${escapeHtml(item.role)}</h3>
                ${badge}
              </div>
              ${metaParts.length > 0 ? `<p class="card-meta">${metaParts.join(' · ')}</p>` : ''}
            </div>
            ${item.duration ? `<span class="duration-pill">${escapeHtml(item.duration)}</span>` : ''}
          </div>
          ${highlightsHtml}
        </li>`;
          })
          .join('\n        ')}
      </ol>
    </section>`;
}

function renderProjectsSection(profile: PortfolioProfile): string {
  if (profile.projects.length === 0) return '';

  return `
    <section id="projects" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Selected Work</span>
        <h2>Featured Projects</h2>
      </div>
      <div class="projects-grid">
        ${profile.projects
          .map((proj) => {
            const safeUrl = sanitizeUrl(proj.url);
            const titleNode = safeUrl
              ? `<a class="project-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.name)} <span aria-hidden="true">&#8599;</span></a>`
              : escapeHtml(proj.name);

            const stackHtml =
              proj.techStack.length > 0
                ? `<ul class="chip-list compact">
            ${proj.techStack.map((tech) => `<li class="chip accent">${escapeHtml(tech)}</li>`).join('\n            ')}
          </ul>`
                : '';

            const highlightsHtml =
              proj.highlights.length > 0
                ? `<ul class="bullet-list">
            ${proj.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('\n            ')}
          </ul>`
                : '';

            return `<article class="card project-card">
          <div class="card-header">
            <div>
              <h3>${titleNode}</h3>
              ${proj.subtitle ? `<p class="card-meta">${escapeHtml(proj.subtitle)}</p>` : ''}
            </div>
            ${proj.duration ? `<span class="duration-pill">${escapeHtml(proj.duration)}</span>` : ''}
          </div>
          ${highlightsHtml}
          ${stackHtml}
        </article>`;
          })
          .join('\n        ')}
      </div>
    </section>`;
}

function renderEducationSection(profile: PortfolioProfile): string {
  if (profile.education.length === 0) return '';

  return `
    <section id="education" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Academics</span>
        <h2>Education</h2>
      </div>
      <div class="edu-grid">
        ${profile.education
          .map((edu) => {
            const detailsHtml =
              edu.details.length > 0
                ? `<ul class="bullet-list">
            ${edu.details.map((d) => `<li>${escapeHtml(d)}</li>`).join('\n            ')}
          </ul>`
                : '';

            return `<article class="card edu-card">
          <div class="card-header">
            <div>
              <h3>${escapeHtml(edu.institution)}</h3>
              ${edu.degree ? `<p class="card-meta">${escapeHtml(edu.degree)}</p>` : ''}
            </div>
            <div class="edu-badges">
              ${edu.duration ? `<span class="duration-pill">${escapeHtml(edu.duration)}</span>` : ''}
              ${edu.grade ? `<span class="badge">${escapeHtml(edu.grade)}</span>` : ''}
            </div>
          </div>
          ${detailsHtml}
        </article>`;
          })
          .join('\n        ')}
      </div>
    </section>`;
}

function renderCertificationsSection(profile: PortfolioProfile): string {
  if (profile.certifications.length === 0) return '';

  return `
    <section id="certifications" class="portfolio-section">
      <div class="section-heading">
        <span class="section-eyebrow">Recognition</span>
        <h2>Certifications &amp; Achievements</h2>
      </div>
      <div class="cert-grid">
        ${profile.certifications
          .map((cert) => {
            const safeUrl = sanitizeUrl(cert.url);
            const titleNode = safeUrl
              ? `<a class="project-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cert.title)} <span aria-hidden="true">&#8599;</span></a>`
              : escapeHtml(cert.title);
            const kindLabel = cert.kind === 'achievement' ? 'Achievement' : 'Certification';
            const sub = [cert.issuer, cert.date].filter(Boolean).map((v) => escapeHtml(v!));

            return `<article class="card cert-card">
          <span class="badge">${kindLabel}</span>
          <h3>${titleNode}</h3>
          ${sub.length > 0 ? `<p class="card-meta">${sub.join(' · ')}</p>` : ''}
        </article>`;
          })
          .join('\n        ')}
      </div>
    </section>`;
}

function renderContactSection(profile: PortfolioProfile): string {
  if (!profile.meta.presentSections.includes('contact')) return '';

  const email = profile.contact.email;
  const phone = profile.contact.phone;
  const location = profile.contact.location;

  return `
    <section id="contact" class="portfolio-section">
      <div class="contact-banner card">
        <div class="contact-copy">
          <span class="section-eyebrow">Connect</span>
          <h2>Get in Touch</h2>
          <p class="prose-lead">Reach out directly via email or explore my professional profiles below.</p>
          <div class="contact-meta-row">
            ${location ? `<span class="meta-chip">${escapeHtml(location)}</span>` : ''}
            ${phone ? `<a class="meta-chip link-chip" href="tel:${escapeHtml(phone.replace(/\s+/g, ''))}">${escapeHtml(phone)}</a>` : ''}
          </div>
        </div>
        <div class="contact-actions">
          ${
            email
              ? `<a class="btn btn-primary" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>
          <button type="button" class="btn btn-secondary" id="copy-email-btn" data-email="${escapeHtml(email)}">Copy Email</button>`
              : ''
          }
          <div class="pill-row">
            ${renderContactLinks(profile)}
          </div>
        </div>
      </div>
      <p id="copy-status" class="visually-hidden" role="status" aria-live="polite"></p>
    </section>`;
}

/**
 * Compiles a strictly escaped, standalone, responsive, WCAG-accessible static
 * HTML5 portfolio website ready for previewing, hosting, or downloading.
 */
export function generateStaticPortfolioHtml(profile: PortfolioProfile): string {
  const navItems = profile.meta.presentSections
    .map((key) => `<li><a href="#${key}">${escapeHtml(SECTION_LABELS[key])}</a></li>`)
    .join('\n          ');

  const safeTitle = profile.headline
    ? `${profile.name} — ${profile.headline}`
    : `${profile.name} — Portfolio`;

  const emailHref = profile.contact.email ? `mailto:${escapeHtml(profile.contact.email)}` : '#contact';
  const showPrimaryCta = Boolean(profile.contact.email || profile.meta.presentSections.includes('contact'));
  const initials = deriveInitials(profile.name);
  const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1d4ed8"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-weight="700" font-size="26">${escapeHtml(initials)}</text></svg>`;
  const faviconHref = `data:image/svg+xml,${encodeURIComponent(svgIcon)}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <link rel="icon" type="image/svg+xml" href="${faviconHref}">
  <script>
    try {
      const saved = localStorage.getItem('portfolio-color-scheme');
      if (saved === 'light' || saved === 'dark') {
        document.querySelector('meta[name="color-scheme"]').content = saved;
      }
    } catch {}
  </script>
  <title>${escapeHtml(safeTitle)}</title>
  <style>
    :root {
      --bg-light: #f8fafc;
      --surface-light: #ffffff;
      --surface-alt-light: #f1f5f9;
      --ink-light: #0f172a;
      --muted-light: #475569;
      --border-light: #cbd5e1;
      --accent-light: #1d4ed8;
      --accent-ink-light: #ffffff;
      --accent-soft-light: #dbeafe;
      --accent-soft-ink-light: #1e3a8a;

      --bg-dark: #0b1120;
      --surface-dark: #111827;
      --surface-alt-dark: #1e293b;
      --ink-dark: #f8fafc;
      --muted-dark: #94a3b8;
      --border-dark: #334155;
      --accent-dark: #60a5fa;
      --accent-ink-dark: #091326;
      --accent-soft-dark: #1e3a5f;
      --accent-soft-ink-dark: #dbeafe;

      --bg: var(--bg-light);
      --surface: var(--surface-light);
      --surface-alt: var(--surface-alt-light);
      --ink: var(--ink-light);
      --muted: var(--muted-light);
      --border: var(--border-light);
      --accent: var(--accent-light);
      --accent-ink: var(--accent-ink-light);
      --accent-soft: var(--accent-soft-light);
      --accent-soft-ink: var(--accent-soft-ink-light);

      color-scheme: light dark;
    }

    @media (prefers-color-scheme: dark) {
      :root {
        --bg: var(--bg-dark);
        --surface: var(--surface-dark);
        --surface-alt: var(--surface-alt-dark);
        --ink: var(--ink-dark);
        --muted: var(--muted-dark);
        --border: var(--border-dark);
        --accent: var(--accent-dark);
        --accent-ink: var(--accent-ink-dark);
        --accent-soft: var(--accent-soft-dark);
        --accent-soft-ink: var(--accent-soft-ink-dark);
      }
    }

    @supports (color: light-dark(white, black)) {
      :root {
        --bg: light-dark(var(--bg-light), var(--bg-dark));
        --surface: light-dark(var(--surface-light), var(--surface-dark));
        --surface-alt: light-dark(var(--surface-alt-light), var(--surface-alt-dark));
        --ink: light-dark(var(--ink-light), var(--ink-dark));
        --muted: light-dark(var(--muted-light), var(--muted-dark));
        --border: light-dark(var(--border-light), var(--border-dark));
        --accent: light-dark(var(--accent-light), var(--accent-dark));
        --accent-ink: light-dark(var(--accent-ink-light), var(--accent-ink-dark));
        --accent-soft: light-dark(var(--accent-soft-light), var(--accent-soft-dark));
        --accent-soft-ink: light-dark(var(--accent-soft-ink-light), var(--accent-soft-ink-dark));
      }
    }

    :root:has(> head > meta[name="color-scheme"][content="dark"]) {
      color-scheme: dark;
    }

    :root:has(> head > meta[name="color-scheme"][content="light"]) {
      color-scheme: light;
    }

    *, *::before, *::after { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    .visually-hidden:where(:not(:focus-within, :active)) {
      position: absolute !important;
      clip-path: inset(50%) !important;
      overflow: hidden !important;
      width: 1px !important;
      height: 1px !important;
      margin: -1px !important;
      padding: 0 !important;
      border: 0 !important;
      white-space: nowrap !important;
    }

    .skip-link:focus-visible {
      position: fixed;
      inset-block-start: 0.75rem;
      inset-inline-start: 0.75rem;
      z-index: 100;
      padding: 0.65rem 1rem;
      border-radius: 0.5rem;
      background: var(--accent);
      color: var(--accent-ink);
      font-weight: 600;
      text-decoration: none;
    }

    :where(a, button):focus-visible {
      outline: 3px solid var(--accent);
      outline-offset: 3px;
    }

    .container {
      inline-size: min(100% - 2rem, 68rem);
      margin-inline: auto;
    }

    .site-header {
      position: sticky;
      inset-block-start: 0;
      z-index: 20;
      background: color-mix(in oklab, var(--bg) 88%, transparent);
      backdrop-filter: blur(12px);
      border-block-end: 1px solid var(--border);
    }

    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-block-size: 4rem;
      padding-block: 0.5rem;
    }

    .brand {
      font-weight: 800;
      letter-spacing: 0.04em;
      text-decoration: none;
      color: var(--ink);
      font-size: 1rem;
      white-space: nowrap;
    }

    .nav-controls {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .nav-list {
      display: none;
      list-style: none;
      margin: 0;
      padding: 0;
      gap: 0.25rem;
      flex-wrap: wrap;
    }

    .nav-list[data-open="true"] {
      display: flex;
      flex-direction: column;
      position: absolute;
      inset-block-start: 100%;
      inset-inline: 1rem;
      padding: 0.75rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.85rem;
      box-shadow: 0 16px 40px rgb(0 0 0 / 0.16);
    }

    .nav-list a {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.5rem;
      padding-inline: 0.75rem;
      border-radius: 0.5rem;
      color: var(--muted);
      text-decoration: none;
      font-weight: 500;
      font-size: 0.9375rem;
    }

    .nav-list a:hover {
      color: var(--ink);
      background: var(--surface-alt);
    }

    .icon-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-inline-size: 2.75rem;
      min-block-size: 2.75rem;
      padding-inline: 0.75rem;
      border-radius: 0.6rem;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 0.875rem;
      font-weight: 600;
      cursor: pointer;
    }

    @media (min-width: 48rem) {
      .menu-toggle { display: none; }
      .nav-list {
        display: flex;
        flex-direction: row;
        position: static;
        padding: 0;
        border: 0;
        background: transparent;
        box-shadow: none;
      }
    }

    .hero {
      padding-block: clamp(2.25rem, 5vw, 3.75rem) clamp(1.75rem, 4vw, 2.75rem);
      border-block-end: 1px solid var(--border);
      background-image: radial-gradient(
        ellipse 60% 60% at 68% 0%,
        color-mix(in oklab, var(--accent-soft) 45%, transparent),
        transparent 65%
      );
    }

    .hero-top {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-block-end: 0.75rem;
    }

    .monogram {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      inline-size: 2.5rem;
      block-size: 2.5rem;
      border-radius: 0.75rem;
      background: var(--accent);
      color: var(--accent-ink);
      font-weight: 800;
      font-size: 0.9375rem;
      letter-spacing: 0.04em;
      flex-shrink: 0;
    }

    .hero-greeting {
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--muted);
    }

    h1 {
      margin: 0;
      font-size: clamp(2.1rem, 1.3rem + 3vw, 3.5rem);
      line-height: 1.1;
      letter-spacing: -0.025em;
      text-wrap: balance;
    }

    .hero-headline {
      margin: 0.6rem 0 0;
      font-size: clamp(1.125rem, 1rem + 0.7vw, 1.4rem);
      color: var(--accent);
      font-weight: 600;
    }

    .hero-meta {
      margin: 0.5rem 0 0;
      color: var(--muted);
      font-size: 0.9375rem;
    }

    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem;
      margin-block-start: 1.35rem;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      min-block-size: 2.75rem;
      padding: 0.6rem 1.2rem;
      border-radius: 0.65rem;
      font: inherit;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
    }

    .btn-primary {
      background: var(--accent);
      color: var(--accent-ink);
    }

    .btn-secondary {
      background: var(--surface);
      color: var(--ink);
      border-color: var(--border);
    }

    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .pill-link, .meta-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      min-block-size: 2.5rem;
      padding: 0.4rem 0.9rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
    }

    .pill-link:hover, .link-chip:hover {
      border-color: var(--accent);
      color: var(--accent);
    }

    .portfolio-section {
      padding-block: clamp(1.75rem, 3.5vw, 2.75rem);
      border-block-end: 1px solid var(--border);
    }

    .portfolio-section:last-of-type { border-block-end: 0; }

    .section-heading {
      margin-block-end: 1.15rem;
    }

    .section-eyebrow {
      display: block;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--accent);
      margin-block-end: 0.3rem;
    }

    h2 {
      margin: 0;
      font-size: clamp(1.5rem, 1.25rem + 1vw, 2rem);
      line-height: 1.25;
      text-wrap: balance;
    }

    h3 {
      margin: 0;
      font-size: 1.125rem;
      line-height: 1.35;
    }

    .prose-lead {
      margin: 0;
      max-inline-size: 65ch;
      color: var(--muted);
      font-size: 1.0625rem;
      text-wrap: pretty;
    }

    .about-layout {
      display: grid;
      gap: 1.5rem;
      align-items: start;
    }

    @media (min-width: 52rem) {
      .about-layout {
        grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
      }
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
      gap: 0.75rem;
      margin: 0;
    }

    .stat-card {
      padding: 1rem;
      border-radius: 0.85rem;
      background: var(--surface);
      border: 1px solid var(--border);
    }

    .stat-card dt {
      font-size: 0.8125rem;
      color: var(--muted);
      margin-block-end: 0.25rem;
    }

    .stat-card dd {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--ink);
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.95rem;
      padding: 1.35rem;
      min-inline-size: 0;
    }

    .skills-grid, .projects-grid, .edu-grid, .cert-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
      gap: 1rem;
    }

    .timeline {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 1rem;
    }

    .card-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.6rem;
      margin-block-end: 0.75rem;
    }

    .title-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }

    .card-meta {
      margin: 0.25rem 0 0;
      color: var(--muted);
      font-size: 0.9375rem;
    }

    .duration-pill, .badge {
      display: inline-flex;
      align-items: center;
      padding: 0.2rem 0.65rem;
      border-radius: 999px;
      font-size: 0.8125rem;
      font-weight: 600;
      white-space: nowrap;
    }

    .duration-pill {
      background: var(--surface-alt);
      color: var(--ink);
      border: 1px solid var(--border);
    }

    .badge {
      background: var(--accent-soft);
      color: var(--accent-soft-ink);
      margin-block-end: 0.4rem;
    }

    .chip-list {
      list-style: none;
      margin: 0.85rem 0 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      flex-wrap: balance;
      gap: 0.45rem;
    }

    .chip {
      padding: 0.3rem 0.75rem;
      border-radius: 0.5rem;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      font-size: 0.875rem;
      font-weight: 500;
    }

    .chip.accent {
      background: var(--accent-soft);
      color: var(--accent-soft-ink);
      border-color: transparent;
    }

    .bullet-list {
      margin: 0.5rem 0 0;
      padding-inline-start: 1.2rem;
      color: var(--muted);
      display: grid;
      gap: 0.4rem;
      text-wrap: pretty;
    }

    .project-link {
      color: var(--ink);
      text-decoration: none;
    }

    .project-link:hover {
      color: var(--accent);
      text-decoration: underline;
    }

    .contact-banner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1.5rem;
    }

    .contact-meta-row, .contact-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.65rem;
      align-items: center;
      margin-block-start: 0.85rem;
    }

    .site-footer {
      border-block-start: 1px solid var(--border);
      padding-block: 1.75rem;
      color: var(--muted);
      font-size: 0.875rem;
    }

    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.75rem;
    }

    @media (forced-colors: active) {
      .card, .chip, .pill-link, .btn {
        border: 1px solid CanvasText;
      }
    }

    @media print {
      .site-header, #theme-toggle, #copy-email-btn { display: none; }
      .card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <a href="#portfolio-main" class="skip-link visually-hidden">Skip to main content</a>

  <header class="site-header">
    <div class="container header-inner">
      <a href="#portfolio-main" class="brand">${escapeHtml(profile.brandHandle)}</a>
      <div class="nav-controls">
        <nav aria-label="Portfolio sections">
          <button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="portfolio-nav-list">Menu</button>
          <ul id="portfolio-nav-list" class="nav-list">
            ${navItems}
          </ul>
        </nav>
        <button type="button" class="icon-btn" id="theme-toggle" aria-label="Toggle color theme">Theme</button>
      </div>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <div class="hero-top">
        <span class="monogram" aria-hidden="true">${escapeHtml(initials)}</span>
        <span class="hero-greeting">Hello, I&rsquo;m</span>
      </div>
      <h1 id="portfolio-main" tabindex="-1">${escapeHtml(profile.name)}.</h1>
      ${profile.headline ? `<p class="hero-headline">${escapeHtml(profile.headline)}</p>` : ''}
      ${profile.contact.location ? `<p class="hero-meta">Based in ${escapeHtml(profile.contact.location)}</p>` : ''}
      ${
        showPrimaryCta || profile.contact.links.length > 0
          ? `<div class="hero-actions">
        ${showPrimaryCta ? `<a class="btn btn-primary" href="${emailHref}">Contact Me</a>` : ''}
        <div class="pill-row">
          ${renderContactLinks(profile)}
        </div>
      </div>`
          : ''
      }
    </section>

    ${renderAboutSection(profile)}
    ${renderSkillsSection(profile)}
    ${renderExperienceSection(profile)}
    ${renderProjectsSection(profile)}
    ${renderEducationSection(profile)}
    ${renderCertificationsSection(profile)}
    ${renderContactSection(profile)}
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <span>&copy; ${new Date().getFullYear()} ${escapeHtml(profile.name)}</span>
      <span>Generated automatically from PDF resume &middot; Static HTML5 Portfolio</span>
    </div>
  </footer>

  <script>
    (function () {
      const menuBtn = document.getElementById('menu-toggle');
      const navList = document.getElementById('portfolio-nav-list');
      if (menuBtn && navList) {
        menuBtn.addEventListener('click', () => {
          const isOpen = navList.getAttribute('data-open') === 'true';
          navList.setAttribute('data-open', String(!isOpen));
          menuBtn.setAttribute('aria-expanded', String(!isOpen));
        });
        navList.querySelectorAll('a').forEach((link) => {
          link.addEventListener('click', () => {
            navList.setAttribute('data-open', 'false');
            menuBtn.setAttribute('aria-expanded', 'false');
          });
        });
      }

      const themeBtn = document.getElementById('theme-toggle');
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (themeBtn && meta) {
        const getEffective = () => {
          const content = meta.getAttribute('content');
          if (content === 'light' || content === 'dark') return content;
          return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        };
        const syncLabel = () => {
          const active = getEffective();
          themeBtn.textContent = active === 'dark' ? 'Light' : 'Dark';
        };
        syncLabel();
        themeBtn.addEventListener('click', () => {
          const next = getEffective() === 'dark' ? 'light' : 'dark';
          const sys = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          if (next === sys) {
            try { localStorage.removeItem('portfolio-color-scheme'); } catch {}
            meta.setAttribute('content', 'light dark');
          } else {
            try { localStorage.setItem('portfolio-color-scheme', next); } catch {}
            meta.setAttribute('content', next);
          }
          syncLabel();
        });
      }

      const copyBtn = document.getElementById('copy-email-btn');
      const statusEl = document.getElementById('copy-status');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const email = copyBtn.getAttribute('data-email');
          if (!email) return;
          try {
            await navigator.clipboard.writeText(email);
            copyBtn.textContent = 'Copied!';
            if (statusEl) statusEl.textContent = 'Email copied to clipboard';
            setTimeout(() => { copyBtn.textContent = 'Copy Email'; }, 2000);
          } catch {
            if (statusEl) statusEl.textContent = 'Copy unavailable; use email link.';
          }
        });
      }
    })();
  </script>
</body>
</html>`;
}
