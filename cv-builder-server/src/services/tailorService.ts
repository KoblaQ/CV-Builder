import {
  CvData,
  TailorAboutMeSelection,
  TailorExperienceSelection,
  TailorProjectRanking,
  TailorReport,
  TailorSkillMatch,
} from '../types';

const ALIAS_GROUPS: string[][] = [
  ['javascript', 'js', 'ecmascript'],
  ['typescript', 'ts'],
  ['node.js', 'nodejs', 'node'],
  ['react', 'reactjs', 'react.js'],
  ['next.js', 'nextjs'],
  ['vue', 'vuejs', 'vue.js'],
  ['angular', 'angularjs'],
  ['python', 'py'],
  ['postgresql', 'postgres', 'psql'],
  ['mongodb', 'mongo'],
  ['kubernetes', 'k8s'],
  ['amazon web services', 'aws'],
  ['google cloud', 'gcp'],
  ['microsoft azure', 'azure'],
  ['ci/cd', 'cicd', 'continuous integration', 'continuous delivery'],
  ['product management', 'product manager', 'pm'],
  ['project management', 'project manager'],
  ['user experience', 'ux'],
  ['user interface', 'ui'],
  ['ui/ux', 'ux/ui'],
  ['rest api', 'restful', 'rest'],
  ['graphql', 'gql'],
  ['docker', 'containerization', 'containers'],
  ['machine learning', 'ml'],
  ['artificial intelligence', 'ai'],
  ['sql', 'structured query language'],
  ['agile', 'scrum', 'kanban'],
  ['c#', 'csharp', '.net', 'dotnet'],
  ['c++', 'cpp'],
  ['tailwind', 'tailwindcss', 'tailwind css'],
  ['express', 'expressjs', 'express.js'],
  ['django', 'drf'],
  ['fastapi', 'fast api'],
  ['spring boot', 'spring'],
  ['go', 'golang'],
];

const INDUSTRY_KEYWORDS: string[] = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C#',
  'C++',
  'Go',
  'Rust',
  'Ruby',
  'PHP',
  'SQL',
  'React',
  'Next.js',
  'Vue',
  'Angular',
  'HTML',
  'CSS',
  'Tailwind CSS',
  'Node.js',
  'Express',
  'Django',
  'Flask',
  'FastAPI',
  'Spring Boot',
  '.NET',
  'GraphQL',
  'REST API',
  'PostgreSQL',
  'MongoDB',
  'MySQL',
  'Redis',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'CI/CD',
  'Git',
  'GitHub Actions',
  'Terraform',
  'Linux',
  'Testing',
  'Jest',
  'Vitest',
  'Playwright',
  'Cypress',
  'Machine Learning',
  'Data Analysis',
  'Pandas',
  'PyTorch',
  'TensorFlow',
  'Product Management',
  'Product Strategy',
  'Roadmap',
  'Stakeholder Management',
  'Agile',
  'Scrum',
  'Kanban',
  'Jira',
  'Figma',
  'UI/UX',
  'A/B Testing',
  'KPI',
  'OKR',
  'User Research',
  'Go-to-Market',
  'B2B',
  'SaaS',
  'Microservices',
  'Security',
  'OAuth',
  'JWT',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'you', 'are', 'will',
  'have', 'has', 'our', 'your', 'about', 'into', 'more', 'work', 'team',
  'role', 'experience', 'years', 'skills', 'ability', 'strong', 'including',
  'using', 'such', 'well', 'both', 'other', 'their', 'they', 'what', 'when',
  'where', 'which', 'while', 'within', 'without', 'across', 'through',
  'looking', 'join', 'help', 'build', 'building', 'develop', 'developing',
]);

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findExactTermMatch(
  originalText: string,
  term: string,
): string | null {
  const cleanTerm = term.trim();
  if (!cleanTerm) return null;
  const escaped = escapeRegExp(cleanTerm);
  const regex = new RegExp(
    `(?<![a-z0-9_+#.])${escaped}(?![a-z0-9_+#.])`,
    'i',
  );
  const match = originalText.match(regex);
  return match ? match[0] : null;
}

export function containsTerm(text: string, term: string): boolean {
  return findExactTermMatch(text, term) !== null;
}

function getAliases(term: string): string[] {
  const lower = term.trim().toLowerCase();
  const group = ALIAS_GROUPS.find((g) => g.includes(lower));
  return group ? group : [lower];
}

function findExactAliasMatch(originalText: string, term: string): string | null {
  for (const alias of getAliases(term)) {
    const exact = findExactTermMatch(originalText, alias);
    if (exact) return exact;
  }
  return null;
}

function matchesAnyAlias(text: string, term: string): boolean {
  return getAliases(term).some((alias) => containsTerm(text, alias));
}

function extractMeaningfulTokens(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export interface TailorOptions {
  jobDescription: string;
  jobTitle?: string;
  maxProjects?: number;
}

export function analyzeAndTailorCv(
  cv: CvData,
  options: TailorOptions,
): { tailoredCv: CvData; report: TailorReport } {
  const rawAdText = [options.jobTitle ?? '', options.jobDescription].join('\n');
  const combinedAdText = rawAdText.toLowerCase();
  const adTokens = extractMeaningfulTokens(combinedAdText);

  // 1. Extract known industry keywords from job ad
  const extractedJobKeywords = INDUSTRY_KEYWORDS.filter((kw) =>
    matchesAnyAlias(combinedAdText, kw),
  );

  // 2. Match CV skills
  const matchedSkills: TailorSkillMatch[] = [];
  const unmatchedSkills: TailorSkillMatch[] = [];
  const matchedCanonicalTerms = new Set<string>();

  const allSkillNamesLower = new Set(
    (cv.skills ?? []).map((s) => s.name.trim().toLowerCase()),
  );

  const updatedSkills = (cv.skills ?? []).map((skill) => {
    const ownNameLower = skill.name.trim().toLowerCase();
    const termsToCheck = Array.from(
      new Set([skill.name, ...(skill.keywords ?? [])].filter(Boolean)),
    );
    const matchedTerms: string[] = [];
    let exactAdWording: string | null = null;

    for (const term of termsToCheck) {
      const exact = findExactAliasMatch(rawAdText, term);
      if (exact) {
        matchedTerms.push(exact);
        const exactLower = exact.toLowerCase();
        const collidesWithOtherSkill =
          exactLower !== ownNameLower && allSkillNamesLower.has(exactLower);
        if (!exactAdWording && !collidesWithOtherSkill) {
          exactAdWording = exact;
        }
      }
    }
    const isMatch = matchedTerms.length > 0;

    if (isMatch) {
      matchedTerms.forEach((t) => {
        getAliases(t).forEach((alias) => matchedCanonicalTerms.add(alias));
      });
      getAliases(skill.name).forEach((alias) =>
        matchedCanonicalTerms.add(alias),
      );
    }

    const skillResult: TailorSkillMatch = {
      skillId: skill._id?.toString() ?? skill.name,
      name: exactAdWording ?? skill.displayName ?? skill.name,
      categoryId: skill.categoryId,
      matchedTerms,
      selected: isMatch,
    };

    if (isMatch) {
      matchedSkills.push(skillResult);
    } else {
      unmatchedSkills.push(skillResult);
    }

    return {
      ...skill,
      displayName: exactAdWording ?? skill.displayName ?? skill.name,
      isVisible: skill.isVisible ?? true,
      isBold: isMatch,
    };
  });

  // Keep all skills visible by default; matched skills are bolded
  const finalSkills = updatedSkills;

  // Missing keywords = extracted from job ad that weren't covered by user's matched skills
  const missingKeywords = extractedJobKeywords.filter((kw) => {
    const aliases = getAliases(kw);
    return !aliases.some((a) => matchedCanonicalTerms.has(a));
  });

  // 3. Score & switch Work Experience versions
  const experienceSelections: TailorExperienceSelection[] = [];
  const updatedWorkExperience = (cv.workExperience ?? []).map((exp) => {
    const expId = exp._id?.toString() ?? exp.companyName;
    const versions = exp.versions ?? [];

    if (versions.length > 0) {
      let bestVersion = versions[0];
      let bestScore = -1;
      let bestMatchedKeywords: string[] = [];

      for (const version of versions) {
        let score = 0;
        const versionMatchedKeywords: string[] = [];

        for (const kw of version.keywords ?? []) {
          if (matchesAnyAlias(combinedAdText, kw)) {
            score += 4;
            versionMatchedKeywords.push(kw);
          }
        }

        if (version.position) {
          const posTokens = extractMeaningfulTokens(version.position);
          for (const token of posTokens) {
            if (adTokens.has(token)) score += 2;
          }
        }

        const descTokens = extractMeaningfulTokens(
          (version.jobDescription ?? []).join(' '),
        );
        for (const token of descTokens) {
          if (adTokens.has(token)) score += 1;
        }

        if (score > bestScore) {
          bestScore = score;
          bestVersion = version;
          bestMatchedKeywords = versionMatchedKeywords;
        }
      }

      const selectedVersionId = bestVersion._id?.toString();
      experienceSelections.push({
        experienceId: expId,
        companyName: exp.companyName,
        previousVersionId: exp.activeVersionId,
        selectedVersionId,
        selectedVersionName: bestVersion.versionName,
        matchedKeywords: bestMatchedKeywords,
        score: Math.max(0, bestScore),
        isVisible: exp.isVisible,
      });

      return {
        ...exp,
        activeVersionId: selectedVersionId,
        position: bestVersion.position?.trim()
          ? bestVersion.position
          : exp.position,
        jobDescription:
          bestVersion.jobDescription.length > 0
            ? bestVersion.jobDescription
            : exp.jobDescription,
      };
    }

    // No versions defined: score base description
    const baseText = [exp.position, ...(exp.jobDescription ?? [])].join(' ');
    const baseTokens = extractMeaningfulTokens(baseText);
    let score = 0;
    for (const token of baseTokens) {
      if (adTokens.has(token)) score += 1;
    }

    experienceSelections.push({
      experienceId: expId,
      companyName: exp.companyName,
      matchedKeywords: [],
      score,
      isVisible: exp.isVisible,
    });

    return { ...exp };
  });

  // 4. Score, prioritize, and select Projects
  const scoredProjects = (cv.projects ?? []).map((project, index) => {
    let score = 0;
    const matchedTerms: string[] = [];

    for (const tech of project.techStack ?? []) {
      if (matchesAnyAlias(combinedAdText, tech)) {
        score += 5;
        matchedTerms.push(tech);
      }
    }

    for (const kw of project.keywords ?? []) {
      if (
        !matchedTerms.includes(kw) &&
        matchesAnyAlias(combinedAdText, kw)
      ) {
        score += 3;
        matchedTerms.push(kw);
      }
    }

    const descTokens = extractMeaningfulTokens(
      `${project.name} ${project.description}`,
    );
    for (const token of descTokens) {
      if (adTokens.has(token)) {
        score += 1;
      }
    }

    return {
      project,
      index,
      score,
      matchedTerms,
    };
  });

  // Sort descending by score, then original index
  scoredProjects.sort((a, b) => b.score - a.score || a.index - b.index);

  const hasAnyStrongProjectMatch = scoredProjects.some(
    (p) => p.matchedTerms.length > 0 || p.score >= 2,
  );
  const maxProjects = options.maxProjects ?? scoredProjects.length;

  const projectRankings: TailorProjectRanking[] = [];
  const updatedProjects = scoredProjects.map((entry, sortedIdx) => {
    const isRelevant = hasAnyStrongProjectMatch
      ? (entry.matchedTerms.length > 0 || entry.score >= 2) &&
        sortedIdx < maxProjects
      : entry.project.isVisible;

    projectRankings.push({
      projectId: entry.project._id?.toString() ?? entry.project.name,
      name: entry.project.name,
      techStack: entry.project.techStack ?? [],
      matchedTerms: entry.matchedTerms,
      score: entry.score,
      selected: isRelevant,
    });

    return {
      ...entry.project,
      isVisible: isRelevant,
    };
  });

  // 5. Score & select About Me
  let aboutMeSelection: TailorAboutMeSelection | null = null;
  const aboutList = cv.aboutMe ?? [];
  let updatedAboutMe = aboutList.map((a) => ({ ...a }));

  if (aboutList.length > 0) {
    let bestIdx = 0;
    let bestScore = -1;

    aboutList.forEach((about, idx) => {
      let score = 0;
      const roleTokens = extractMeaningfulTokens(about.role);
      for (const token of roleTokens) {
        if (adTokens.has(token)) score += 4;
      }
      if (containsTerm(combinedAdText, about.role)) {
        score += 6;
      }
      const descTokens = extractMeaningfulTokens(about.description);
      for (const token of descTokens) {
        if (adTokens.has(token)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    if (bestScore > 0) {
      updatedAboutMe = aboutList.map((about, idx) => ({
        ...about,
        isVisible: idx === bestIdx,
      }));
      const chosen = aboutList[bestIdx];
      aboutMeSelection = {
        aboutMeId: chosen._id?.toString() ?? chosen.role,
        role: chosen.role,
        score: bestScore,
        selected: true,
      };
    }
  }

  // 6. Compute overall match score
  const totalDemand = matchedSkills.length + missingKeywords.length;
  const matchScore =
    totalDemand > 0
      ? Math.min(100, Math.round((matchedSkills.length / totalDemand) * 100))
      : matchedSkills.length > 0
        ? 100
        : 0;

  const tailoredCv: CvData = {
    ...cv,
    targetJobTitle: options.jobTitle || cv.targetJobTitle,
    lastTailoredAt: new Date(),
    aboutMe: updatedAboutMe,
    workExperience: updatedWorkExperience,
    skills: finalSkills,
    projects: updatedProjects,
  };

  const report: TailorReport = {
    jobTitle: options.jobTitle,
    matchScore,
    extractedJobKeywords,
    matchedSkills,
    unmatchedSkills,
    missingKeywords,
    experienceSelections,
    projectRankings,
    aboutMeSelection,
    applied: false,
  };

  return { tailoredCv, report };
}
