import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import {
  AboutMeEntry,
  CertificateEntry,
  EducationEntry,
  LanguageEntry,
  NewCvDataEntry,
  ProjectEntry,
  SkillEntry,
  WorkExperienceEntry,
} from '../types';

export async function extractTextFromFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
): Promise<string> {
  const lowerName = originalName.toLowerCase();

  if (lowerName.endsWith('.pdf') || mimeType === 'application/pdf') {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return result.text ?? '';
    } finally {
      await parser.destroy();
    }
  }

  if (
    lowerName.endsWith('.docx') ||
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? '';
  }

  // Plain text / markdown fallback
  return buffer.toString('utf-8');
}

type SectionKey =
  | 'header'
  | 'profile'
  | 'experience'
  | 'skills'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'languages';

const SECTION_PATTERNS: { key: SectionKey; pattern: RegExp }[] = [
  { key: 'profile', pattern: /^(profile|summary|professional summary|about me|about)$/i },
  {
    key: 'experience',
    pattern: /^(experience|work experience|relevant work experience|employment|professional experience)$/i,
  },
  {
    key: 'skills',
    pattern: /^(skills|technical skills|core competencies|technologies)$/i,
  },
  {
    key: 'projects',
    pattern: /^(projects|relevant projects|personal projects|selected projects)$/i,
  },
  { key: 'education', pattern: /^(education|academic background)$/i },
  { key: 'certifications', pattern: /^(certifications|certificates|licenses)$/i },
  { key: 'languages', pattern: /^(languages)$/i },
];

const DATE_RANGE_REGEX =
  /((?:\d{2}\/\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4})\s*[–—\-]\s*(?:\d{2}\/\d{4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4}|present|current|now))/i;

function detectSection(line: string): SectionKey | null {
  const cleaned = line.replace(/[:\-_]+$/, '').trim();
  if (cleaned.length > 40) return null;
  for (const { key, pattern } of SECTION_PATTERNS) {
    if (pattern.test(cleaned)) return key;
  }
  return null;
}

function splitDateRange(rangeStr: string): { startDate: string; endDate?: string } {
  const parts = rangeStr.split(/\s*[–—\-]\s*/);
  const startDate = parts[0]?.trim() ?? '';
  const rawEnd = parts[1]?.trim() ?? '';
  const endDate =
    !rawEnd || /^(present|current|now)$/i.test(rawEnd) ? undefined : rawEnd;
  return { startDate, endDate };
}

function extractYear(dateStr: string): number {
  const match = dateStr.match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : new Date().getFullYear();
}

export function parseCvTextToData(
  rawText: string,
  cvName: string,
): NewCvDataEntry {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: Record<SectionKey, string[]> = {
    header: [],
    profile: [],
    experience: [],
    skills: [],
    projects: [],
    education: [],
    certifications: [],
    languages: [],
  };

  let currentSection: SectionKey = 'header';
  for (const line of lines) {
    const detected = detectSection(line);
    if (detected) {
      currentSection = detected;
      continue;
    }
    sections[currentSection].push(line);
  }

  // 1. Parse Personal Info from header + full text fallback
  const headerText = sections.header.join('\n') || lines.slice(0, 6).join('\n');
  const emailMatch = headerText.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  );
  const telMatch = headerText.match(/(\+?\d[\d\s\-()]{7,}\d)/);
  const linkedInMatch = headerText.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s|,;]+/i,
  );
  const gitHubMatch = headerText.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s|,;]+/i,
  );

  const nameLine =
    sections.header.find(
      (l) =>
        !l.includes('@') &&
        !l.toLowerCase().includes('linkedin.com') &&
        !l.toLowerCase().includes('github.com') &&
        l.length <= 60,
    ) ?? 'Imported CV';

  // 2. Parse Profile / About Me
  const aboutMe: AboutMeEntry[] = [];
  if (sections.profile.length > 0) {
    aboutMe.push({
      role: 'General Profile',
      description: sections.profile.join(' '),
      isVisible: true,
    });
  }

  // 3. Parse Work Experience
  const workExperience: WorkExperienceEntry[] = [];
  let currentExp: WorkExperienceEntry | null = null;

  for (const line of sections.experience) {
    const dateMatch = line.match(DATE_RANGE_REGEX);
    const isBullet = /^[•\-*▪‣]/.test(line);

    if (dateMatch && !isBullet) {
      if (currentExp) {
        currentExp.versions = [
          {
            versionName: currentExp.position || 'Default',
            position: currentExp.position,
            keywords: [],
            jobDescription: [...currentExp.jobDescription],
          },
        ];
        workExperience.push(currentExp);
      }

      const { startDate, endDate } = splitDateRange(dateMatch[1]);
      const titlePart = line.replace(dateMatch[1], '').trim();
      // Try splitting "Position Company" or "Position | Company" or "Position · Company"
      let position = titlePart;
      let companyName = '';

      if (titlePart.includes('|')) {
        const [p, c] = titlePart.split('|').map((s) => s.trim());
        position = p || titlePart;
        companyName = c || '';
      } else if (titlePart.includes(' - ')) {
        const [p, c] = titlePart.split(' - ').map((s) => s.trim());
        position = p || titlePart;
        companyName = c || '';
      } else {
        // Check if company has a known separator or double spaces
        const multiSpace = titlePart.split(/\s{2,}/);
        if (multiSpace.length >= 2) {
          position = multiSpace[0].trim();
          companyName = multiSpace.slice(1).join(' ').trim();
        } else {
          position = titlePart;
          companyName = 'Company';
        }
      }

      currentExp = {
        companyName: companyName || 'Company',
        position: position || 'Role',
        startDate,
        endDate,
        jobDescription: [],
        isVisible: true,
      };
    } else if (currentExp) {
      if (isBullet) {
        const cleaned = line.replace(/^[•\-*▪‣]\s*/, '').trim();
        if (cleaned) currentExp.jobDescription.push(cleaned);
      } else if (currentExp.jobDescription.length > 0) {
        // Wrapped continuation line for the previous bullet
        const lastIdx = currentExp.jobDescription.length - 1;
        currentExp.jobDescription[lastIdx] =
          `${currentExp.jobDescription[lastIdx]} ${line}`;
      } else if (currentExp.companyName === 'Company') {
        currentExp.companyName = line;
      } else {
        currentExp.jobDescription.push(line);
      }
    }
  }
  if (currentExp) {
    currentExp.versions = [
      {
        versionName: currentExp.position || 'Default',
        position: currentExp.position,
        keywords: [],
        jobDescription: [...currentExp.jobDescription],
      },
    ];
    workExperience.push(currentExp);
  }

  // 4. Parse Skills & inline Languages
  const skills: SkillEntry[] = [];
  const languages: LanguageEntry[] = [];

  for (const line of sections.skills) {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 35) {
      const category = line.slice(0, colonIdx).trim();
      const rest = line.slice(colonIdx + 1).trim();
      const items = rest
        .split(/[·•,|]/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (/^languages?$/i.test(category)) {
        for (const item of items) {
          const parenMatch = item.match(/^([^(]+)\(([^)]+)\)$/);
          if (parenMatch) {
            languages.push({
              language: parenMatch[1].trim(),
              proficiency: parenMatch[2].trim(),
              isVisible: true,
            });
          } else {
            languages.push({
              language: item,
              proficiency: 'Proficient',
              isVisible: true,
            });
          }
        }
      } else {
        for (const item of items) {
          skills.push({
            name: item,
            categoryId: category,
            keywords: [item.toLowerCase()],
            isVisible: true,
          });
        }
      }
    } else {
      const items = line
        .split(/[·•,|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      for (const item of items) {
        skills.push({
          name: item,
          categoryId: 'Technical Skills',
          keywords: [item.toLowerCase()],
          isVisible: true,
        });
      }
    }
  }

  // Explicit Languages section
  for (const line of sections.languages) {
    const items = line
      .split(/[·•,|]/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const item of items) {
      const parenMatch = item.match(/^([^(]+)\(([^)]+)\)$/);
      if (parenMatch) {
        languages.push({
          language: parenMatch[1].trim(),
          proficiency: parenMatch[2].trim(),
          isVisible: true,
        });
      } else {
        languages.push({
          language: item,
          proficiency: 'Proficient',
          isVisible: true,
        });
      }
    }
  }

  // 5. Parse Projects
  const projects: ProjectEntry[] = [];
  for (let i = 0; i < sections.projects.length; i++) {
    const line = sections.projects[i];
    if (/^[•\-*]/.test(line) && projects.length > 0) {
      const last = projects[projects.length - 1];
      const cleaned = line.replace(/^[•\-*]\s*/, '').trim();
      last.description = last.description
        ? `${last.description} ${cleaned}`
        : cleaned;
      continue;
    }

    const urlMatch = line.match(/https?:\/\/\S+/i);
    const name = line.replace(/https?:\/\/\S+/i, '').trim();
    const nextLine = sections.projects[i + 1];
    let description = '';
    if (nextLine && !nextLine.match(/https?:\/\/\S+/i) && nextLine.length > 25) {
      description = nextLine.replace(/^[•\-*]\s*/, '').trim();
      i++;
    }

    if (name) {
      projects.push({
        name,
        description: description || name,
        techStack: [],
        url: urlMatch ? urlMatch[0] : '',
        isVisible: true,
      });
    }
  }

  // 6. Parse Education
  const education: EducationEntry[] = [];
  for (let i = 0; i < sections.education.length; i++) {
    const line = sections.education[i];
    const dateMatch = line.match(DATE_RANGE_REGEX);
    if (dateMatch) {
      const { startDate, endDate } = splitDateRange(dateMatch[1]);
      const titlePart = line.replace(dateMatch[1], '').trim();
      const [degree, ...fieldParts] = titlePart.split(',');
      const nextLine = sections.education[i + 1];
      let institution = 'Institution';
      if (nextLine && !DATE_RANGE_REGEX.test(nextLine)) {
        institution = nextLine;
        i++;
      }

      education.push({
        degree: degree?.trim() || titlePart,
        fieldOfStudy: fieldParts.join(',').trim() || 'General',
        institution,
        startYear: extractYear(startDate),
        endYear: endDate ? extractYear(endDate) : undefined,
        isVisible: true,
      });
    }
  }

  // 7. Parse Certifications
  const certificates: CertificateEntry[] = sections.certifications.map((line) => {
    const yearMatch = line.match(/\b(19|20)\d{2}\b/);
    return {
      name: line.replace(/^[•\-*]\s*/, '').trim(),
      issueDate: yearMatch ? yearMatch[0] : '',
      isVisible: true,
    };
  });

  return {
    cvName: cvName.trim() || 'Imported CV',
    personalInfo: {
      name: nameLine,
      jobTitle: workExperience[0]?.position ?? '',
      location: '',
      tel: telMatch ? telMatch[1].trim() : '',
      email: emailMatch ? emailMatch[0].trim() : '',
      linkedIn: linkedInMatch
        ? linkedInMatch[0].startsWith('http')
          ? linkedInMatch[0]
          : `https://${linkedInMatch[0]}`
        : '',
      gitHub: gitHubMatch
        ? gitHubMatch[0].startsWith('http')
          ? gitHubMatch[0]
          : `https://${gitHubMatch[0]}`
        : '',
    },
    aboutMe,
    workExperience,
    education,
    skills,
    projects,
    languages,
    certificates,
  };
}
