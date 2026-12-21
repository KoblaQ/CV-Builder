export interface PublicUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export type UserInfoEntry = {
  _id?: string;
  name: string;
  jobTitle: string;
  location?: string;
  tel: string;
  email: string;
  linkedIn: string;
  gitHub?: string;
};

export type AboutMeEntry = {
  _id?: string;
  role: string;
  description: string;
  isVisible: boolean;
};

export type WorkExperienceVersion = {
  _id?: string;
  versionName: string;
  position?: string;
  keywords: string[];
  jobDescription: string[];
};

export type WorkExperienceEntry = {
  _id?: string;
  companyName: string;
  position: string;
  startDate: string;
  endDate?: string;
  jobDescription: string[];
  isVisible: boolean;
  activeVersionId?: string;
  versions?: WorkExperienceVersion[];
};

export type EducationEntry = {
  _id?: string;
  degree: string;
  fieldOfStudy: string;
  institution: string;
  startYear: number;
  endYear?: number;
  gpa?: string;
  isVisible: boolean;
};

export type SkillEntry = {
  _id?: string;
  name: string;
  displayName?: string;
  categoryId: string;
  keywords: string[];
  isVisible: boolean;
  isBold?: boolean;
};

export type CustomSectionItem = {
  _id?: string;
  title: string;
  subtitle?: string;
  dateRange?: string;
  description?: string;
  bullets?: string[];
};

export type CustomSectionEntry = {
  _id?: string;
  title: string;
  isVisible: boolean;
  items: CustomSectionItem[];
};

export type ProjectEntry = {
  _id?: string;
  name: string;
  description: string;
  techStack: string[];
  keywords?: string[];
  url: string;
  isVisible: boolean;
};

export type LanguageEntry = {
  _id?: string;
  language: string;
  proficiency: string;
  isVisible: boolean;
};

export type CertificateEntry = {
  _id?: string;
  name: string;
  issueDate: string;
  expiryDate?: string;
  url?: string;
  isVisible: boolean;
};

export interface CvData {
  id?: string;
  user: string;
  cvName: string;
  targetJobTitle?: string;
  lastTailoredAt?: string;
  personalInfo: UserInfoEntry;
  aboutMe: AboutMeEntry[];
  workExperience: WorkExperienceEntry[];
  education: EducationEntry[];
  skills: SkillEntry[];
  projects: ProjectEntry[];
  languages: LanguageEntry[];
  certificates?: CertificateEntry[];
  sectionVisibility?: Record<string, boolean>;
  sectionOrder?: string[];
  customSections?: CustomSectionEntry[];
}

export interface TailorSkillMatch {
  skillId: string;
  name: string;
  categoryId: string;
  matchedTerms: string[];
  selected: boolean;
}

export interface TailorExperienceSelection {
  experienceId: string;
  companyName: string;
  selectedVersionId?: string;
  selectedVersionName?: string;
  previousVersionId?: string;
  matchedKeywords: string[];
  score: number;
  isVisible: boolean;
}

export interface TailorProjectRanking {
  projectId: string;
  name: string;
  techStack: string[];
  matchedTerms: string[];
  score: number;
  selected: boolean;
}

export interface TailorAboutMeSelection {
  aboutMeId: string;
  role: string;
  score: number;
  selected: boolean;
}

export interface TailorReport {
  jobTitle?: string;
  matchScore: number;
  extractedJobKeywords: string[];
  matchedSkills: TailorSkillMatch[];
  unmatchedSkills: TailorSkillMatch[];
  missingKeywords: string[];
  experienceSelections: TailorExperienceSelection[];
  projectRankings: TailorProjectRanking[];
  aboutMeSelection: TailorAboutMeSelection | null;
  applied: boolean;
}

export type EditorTab =
  | 'tailor'
  | 'personal'
  | 'about'
  | 'experience'
  | 'skills'
  | 'projects'
  | 'education'
  | 'sections';

export type PreviewMode = 'section' | 'general';
