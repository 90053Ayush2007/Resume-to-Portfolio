import {
  deriveInitials,
  sanitizeUrl,
  type PortfolioProfile,
  type SectionKey,
} from '@resume-to-portfolio/shared';
import {
  Award,
  Briefcase,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FolderGit2,
  Globe,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
  Phone,
  X,
} from 'lucide-react';
import { useState } from 'react';

const SECTION_NAV_LABELS: Record<SectionKey, string> = {
  about: 'About',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Credentials',
  contact: 'Contact',
};

function LinkIcon({ kind }: { kind: 'github' | 'linkedin' | 'website' | 'other' }) {
  if (kind === 'github') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z" />
      </svg>
    );
  }
  if (kind === 'linkedin') {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    );
  }
  return <Globe size={15} aria-hidden="true" />;
}

interface PortfolioRendererProps {
  profile: PortfolioProfile;
}

export function PortfolioRenderer({ profile }: PortfolioRendererProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  const presentSet = new Set<SectionKey>(profile.meta.presentSections);
  const totalSkillCount = profile.skills.reduce((sum, g) => sum + g.items.length, 0);
  const initials = deriveInitials(profile.name);

  const safeLinks = profile.contact.links
    .map((link) => {
      const safe = sanitizeUrl(link.url);
      return safe ? { ...link, url: safe } : null;
    })
    .filter((link): link is NonNullable<typeof link> => link !== null);

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setCopyAnnouncement(`Copied ${email} to clipboard.`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyAnnouncement('Clipboard unavailable; please use the direct email link.');
    }
  };

  return (
    <div className="portfolio-preview-container">
      {/* Portfolio Navigation Header */}
      <header
        className="relative border-b px-5 py-3.5 sm:px-8"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <a
            href="#portfolio-hero"
            className="text-sm font-extrabold tracking-wider no-underline sm:text-base"
            style={{ color: 'var(--ink)' }}
          >
            {profile.brandHandle}
          </a>

          {profile.meta.presentSections.length > 0 && (
            <nav aria-label="Portfolio sections">
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="generated-portfolio-nav"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="portfolio-mobile-toggle touch-btn items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface-alt)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink)',
                }}
              >
                {mobileMenuOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
                <span>{mobileMenuOpen ? 'Close' : 'Menu'}</span>
              </button>

              <ul
                id="generated-portfolio-nav"
                className={`${
                  mobileMenuOpen
                    ? 'flex flex-col absolute left-4 right-4 top-full z-20 mt-2 rounded-xl border p-3 shadow-xl'
                    : 'portfolio-desktop-nav'
                } m-0 list-none flex-wrap items-center gap-1 p-0`}
                style={
                  mobileMenuOpen
                    ? {
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--border)',
                      }
                    : undefined
                }
              >
                {profile.meta.presentSections.map((key) => (
                  <li key={key}>
                    <a
                      href={`#portfolio-${key}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex min-h-10 items-center rounded-lg px-3 py-1.5 text-sm font-medium no-underline transition-colors"
                      style={{ color: 'var(--muted)' }}
                    >
                      {SECTION_NAV_LABELS[key]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        {/* Hero Section */}
        <section
          id="portfolio-hero"
          className="border-b py-7 sm:py-10"
          style={{
            borderColor: 'var(--border)',
            backgroundImage:
              'radial-gradient(ellipse 60% 60% at 68% 0%, color-mix(in oklab, var(--accent-soft) 45%, transparent), transparent 65%)',
          }}
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tracking-wider"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)',
              }}
            >
              {initials}
            </span>
            <span className="text-sm font-semibold" style={{ color: 'var(--muted)' }}>
              Hello, I&rsquo;m
            </span>
          </div>

          <h1
            id="main-content"
            tabIndex={-1}
            className="studio-heading m-0 mt-3 font-extrabold tracking-tight"
            style={{
              color: 'var(--ink)',
              fontSize: 'clamp(2rem, 1.35rem + 2.8vw, 3.35rem)',
              lineHeight: 1.1,
            }}
          >
            {profile.name}.
          </h1>

          {profile.headline && (
            <p
              className="m-0 mt-2 font-semibold"
              style={{
                color: 'var(--accent)',
                fontSize: 'clamp(1.1rem, 1rem + 0.55vw, 1.35rem)',
              }}
            >
              {profile.headline}
            </p>
          )}

          {profile.contact.location && (
            <p className="m-0 mt-2 flex items-center gap-1.5 text-sm" style={{ color: 'var(--muted)' }}>
              <MapPin size={15} aria-hidden="true" />
              <span>Based in {profile.contact.location}</span>
            </p>
          )}

          {(presentSet.has('contact') || safeLinks.length > 0) && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {profile.contact.email ? (
                <a
                  href={`mailto:${profile.contact.email}`}
                  className="touch-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold no-underline"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-ink)',
                  }}
                >
                  <Mail size={16} aria-hidden="true" />
                  <span>Contact Me</span>
                </a>
              ) : presentSet.has('contact') ? (
                <a
                  href="#portfolio-contact"
                  className="touch-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold no-underline"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-ink)',
                  }}
                >
                  <span>Contact Info</span>
                </a>
              ) : null}

              {safeLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-btn inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold no-underline"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink)',
                  }}
                >
                  <LinkIcon kind={link.kind} />
                  <span>{link.label}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </section>

        {/* About Me Section (rendered strictly if extracted from resume) */}
        {presentSet.has('about') && profile.about && (
          <section
            id="portfolio-about"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Profile
            </span>
            <h2 className="studio-heading m-0 mt-1 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              About Me
            </h2>

            <div className="portfolio-about-grid mt-5 grid items-start gap-6">
              <p
                className="studio-prose m-0 max-w-[65ch] text-base leading-relaxed"
                style={{ color: 'var(--muted)' }}
              >
                {profile.about}
              </p>

              {(profile.experience.length > 0 || profile.projects.length > 0 || totalSkillCount > 0) && (
                <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {profile.experience.length > 0 && (
                    <div
                      className="rounded-xl border p-3.5"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <dt className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                        Roles
                      </dt>
                      <dd className="m-0 mt-1 text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                        {profile.experience.length}
                      </dd>
                    </div>
                  )}
                  {profile.projects.length > 0 && (
                    <div
                      className="rounded-xl border p-3.5"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <dt className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                        Projects
                      </dt>
                      <dd className="m-0 mt-1 text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                        {profile.projects.length}
                      </dd>
                    </div>
                  )}
                  {totalSkillCount > 0 && (
                    <div
                      className="rounded-xl border p-3.5"
                      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                    >
                      <dt className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                        Skills
                      </dt>
                      <dd className="m-0 mt-1 text-2xl font-extrabold" style={{ color: 'var(--ink)' }}>
                        {totalSkillCount}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          </section>
        )}

        {/* Skills Section */}
        {presentSet.has('skills') && (
          <section
            id="portfolio-skills"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Capabilities
            </span>
            <h2 className="studio-heading m-0 mt-1 flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              <Code2 size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Technical &amp; Professional Skills</span>
            </h2>

            <div className="portfolio-grid-auto mt-5">
              {profile.skills.map((group) => (
                <article
                  key={group.category}
                  className="min-w-0 rounded-2xl border p-5"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <h3 className="m-0 text-base font-bold" style={{ color: 'var(--ink)' }}>
                    {group.category}
                  </h3>
                  <ul className="balanced-pills m-0 mt-3.5 list-none p-0">
                    {group.items.map((skill) => (
                      <li
                        key={skill}
                        className="rounded-lg border px-3 py-1.5 text-sm font-medium"
                        style={{
                          backgroundColor: 'var(--surface-alt)',
                          borderColor: 'var(--border)',
                          color: 'var(--ink)',
                        }}
                      >
                        {skill}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Experience & Internships Section */}
        {presentSet.has('experience') && (
          <section
            id="portfolio-experience"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Career Journey
            </span>
            <h2 className="studio-heading m-0 mt-1 flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              <Briefcase size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Work Experience &amp; Internships</span>
            </h2>

            <ol className="m-0 mt-5 grid list-none gap-4 p-0">
              {profile.experience.map((item, idx) => (
                <li
                  key={`${item.role}-${idx}`}
                  className="min-w-0 rounded-2xl border p-5"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="m-0 text-lg font-bold" style={{ color: 'var(--ink)' }}>
                          {item.role}
                        </h3>
                        {item.isInternship && (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-soft-ink)',
                            }}
                          >
                            Internship
                          </span>
                        )}
                      </div>
                      {(item.company || item.location) && (
                        <p className="m-0 mt-1 text-sm font-medium" style={{ color: 'var(--muted)' }}>
                          {[item.company, item.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>

                    {item.duration && (
                      <span
                        className="rounded-full border px-3 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--surface-alt)',
                          borderColor: 'var(--border)',
                          color: 'var(--ink)',
                        }}
                      >
                        {item.duration}
                      </span>
                    )}
                  </div>

                  {item.highlights.length > 0 && (
                    <ul className="studio-prose m-0 mt-3.5 space-y-1.5 pl-5 text-sm" style={{ color: 'var(--muted)' }}>
                      {item.highlights.map((bullet, bIdx) => (
                        <li key={bIdx}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Featured Projects Section */}
        {presentSet.has('projects') && (
          <section
            id="portfolio-projects"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Selected Work
            </span>
            <h2 className="studio-heading m-0 mt-1 flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              <FolderGit2 size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Featured Projects</span>
            </h2>

            <div className="portfolio-grid-auto mt-5">
              {profile.projects.map((project, idx) => {
                const safeUrl = sanitizeUrl(project.url);
                return (
                  <article
                    key={`${project.name}-${idx}`}
                    className="flex min-w-0 flex-col justify-between rounded-2xl border p-5"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="m-0 text-lg font-bold" style={{ color: 'var(--ink)' }}>
                            {safeUrl ? (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 no-underline hover:underline"
                                style={{ color: 'var(--ink)' }}
                              >
                                <span>{project.name}</span>
                                <ExternalLink size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                              </a>
                            ) : (
                              project.name
                            )}
                          </h3>
                          {project.subtitle && (
                            <p className="m-0 mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                              {project.subtitle}
                            </p>
                          )}
                        </div>
                        {project.duration && (
                          <span
                            className="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--surface-alt)',
                              borderColor: 'var(--border)',
                              color: 'var(--ink)',
                            }}
                          >
                            {project.duration}
                          </span>
                        )}
                      </div>

                      {project.highlights.length > 0 && (
                        <ul className="studio-prose m-0 mt-3 space-y-1.5 pl-5 text-sm" style={{ color: 'var(--muted)' }}>
                          {project.highlights.map((h, hIdx) => (
                            <li key={hIdx}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {project.techStack.length > 0 && (
                      <ul className="balanced-pills m-0 mt-4 list-none p-0 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                        {project.techStack.map((tech) => (
                          <li
                            key={tech}
                            className="rounded-md px-2.5 py-1 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-soft-ink)',
                            }}
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Education Section */}
        {presentSet.has('education') && (
          <section
            id="portfolio-education"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Academics
            </span>
            <h2 className="studio-heading m-0 mt-1 flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              <GraduationCap size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Education</span>
            </h2>

            <div className="portfolio-grid-auto mt-5">
              {profile.education.map((edu, idx) => (
                <article
                  key={`${edu.institution}-${idx}`}
                  className="min-w-0 rounded-2xl border p-5"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="m-0 text-lg font-bold" style={{ color: 'var(--ink)' }}>
                        {edu.institution}
                      </h3>
                      {edu.degree && (
                        <p className="m-0 mt-1 text-sm font-medium" style={{ color: 'var(--muted)' }}>
                          {edu.degree}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {edu.duration && (
                        <span
                          className="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--surface-alt)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink)',
                          }}
                        >
                          {edu.duration}
                        </span>
                      )}
                      {edu.grade && (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-soft-ink)',
                          }}
                        >
                          {edu.grade}
                        </span>
                      )}
                    </div>
                  </div>

                  {edu.details.length > 0 && (
                    <ul className="studio-prose m-0 mt-3 space-y-1 pl-5 text-sm" style={{ color: 'var(--muted)' }}>
                      {edu.details.map((d, dIdx) => (
                        <li key={dIdx}>{d}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Certifications & Achievements Section */}
        {presentSet.has('certifications') && (
          <section
            id="portfolio-certifications"
            className="border-b py-7 sm:py-8"
            style={{ borderColor: 'var(--border)' }}
          >
            <span
              className="block text-xs font-bold tracking-widest uppercase"
              style={{ color: 'var(--accent)' }}
            >
              Recognition
            </span>
            <h2 className="studio-heading m-0 mt-1 flex items-center gap-2 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
              <Award size={22} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Certifications &amp; Achievements</span>
            </h2>

            <div className="portfolio-grid-auto mt-5">
              {profile.certifications.map((cert, idx) => {
                const safeUrl = sanitizeUrl(cert.url);
                return (
                  <article
                    key={`${cert.title}-${idx}`}
                    className="min-w-0 rounded-2xl border p-5"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-soft-ink)',
                      }}
                    >
                      {cert.kind === 'achievement' ? 'Achievement' : 'Certification'}
                    </span>

                    <h3 className="m-0 mt-2.5 text-base font-bold" style={{ color: 'var(--ink)' }}>
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 no-underline hover:underline"
                          style={{ color: 'var(--ink)' }}
                        >
                          <span>{cert.title}</span>
                          <ExternalLink size={14} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                        </a>
                      ) : (
                        cert.title
                      )}
                    </h3>

                    {(cert.issuer || cert.date) && (
                      <p className="m-0 mt-1 text-sm" style={{ color: 'var(--muted)' }}>
                        {[cert.issuer, cert.date].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Contact Section */}
        {presentSet.has('contact') && (
          <section id="portfolio-contact" className="py-7 sm:py-8">
            <div
              className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border p-6 sm:p-8"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
              }}
            >
              <div className="space-y-2">
                <span
                  className="block text-xs font-bold tracking-widest uppercase"
                  style={{ color: 'var(--accent)' }}
                >
                  Connect
                </span>
                <h2 className="studio-heading m-0 text-2xl font-bold" style={{ color: 'var(--ink)' }}>
                  Get in Touch
                </h2>
                <div className="flex flex-wrap gap-2 pt-1">
                  {profile.contact.location && (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--surface-alt)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink)',
                      }}
                    >
                      <MapPin size={13} aria-hidden="true" />
                      <span>{profile.contact.location}</span>
                    </span>
                  )}
                  {profile.contact.phone && (
                    <a
                      href={`tel:${profile.contact.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium no-underline"
                      style={{
                        backgroundColor: 'var(--surface-alt)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink)',
                      }}
                    >
                      <Phone size={13} aria-hidden="true" />
                      <span>{profile.contact.phone}</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {profile.contact.email && (
                  <>
                    <a
                      href={`mailto:${profile.contact.email}`}
                      className="touch-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold no-underline"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      <Mail size={16} aria-hidden="true" />
                      <span>{profile.contact.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail(profile.contact.email!)}
                      className="touch-btn inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface-alt)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink)',
                      }}
                    >
                      {copied ? (
                        <Check size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                      ) : (
                        <Copy size={15} aria-hidden="true" />
                      )}
                      <span>{copied ? 'Copied!' : 'Copy Email'}</span>
                    </button>
                  </>
                )}

                {safeLinks.map((link) => (
                  <a
                    key={`footer-${link.url}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="touch-btn inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium no-underline"
                    style={{
                      backgroundColor: 'var(--surface-alt)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    <LinkIcon kind={link.kind} />
                    <span>{link.label}</span>
                  </a>
                ))}
              </div>
            </div>

            <p className="visually-hidden" role="status" aria-live="polite">
              {copyAnnouncement}
            </p>
          </section>
        )}
      </div>

      {/* Portfolio Footer */}
      <footer
        className="border-t px-5 py-5 text-xs sm:px-8"
        style={{
          borderColor: 'var(--border)',
          color: 'var(--muted)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} {profile.name}</span>
          <span>Generated automatically from PDF resume &middot; Zero manual data entry</span>
        </div>
      </footer>
    </div>
  );
}
