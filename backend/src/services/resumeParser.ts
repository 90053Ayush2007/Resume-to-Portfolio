import {
  computeSectionVisibility,
  deriveBrandHandle,
  sanitizeUrl,
  type CertificationItem,
  type ContactInfo,
  type EducationItem,
  type ExperienceItem,
  type PortfolioLink,
  type PortfolioProfile,
  type ProjectItem,
  type SkillCategory,
} from '@resume-to-portfolio/shared';
import type { AnalyzedDocument, PdfLinkAnnotation, ReconstructedLine } from './layoutAnalyzer.js';

type RawSectionKind =
  | 'about'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'achievements'
  | 'contact';

const SECTION_PATTERNS: Array<{ kind: RawSectionKind; patterns: RegExp[] }> = [
  {
    kind: 'about',
    patterns: [
      /^(professional\s+)?summary$/i,
      /^(career\s+)?objective$/i,
      /^about(\s+me)?$/i,
      /^(professional\s+)?profile$/i,
      /^executive\s+summary$/i,
      /^overview$/i,
    ],
  },
  {
    kind: 'experience',
    patterns: [
      /^(work|professional|industry|relevant)\s+experience$/i,
      /^experience(\s+&\s+internships)?$/i,
      /^internships?(\s+experience)?$/i,
      /^(employment|work|career)\s+history$/i,
      /^work\s+experience\s+(&|and)\s+internships$/i,
    ],
  },
  {
    kind: 'projects',
    patterns: [
      /^(featured|personal|key|academic|technical|selected|major|notable)?\s*projects$/i,
      /^projects\s+(&|and)\s+open\s+source$/i,
      /^open\s+source(\s+contributions)?$/i,
    ],
  },
  {
    kind: 'education',
    patterns: [
      /^education(\s+(&|and)\s+(training|qualifications))?$/i,
      /^academic\s+(background|qualifications|history|profile)$/i,
      /^academics$/i,
      /^qualifications$/i,
    ],
  },
  {
    kind: 'skills',
    patterns: [
      /^(technical|professional|core|key)?\s*skills$/i,
      /^technical\s+(&|and)\s+professional\s+skills$/i,
      /^skills\s+(&|and)\s+(tools|technologies|expertise)$/i,
      /^(core\s+)?competencies$/i,
      /^tech(nical)?\s+stack$/i,
      /^technologies(\s+(&|and)\s+tools)?$/i,
      /^tools\s+(&|and)\s+technologies$/i,
      /^programming\s+languages$/i,
    ],
  },
  {
    kind: 'certifications',
    patterns: [
      /^certifications?(\s+(&|and)\s+(licenses|courses|awards|achievements))?$/i,
      /^licenses?\s+(&|and)\s+certifications?$/i,
      /^courses?\s+(&|and)\s+certifications?$/i,
      /^certificates?$/i,
    ],
  },
  {
    kind: 'achievements',
    patterns: [
      /^achievements?(\s+(&|and)\s+(awards|honors))?$/i,
      /^honors?\s+(&|and)\s+(awards|achievements)$/i,
      /^awards?(\s+(&|and)\s+honors)?$/i,
      /^accomplishments?$/i,
      /^publications?$/i,
    ],
  },
  {
    kind: 'contact',
    patterns: [
      /^contact(\s+(info|information|details))?$/i,
      /^(links|profiles|social\s+links)$/i,
    ],
  },
];

const BULLET_PREFIX_RE =
  /^[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25AB\u25B8\u25B9\u25CF\u25CB\u25A0\u25A1\u27A4\u2794\u00BB\uF0B7\uF0A7\-\*\u2713\u2714>]\s+/;
const ROLE_TITLE_HINT_RE =
  /\b(engineer|developer|intern|internship|analyst|scientist|architect|manager|designer|lead|consultant|researcher|fellow|associate|specialist|coordinator|administrator|contributor|programmer)\b/i;
const DATE_RANGE_RE =
  /((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2})\s*(?:[-–—~]|to)\s*((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2}|present|current|ongoing|now)/i;
const SINGLE_DATE_RE =
  /\b(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(?:19|20)\d{2}|(?:19|20)\d{2})\b/i;

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const URL_RE =
  /(?:https?:\/\/|www\.|(?:github|linkedin|leetcode|kaggle|medium|codepen|behance|dribbble)\.com\/|(?:hackerrank\.com|codeforces\.com)\/)[^\s,;()<>]+/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5})/g;
const GRADE_RE =
  /(?:cgpa|gpa|grade|percentage|score)\s*[:\-]?\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?%?)|(\b\d\.\d{1,2}\s*\/\s*(?:4(?:\.0)?|10(?:\.0)?)\b)/i;
const EDUCATION_HINT_RE =
  /\b(university|institute|college|school|academy|polytechnic|iit|nit|iiit|bits|b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc?|b\.?\s?a\.?|m\.?\s?tech|m\.?\s?s\.?|m\.?\s?sc?|mba|ph\.?\s?d|bachelor|master|diploma|high\s+school|secondary)\b/i;

function cleanHeadingCandidate(raw: string): string {
  return raw
    .replace(/^[\u2022\u25AA\u25B8\-\*\d.)\s]+/, '')
    .replace(/[:|\-–—]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchSectionHeading(line: ReconstructedLine): {
  kind: RawSectionKind;
  inlineContent?: string;
} | null {
  const raw = line.text.trim();
  if (!raw) return null;

  // Check inline heading like "Technical Skills: React, Node.js, Python"
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 2 && colonIdx < 36) {
    const left = cleanHeadingCandidate(raw.slice(0, colonIdx));
    const right = raw.slice(colonIdx + 1).trim();
    for (const entry of SECTION_PATTERNS) {
      if (entry.patterns.some((re) => re.test(left))) {
        return { kind: entry.kind, inlineContent: right || undefined };
      }
    }
  }

  // Standalone heading lines shouldn't look like multi-clause sentences
  if (raw.length > 52 || raw.split(/\s+/).length > 6) return null;
  if (/[.@]/.test(raw) && !/^about/i.test(raw)) return null;

  const cleaned = cleanHeadingCandidate(raw);
  for (const entry of SECTION_PATTERNS) {
    if (entry.patterns.some((re) => re.test(cleaned))) {
      return { kind: entry.kind };
    }
  }

  return null;
}

function classifyUrl(url: string, matchedText?: string): PortfolioLink['kind'] {
  const lower = url.toLowerCase();
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (matchedText && /portfolio|website|site|blog/i.test(matchedText)) return 'website';
  return 'website';
}

function labelForLink(url: string, kind: PortfolioLink['kind'], matchedText?: string): string {
  if (kind === 'github') return 'GitHub';
  if (kind === 'linkedin') return 'LinkedIn';
  const lower = url.toLowerCase();
  if (lower.includes('leetcode.com')) return 'LeetCode';
  if (lower.includes('kaggle.com')) return 'Kaggle';
  if (lower.includes('medium.com')) return 'Medium';
  if (lower.includes('hackerrank.com')) return 'HackerRank';
  if (lower.includes('codeforces.com')) return 'Codeforces';
  if (matchedText && matchedText.length <= 28 && !/^https?:/i.test(matchedText)) {
    return matchedText;
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return 'Website';
  }
}

function isProjectSpecificUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const parts = parsed.pathname.split('/').filter(Boolean);
    // github.com/user/repo is a repository/project link rather than profile link
    if (host.includes('github.com') && parts.length >= 2) return true;
    return false;
  } catch {
    return false;
  }
}

function extractContactInfo(
  headerLines: ReconstructedLine[],
  contactLines: ReconstructedLine[],
  allLines: ReconstructedLine[],
  annotations: PdfLinkAnnotation[]
): ContactInfo {
  const healWrappedTokens = (text: string) =>
    text.replace(/(https?:\/\/[^\s]*?[/-])\n([^\s|•·]+)/gi, '$1$2');

  const priorityText = healWrappedTokens(
    [...headerLines, ...contactLines].map((l) => l.text).join('\n')
  );
  const fullText = healWrappedTokens(allLines.map((l) => l.text).join('\n'));

  const emailMatches = priorityText.match(EMAIL_RE) ?? fullText.match(EMAIL_RE) ?? [];
  const email = emailMatches[0];

  // Clean out date ranges before matching phone numbers
  const strippedForPhone = priorityText.replace(DATE_RANGE_RE, ' ');
  const phoneMatches = strippedForPhone.match(PHONE_RE) ?? [];
  const phone = phoneMatches.find((candidate) => {
    const digits = candidate.replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  });

  // Extract Location from header/contact lines
  let location: string | undefined;
  for (const line of [...headerLines, ...contactLines]) {
    const labeled = line.text.match(/(?:location|address|based in)\s*[:\-]\s*([^|•\n]{3,45})/i);
    if (labeled?.[1]) {
      location = labeled[1].trim();
      break;
    }
    const segments = line.text.split(/[|•·]/).map((s) => s.trim());
    for (const seg of segments) {
      if (
        !EMAIL_RE.test(seg) &&
        !URL_RE.test(seg) &&
        !DATE_RANGE_RE.test(seg) &&
        /^[A-Z][a-zA-Z.\s]{2,24},\s*[A-Z][a-zA-Z.\s]{2,24}$/.test(seg)
      ) {
        location = seg;
        break;
      }
    }
    if (location) break;
  }

  const seenUrls = new Set<string>();
  const links: PortfolioLink[] = [];

  const registerUrl = (rawUrl: string, matchedText?: string) => {
    const cleanRaw = rawUrl.replace(/[.,;)]+$/, '');
    if (cleanRaw.toLowerCase().startsWith('mailto:')) {
      return;
    }
    const safe = sanitizeUrl(cleanRaw);
    if (!safe || isProjectSpecificUrl(safe)) return;
    const dedupeKey = safe.replace(/\/+$/, '').toLowerCase();
    if (seenUrls.has(dedupeKey)) return;
    seenUrls.add(dedupeKey);

    const kind = classifyUrl(safe, matchedText);
    links.push({
      label: labelForLink(safe, kind, matchedText),
      url: safe,
      kind,
    });
  };

  for (const annot of annotations) {
    if (annot.url.toLowerCase().startsWith('mailto:') && !email) {
      continue;
    }
    registerUrl(annot.url, annot.matchedText);
  }

  const textUrls = [...priorityText.matchAll(URL_RE), ...fullText.matchAll(URL_RE)];
  for (const match of textUrls) {
    registerUrl(match[0]);
  }

  // Fallback: extract mailto email from annotations if not visible in text
  let resolvedEmail = email;
  if (!resolvedEmail) {
    const mailAnnot = annotations.find((a) => a.url.toLowerCase().startsWith('mailto:'));
    if (mailAnnot) {
      resolvedEmail = mailAnnot.url.replace(/^mailto:/i, '').split('?')[0]?.trim();
    }
  }

  return {
    ...(resolvedEmail ? { email: resolvedEmail } : {}),
    ...(phone ? { phone: phone.trim() } : {}),
    ...(location ? { location } : {}),
    links,
  };
}

function extractNameAndHeadline(
  headerLines: ReconstructedLine[],
  fallbackFilename: string
): { name: string; headline?: string } {
  const candidates = headerLines.filter((line) => {
    const t = line.text.trim();
    if (!t) return false;
    if (/^(resume|curriculum vitae|cv)$/i.test(t)) return false;
    if (EMAIL_RE.test(t) || URL_RE.test(t)) return false;
    EMAIL_RE.lastIndex = 0;
    URL_RE.lastIndex = 0;
    const digits = t.replace(/\D/g, '').length;
    if (digits >= 6) return false;
    return true;
  });

  // Sort primarily by font size (descending), then top position
  const sortedBySize = [...candidates].sort((a, b) => {
    const sizeDiff = b.maxFontSize - a.maxFontSize;
    if (Math.abs(sizeDiff) > 1.2) return sizeDiff;
    return a.y - b.y;
  });

  const bestNameLine = sortedBySize.find((line) => {
    const words = line.text.split(/[|–—-]/)[0]!.trim().split(/\s+/);
    return words.length >= 1 && words.length <= 5 && line.text.length <= 65;
  });

  let name = '';
  let inlineHeadline: string | undefined;

  if (bestNameLine) {
    const splitPipe = bestNameLine.text.split(/\s*[|–—]\s*/);
    name = splitPipe[0]!.trim();
    if (splitPipe[1] && splitPipe[1].trim().length >= 3) {
      inlineHeadline = splitPipe[1].trim();
    }
  } else {
    name = fallbackFilename
      .replace(/\.pdf$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(resume|cv)\b/gi, '')
      .trim() || 'Candidate Portfolio';
  }

  if (inlineHeadline) {
    return { name, headline: inlineHeadline };
  }

  // Look for headline right after the name line in natural reading order
  const nameIdx = bestNameLine ? headerLines.indexOf(bestNameLine) : -1;
  if (nameIdx >= 0) {
    for (let i = nameIdx + 1; i < Math.min(headerLines.length, nameIdx + 4); i++) {
      const candidate = headerLines[i]!.text.trim();
      EMAIL_RE.lastIndex = 0;
      URL_RE.lastIndex = 0;
      if (
        candidate.length >= 3 &&
        candidate.length <= 95 &&
        !EMAIL_RE.test(candidate) &&
        !URL_RE.test(candidate) &&
        candidate.replace(/\D/g, '').length < 6 &&
        !matchSectionHeading(headerLines[i]!) &&
        !/^[A-Z][a-z]+,\s*[A-Z][a-z]+$/.test(candidate)
      ) {
        return { name, headline: candidate };
      }
    }
  }

  return { name };
}

function mergeWrappedBulletLines(lines: ReconstructedLine[]): Array<{
  text: string;
  isBullet: boolean;
  isBold: boolean;
  maxFontSize: number;
  xMin: number;
  xMax: number;
  y: number;
  pageNumber: number;
}> {
  const merged: Array<{
    text: string;
    isBullet: boolean;
    isBold: boolean;
    maxFontSize: number;
    xMin: number;
    xMax: number;
    y: number;
    pageNumber: number;
  }> = [];

  for (const line of lines) {
    const raw = line.text.trim();
    if (!raw) continue;

    const isBullet = BULLET_PREFIX_RE.test(raw);
    const cleaned = raw.replace(BULLET_PREFIX_RE, '').trim();
    const prev = merged[merged.length - 1];

    const looksLikeContinuation =
      !isBullet &&
      prev &&
      prev.isBullet &&
      !line.isBold &&
      !DATE_RANGE_RE.test(cleaned) &&
      !/^[A-Z][A-Za-z0-9\s]{1,28}:/.test(cleaned) &&
      (/^[a-z(]/.test(cleaned) || !/[.!?]$/.test(prev.text));

    if (looksLikeContinuation && prev) {
      const joinNoSpace = prev.text.endsWith('-') || prev.text.endsWith('/');
      prev.text = (joinNoSpace ? `${prev.text}${cleaned}` : `${prev.text} ${cleaned}`).replace(
        /\s+/g,
        ' '
      );
    } else {
      merged.push({
        text: cleaned,
        isBullet,
        isBold: line.isBold,
        maxFontSize: line.maxFontSize,
        xMin: line.xMin,
        xMax: line.xMax,
        y: line.y,
        pageNumber: line.pageNumber,
      });
    }
  }

  return merged;
}

function parseAboutSection(lines: ReconstructedLine[]): string | undefined {
  if (lines.length === 0) return undefined;
  let text = '';
  for (const line of lines) {
    const part = line.text.replace(BULLET_PREFIX_RE, '').trim();
    if (!part) continue;
    if (!text) {
      text = part;
    } else if (text.endsWith('-') || text.endsWith('/')) {
      text = `${text}${part}`;
    } else {
      text = `${text} ${part}`;
    }
  }
  const normalized = text.replace(/\s+/g, ' ').trim();
  return normalized.length >= 10 ? normalized : undefined;
}

function splitSkillTokens(raw: string): string[] {
  return raw
    .split(/[,|•\u2022\u25AA\u00B7;]+/)
    .map((item) => item.replace(BULLET_PREFIX_RE, '').trim())
    .filter((item) => item.length > 0 && item.length <= 45);
}

function parseSkillsSection(lines: ReconstructedLine[]): SkillCategory[] {
  const categories: SkillCategory[] = [];
  const categoryMap = new Map<string, string[]>();
  const globalSeen = new Set<string>();

  const addSkills = (catName: string, items: string[]) => {
    const bucket = categoryMap.get(catName) ?? [];
    for (const item of items) {
      const normalized = item.toLowerCase();
      if (globalSeen.has(normalized)) continue;
      globalSeen.add(normalized);
      bucket.push(item);
    }
    if (bucket.length > 0 && !categoryMap.has(catName)) {
      categoryMap.set(catName, bucket);
    }
  };

  let currentCategory = 'Technical Skills';

  for (const line of lines) {
    const cleaned = line.text.replace(BULLET_PREFIX_RE, '').trim();
    if (!cleaned) continue;

    const colonIdx = cleaned.indexOf(':');
    if (colonIdx > 1 && colonIdx < 34) {
      const cat = cleaned.slice(0, colonIdx).trim();
      const rest = cleaned.slice(colonIdx + 1).trim();
      currentCategory = cat;
      if (rest) {
        addSkills(cat, splitSkillTokens(rest));
      }
      continue;
    }

    addSkills(currentCategory, splitSkillTokens(cleaned));
  }

  for (const [category, items] of categoryMap.entries()) {
    if (items.length > 0) {
      categories.push({ category, items });
    }
  }

  return categories;
}

function extractDurationFromText(text: string): { duration?: string; remainder: string } {
  const rangeMatch = text.match(DATE_RANGE_RE);
  if (rangeMatch) {
    const duration = rangeMatch[0].replace(/\s+/g, ' ').trim();
    const remainder = text
      .replace(rangeMatch[0], ' ')
      .replace(/\s*[|·•–—-]\s*$/, '')
      .replace(/^\s*[|·•–—-]\s*/, '')
      .replace(/\s{2,}/g, '   ')
      .trim();
    return { duration, remainder };
  }
  return { remainder: text.trim() };
}

function splitRoleAndCompany(headerText: string): {
  role: string;
  company?: string;
  location?: string;
} {
  // Handle triple-space separation from right-aligned text or | / — / @ / " at "
  const atMatch = headerText.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (atMatch?.[1] && atMatch?.[2]) {
    return { role: atMatch[1].trim(), company: atMatch[2].trim() };
  }

  const parts = headerText
    .split(/\s*(?:\||—|–|\s{3,})\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    return { role: parts[0]!, company: parts[1], location: parts[2] };
  }
  if (parts.length === 2) {
    return { role: parts[0]!, company: parts[1] };
  }

  const commaParts = headerText.split(',').map((p) => p.trim()).filter(Boolean);
  if (commaParts.length === 2 && commaParts[0]!.length <= 50 && commaParts[1]!.length <= 45) {
    return { role: commaParts[0]!, company: commaParts[1] };
  }

  return { role: headerText.trim() };
}

function parseExperienceSection(lines: ReconstructedLine[]): ExperienceItem[] {
  const items = mergeWrappedBulletLines(lines);
  if (items.length === 0) return [];

  const entries: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;

  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const next = items[i + 1];

    if (item.isBullet) {
      if (!current) {
        current = { role: 'Experience', highlights: [], isInternship: false };
        entries.push(current);
      }
      current.highlights.push(item.text);
      continue;
    }

    const { duration, remainder } = extractDurationFromText(item.text);
    const nextHasDate = Boolean(next && !next.isBullet && DATE_RANGE_RE.test(next.text));

    const startsNewEntry =
      Boolean(duration) ||
      nextHasDate ||
      item.isBold ||
      /\s(?:\||—|–|@|\bat\b)\s/i.test(item.text) ||
      !current;

    if (startsNewEntry) {
      const targetText = remainder || item.text;
      const parsed = splitRoleAndCompany(targetText);

      // Handle Company-first line followed by Role + Date line (e.g. "CloudScale Labs\nSoftware Intern | May 2024 - Aug 2024")
      if (
        current &&
        current.highlights.length === 0 &&
        !current.duration &&
        !current.company &&
        Boolean(duration) &&
        ROLE_TITLE_HINT_RE.test(parsed.role) &&
        !ROLE_TITLE_HINT_RE.test(current.role)
      ) {
        current.company = current.role;
        current.role = parsed.role || current.role;
        if (parsed.company && !current.location) {
          current.location = parsed.company;
        }
        current.duration = duration;
        current.isInternship = /\bintern\b|\binternship\b/i.test(current.role);
        continue;
      }

      const isInternship = /\bintern\b|\binternship\b/i.test(
        `${parsed.role} ${parsed.company ?? ''}`
      );

      current = {
        role: parsed.role || 'Role',
        ...(parsed.company ? { company: parsed.company } : {}),
        ...(duration ? { duration } : {}),
        ...(parsed.location ? { location: parsed.location } : {}),
        highlights: [],
        isInternship,
      };
      entries.push(current);

      // Consume next metadata line if it holds company/location/duration without bullets
      if (next && !next.isBullet && (DATE_RANGE_RE.test(next.text) || (!current.company && !next.isBold))) {
        const nextMeta = extractDurationFromText(next.text);
        if (nextMeta.duration && !current.duration) {
          current.duration = nextMeta.duration;
        }
        if (nextMeta.remainder) {
          const metaParts = splitRoleAndCompany(nextMeta.remainder);
          if (!current.company) {
            if (!ROLE_TITLE_HINT_RE.test(current.role) && ROLE_TITLE_HINT_RE.test(metaParts.role)) {
              current.company = current.role;
              current.role = metaParts.role;
              current.isInternship = /\bintern\b|\binternship\b/i.test(current.role);
              if (metaParts.company && !current.location) {
                current.location = metaParts.company;
              }
            } else {
              current.company = metaParts.role;
              if (metaParts.company && !current.location) {
                current.location = metaParts.company;
              }
            }
          } else if (!current.location && metaParts.role.length <= 45) {
            current.location = metaParts.role;
          }
        }
        i++;
      }
    } else if (current) {
      current.highlights.push(item.text);
    }
  }

  return entries.filter((e) => e.role.length > 0 && (e.highlights.length > 0 || e.company || e.duration));
}

function findMatchingAnnotationUrl(
  titleText: string,
  lineY: number,
  lineXMin: number,
  lineXMax: number,
  pageNumber: number,
  annotations: PdfLinkAnnotation[]
): string | undefined {
  const lowerTitle = titleText.toLowerCase();
  for (const annot of annotations) {
    if (annot.pageNumber && annot.pageNumber !== pageNumber) continue;
    const safe = sanitizeUrl(annot.url);
    if (!safe || annot.url.toLowerCase().startsWith('mailto:')) continue;
    const matchText = annot.matchedText?.toLowerCase() ?? '';
    const textMatches =
      Boolean(matchText) && (lowerTitle.includes(matchText) || matchText.includes(lowerTitle));
    const boxOverlaps =
      Math.abs(annot.y1 - lineY) <= 12 &&
      annot.x1 <= lineXMax + 12 &&
      annot.x2 >= lineXMin - 12;

    if (textMatches || boxOverlaps) {
      return safe;
    }
  }
  return undefined;
}

function looksLikeTechList(text: string): boolean {
  const tokens = text.split(/[,/|+·•]/).map((t) => t.trim()).filter(Boolean);
  return tokens.length >= 2 && tokens.every((t) => t.length <= 26 && t.split(/\s+/).length <= 3);
}

function parseProjectsSection(
  lines: ReconstructedLine[],
  annotations: PdfLinkAnnotation[]
): ProjectItem[] {
  const items = mergeWrappedBulletLines(lines);
  if (items.length === 0) return [];

  const projects: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  for (const item of items) {
    if (item.isBullet) {
      if (!current) {
        current = { name: 'Featured Project', techStack: [], highlights: [] };
        projects.push(current);
      }
      // Check if bullet is actually a tech stack line
      const techLine = item.text.match(/^(?:tech\s*stack|technologies|stack|built\s+with|tools)\s*[:\-]\s*(.+)$/i);
      if (techLine?.[1]) {
        current.techStack.push(...splitSkillTokens(techLine[1]));
      } else {
        current.highlights.push(item.text);
      }
      continue;
    }

    const techLine = item.text.match(/^(?:tech\s*stack|technologies|stack|built\s+with|tools)\s*[:\-]\s*(.+)$/i);
    if (techLine?.[1] && current) {
      current.techStack.push(...splitSkillTokens(techLine[1]));
      continue;
    }

    const inlineUrls = item.text.match(URL_RE) ?? [];
    const cleanedWithoutUrl = item.text.replace(URL_RE, '').replace(/\s*[|·•–—-]\s*$/, '').trim();
    const { duration, remainder } = extractDurationFromText(cleanedWithoutUrl);

    const startsNewProject =
      !current ||
      item.isBold ||
      Boolean(duration) ||
      inlineUrls.length > 0 ||
      /\s(?:\||—|–)\s/.test(remainder) ||
      (current.highlights.length > 0 && remainder.length <= 85);

    if (startsNewProject && remainder.length > 0) {
      const parts = remainder.split(/\s*(?:\||—|–|\s{3,})\s*/).map((p) => p.trim()).filter(Boolean);
      const projectName = parts[0]!;
      const techStack: string[] = [];
      let subtitle: string | undefined;

      for (const extra of parts.slice(1)) {
        if (looksLikeTechList(extra)) {
          techStack.push(...splitSkillTokens(extra));
        } else if (!subtitle) {
          subtitle = extra;
        }
      }

      const inlineSafeUrl = inlineUrls[0] ? sanitizeUrl(inlineUrls[0]) ?? undefined : undefined;
      const annotUrl = findMatchingAnnotationUrl(
        projectName,
        item.y,
        item.xMin,
        item.xMax,
        item.pageNumber,
        annotations
      );

      current = {
        name: projectName,
        ...(subtitle ? { subtitle } : {}),
        ...(duration ? { duration } : {}),
        ...(inlineSafeUrl || annotUrl ? { url: inlineSafeUrl || annotUrl } : {}),
        techStack,
        highlights: [],
      };
      projects.push(current);
    } else if (current) {
      if (looksLikeTechList(item.text) && current.techStack.length === 0) {
        current.techStack.push(...splitSkillTokens(item.text));
      } else {
        current.highlights.push(item.text);
      }
    }
  }

  return projects.filter((p) => p.name.length > 0);
}

function parseEducationSection(lines: ReconstructedLine[]): EducationItem[] {
  const items = mergeWrappedBulletLines(lines);
  if (items.length === 0) return [];

  const entries: EducationItem[] = [];
  let current: EducationItem | null = null;

  for (const item of items) {
    if (item.isBullet) {
      if (current) {
        current.details.push(item.text);
      }
      continue;
    }

    const gradeMatch = item.text.match(GRADE_RE);
    const grade = gradeMatch?.[0]?.trim();
    const withoutGrade = grade ? item.text.replace(grade, '').replace(/\s*[|·•,]\s*$/, '').trim() : item.text;
    const { duration, remainder } = extractDurationFromText(withoutGrade);
    const singleYear = !duration ? remainder.match(SINGLE_DATE_RE)?.[0] : undefined;

    const startsNewEdu =
      !current ||
      item.isBold ||
      (Boolean(duration) && (Boolean(current.duration) || EDUCATION_HINT_RE.test(remainder))) ||
      (EDUCATION_HINT_RE.test(remainder) && Boolean(current.degree || current.details.length > 0));

    if (startsNewEdu) {
      const parts = remainder.split(/\s*(?:\||—|–|\s{3,})\s*/).map((p) => p.trim()).filter(Boolean);
      const first = parts[0] || item.text;
      const second = parts[1];

      // Heuristic: if first looks like degree and second like institution, assign appropriately
      const firstIsDegree = /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc?|bachelor|master|m\.?\s?tech|m\.?\s?s\.?|mba|ph\.?\s?d|diploma)\b/i.test(first);
      const institution = firstIsDegree && second ? second : first;
      const degree = firstIsDegree && second ? first : second;

      current = {
        institution,
        ...(degree ? { degree } : {}),
        ...(duration || singleYear ? { duration: duration || singleYear } : {}),
        ...(grade ? { grade } : {}),
        details: [],
      };
      entries.push(current);
    } else if (current) {
      if (grade && !current.grade) {
        current.grade = grade;
      }
      if ((duration || singleYear) && !current.duration) {
        current.duration = duration || singleYear;
      }
      if (!current.degree && EDUCATION_HINT_RE.test(remainder)) {
        current.degree = remainder;
      } else if (remainder) {
        current.details.push(remainder);
      }
    }
  }

  return entries.filter((e) => e.institution.length > 0);
}

function parseCertificationsSection(
  lines: ReconstructedLine[],
  defaultKind: 'certification' | 'achievement',
  annotations: PdfLinkAnnotation[]
): CertificationItem[] {
  const items = mergeWrappedBulletLines(lines);
  const results: CertificationItem[] = [];

  for (const item of items) {
    const cleaned = item.text.replace(URL_RE, '').trim();
    if (!cleaned) continue;

    const inlineUrl = item.text.match(URL_RE)?.[0];
    const dateMatch = cleaned.match(DATE_RANGE_RE) ?? cleaned.match(SINGLE_DATE_RE);
    const date = dateMatch?.[0]?.trim();
    const withoutDate = date
      ? cleaned.replace(date, '').replace(/\s*[|·•,()–—-]+\s*$/, '').trim()
      : cleaned;

    const parts = withoutDate
      .split(/\s*(?:\||—|–|\s+-\s+|\s+by\s+)\s*/i)
      .map((p) => p.trim())
      .filter(Boolean);

    const title = parts[0] ?? withoutDate;
    const issuer = parts[1];
    const isAchievement =
      defaultKind === 'achievement' ||
      /\b(winner|finalist|rank|award|scholarship|hackathon|honor|medal|top\s+\d+)\b/i.test(title);

    const inlineSafe = inlineUrl ? sanitizeUrl(inlineUrl) : null;
    const safeUrl =
      inlineSafe ??
      findMatchingAnnotationUrl(
        title,
        item.y,
        item.xMin,
        item.xMax,
        item.pageNumber,
        annotations
      );

    results.push({
      title,
      ...(issuer ? { issuer } : {}),
      ...(date ? { date } : {}),
      ...(safeUrl ? { url: safeUrl } : {}),
      kind: isAchievement ? 'achievement' : 'certification',
    });
  }

  return results;
}

/**
 * Deterministically parses layout-analyzed PDF lines into a strictly grounded,
 * zero-hallucination PortfolioProfile. Empty sections are omitted automatically.
 */
export function parseResumeDocument(
  doc: AnalyzedDocument,
  sourceFileName: string
): PortfolioProfile {
  const headerLines: ReconstructedLine[] = [];
  const sections: Record<RawSectionKind, ReconstructedLine[]> = {
    about: [],
    skills: [],
    experience: [],
    projects: [],
    education: [],
    certifications: [],
    achievements: [],
    contact: [],
  };

  let activeSection: RawSectionKind | null = null;

  for (const line of doc.lines) {
    const heading = matchSectionHeading(line);
    if (heading) {
      activeSection = heading.kind;
      if (heading.inlineContent) {
        sections[activeSection].push({
          ...line,
          text: heading.inlineContent,
        });
      }
      continue;
    }

    if (!activeSection) {
      headerLines.push(line);
    } else {
      sections[activeSection].push(line);
    }
  }

  const { name, headline } = extractNameAndHeadline(headerLines, sourceFileName);
  const contact = extractContactInfo(headerLines, sections.contact, doc.lines, doc.links);
  const about = parseAboutSection(sections.about);
  const skills = parseSkillsSection(sections.skills);
  const experience = parseExperienceSection(sections.experience);
  const projects = parseProjectsSection(sections.projects, doc.links);
  const education = parseEducationSection(sections.education);
  const certifications = [
    ...parseCertificationsSection(sections.certifications, 'certification', doc.links),
    ...parseCertificationsSection(sections.achievements, 'achievement', doc.links),
  ];

  const baseProfile = {
    name,
    ...(headline ? { headline } : {}),
    brandHandle: deriveBrandHandle(name),
    ...(about ? { about } : {}),
    contact,
    skills,
    experience,
    projects,
    education,
    certifications,
  };

  const { presentSections, omittedSections } = computeSectionVisibility(baseProfile);
  const wordCount = doc.rawText.trim() ? doc.rawText.trim().split(/\s+/).length : 0;
  const linkCount =
    contact.links.length +
    projects.filter((p) => Boolean(p.url)).length +
    certifications.filter((c) => Boolean(c.url)).length;

  return {
    ...baseProfile,
    meta: {
      parserEngine: 'deterministic',
      sourceFileName,
      pageCount: doc.pageCount,
      layoutType: doc.layoutType,
      presentSections,
      omittedSections,
      parseTimeMs: 0,
      wordCount,
      linkCount,
      parsedAt: new Date().toISOString(),
    },
  };
}
