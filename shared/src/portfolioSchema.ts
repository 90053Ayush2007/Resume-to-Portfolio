import { z } from 'zod';

export const SectionKeySchema = z.enum([
  'about',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
  'contact',
]);

export type SectionKey = z.infer<typeof SectionKeySchema>;

export const ALL_PORTFOLIO_SECTIONS: readonly SectionKey[] = [
  'about',
  'skills',
  'experience',
  'projects',
  'education',
  'certifications',
  'contact',
] as const;

export const PortfolioLinkSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
  kind: z.enum(['github', 'linkedin', 'website', 'other']).default('other'),
});

export type PortfolioLink = z.infer<typeof PortfolioLinkSchema>;

export const ContactInfoSchema = z.object({
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  links: z.array(PortfolioLinkSchema).default([]),
});

export type ContactInfo = z.infer<typeof ContactInfoSchema>;

export const SkillCategorySchema = z.object({
  category: z.string().min(1),
  items: z.array(z.string().min(1)).min(1),
});

export type SkillCategory = z.infer<typeof SkillCategorySchema>;

export const ExperienceItemSchema = z.object({
  role: z.string().min(1),
  company: z.string().optional(),
  duration: z.string().optional(),
  location: z.string().optional(),
  highlights: z.array(z.string().min(1)).default([]),
  isInternship: z.boolean().default(false),
});

export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;

export const ProjectItemSchema = z.object({
  name: z.string().min(1),
  subtitle: z.string().optional(),
  duration: z.string().optional(),
  url: z.string().optional(),
  techStack: z.array(z.string().min(1)).default([]),
  highlights: z.array(z.string().min(1)).default([]),
});

export type ProjectItem = z.infer<typeof ProjectItemSchema>;

export const EducationItemSchema = z.object({
  institution: z.string().min(1),
  degree: z.string().optional(),
  duration: z.string().optional(),
  grade: z.string().optional(),
  location: z.string().optional(),
  details: z.array(z.string().min(1)).default([]),
});

export type EducationItem = z.infer<typeof EducationItemSchema>;

export const CertificationItemSchema = z.object({
  title: z.string().min(1),
  issuer: z.string().optional(),
  date: z.string().optional(),
  url: z.string().optional(),
  kind: z.enum(['certification', 'achievement']).default('certification'),
});

export type CertificationItem = z.infer<typeof CertificationItemSchema>;

export const PortfolioMetaSchema = z.object({
  parserEngine: z.enum(['deterministic', 'hybrid-llm']),
  sourceFileName: z.string().min(1),
  pageCount: z.number().int().positive(),
  layoutType: z.enum(['single-column', 'multi-column']),
  presentSections: z.array(SectionKeySchema),
  omittedSections: z.array(SectionKeySchema),
  parseTimeMs: z.number().nonnegative().default(0),
  wordCount: z.number().int().nonnegative().default(0),
  linkCount: z.number().int().nonnegative().default(0),
  parsedAt: z.string().min(1),
});

export type PortfolioMeta = z.infer<typeof PortfolioMetaSchema>;

export const PortfolioProfileSchema = z.object({
  name: z.string().min(1),
  headline: z.string().optional(),
  brandHandle: z.string().min(1),
  about: z.string().optional(),
  contact: ContactInfoSchema.default({ links: [] }),
  skills: z.array(SkillCategorySchema).default([]),
  experience: z.array(ExperienceItemSchema).default([]),
  projects: z.array(ProjectItemSchema).default([]),
  education: z.array(EducationItemSchema).default([]),
  certifications: z.array(CertificationItemSchema).default([]),
  meta: PortfolioMetaSchema,
});

export type PortfolioProfile = z.infer<typeof PortfolioProfileSchema>;

export interface GeneratedPortfolioPayload {
  id: string;
  profile: PortfolioProfile;
  standaloneUrl: string;
  downloadUrl: string;
}

export interface SampleResumeSummary {
  id: string;
  name: string;
  headline: string;
  description: string;
  layoutHint: string;
  highlights: string[];
}

/**
 * Restricts extracted URLs to safe protocols so untrusted PDF links can never
 * inject `javascript:`, `vbscript:`, or `data:` payloads into anchors.
 */
export function sanitizeUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const candidate =
    /^(https?:|mailto:|tel:)/i.test(trimmed)
      ? trimmed
      : /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)
        ? `https://${trimmed}`
        : null;

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Derives section presence strictly from extracted non-empty content so UI
 * components and generated static HTML never render empty sections.
 */
export function computeSectionVisibility(
  profile: Omit<PortfolioProfile, 'meta'>
): { presentSections: SectionKey[]; omittedSections: SectionKey[] } {
  const hasContact = Boolean(
    profile.contact.email ||
      profile.contact.phone ||
      profile.contact.location ||
      profile.contact.links.length > 0
  );

  const checks: Record<SectionKey, boolean> = {
    about: Boolean(profile.about && profile.about.trim().length > 0),
    skills: profile.skills.some((group) => group.items.length > 0),
    experience: profile.experience.length > 0,
    projects: profile.projects.length > 0,
    education: profile.education.length > 0,
    certifications: profile.certifications.length > 0,
    contact: hasContact,
  };

  const presentSections = ALL_PORTFOLIO_SECTIONS.filter((key) => checks[key]);
  const omittedSections = ALL_PORTFOLIO_SECTIONS.filter((key) => !checks[key]);

  return { presentSections, omittedSections };
}

export function deriveBrandHandle(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  if (parts.length === 0) return 'PORTFOLIO.DEV';
  const first = parts[0]!.toUpperCase();
  if (first.length >= 2 && first.length <= 10) {
    return `${first}.DEV`;
  }
  const initials = parts
    .slice(0, 3)
    .map((p) => p[0]!)
    .join('');
  return `${initials}.DEV`;
}

export function deriveInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);

  if (parts.length === 0) return 'PF';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]!}${parts[parts.length - 1]![0]!}`.toUpperCase();
}
