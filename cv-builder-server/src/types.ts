import {
  NewAboutMeEntrySchema,
  NewUserEntrySchema,
  UpdateUserEntrySchema,
  NewUserInfoEntrySchema,
  NewWorkExperienceEntrySchema,
  NewWorkExperienceVersionSchema,
  NewEducationEntrySchema,
  NewSkillsCategoryEntrySchema,
  NewSkillEntrySchema,
  NewProjectEntrySchema,
  NewLanguageEntrySchema,
  NewCertificateEntrySchema,
  NewCvDataEntrySchema,
  UpdateCvDataEntrySchema,
  RegisterSchema,
  LoginSchema,
  TailorRequestSchema,
} from './utils';
import { z } from 'zod';

// USER INFORMATION
export type IUser = {
  _id?: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  googleId?: string;
  authProvider?: 'local' | 'google';
  passwordHash?: string;
  cvs?: string[];
};

export type PublicUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
};

export type NonSensitiveUser = Omit<IUser, 'passwordHash'>;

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

export interface SkillsCategory {
  _id?: string;
  id: string;
  name: string;
  isVisible: boolean;
}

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
  lastTailoredAt?: string | Date;
  personalInfo: UserInfoEntry;
  aboutMe?: AboutMeEntry[];
  workExperience?: WorkExperienceEntry[];
  education?: EducationEntry[];
  skills?: SkillEntry[];
  projects?: ProjectEntry[];
  languages?: LanguageEntry[];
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

// Infer from the schema (./utils)
export type NewUserEntry = z.infer<typeof NewUserEntrySchema>;
export type UpdateUserEntry = z.infer<typeof UpdateUserEntrySchema>;
export type RegisterEntry = z.infer<typeof RegisterSchema>;
export type LoginEntry = z.infer<typeof LoginSchema>;
export type NewUserInfoEntry = z.infer<typeof NewUserInfoEntrySchema>;
export type NewAboutMeEntry = z.infer<typeof NewAboutMeEntrySchema>;
export type NewWorkExperienceVersion = z.infer<
  typeof NewWorkExperienceVersionSchema
>;
export type NewWorkExperienceEntry = z.infer<
  typeof NewWorkExperienceEntrySchema
>;
export type NewEducationEntry = z.infer<typeof NewEducationEntrySchema>;
export type NewSkillEntry = z.infer<typeof NewSkillEntrySchema>;
export type NewProjectEntry = z.infer<typeof NewProjectEntrySchema>;
export type NewLanguageEntry = z.infer<typeof NewLanguageEntrySchema>;
export type NewCertificateEntry = z.infer<typeof NewCertificateEntrySchema>;
export type NewSkillsCategoryEntry = z.infer<
  typeof NewSkillsCategoryEntrySchema
>;
export type NewCvDataEntry = z.infer<typeof NewCvDataEntrySchema>;
export type UpdateCvDataEntry = z.infer<typeof UpdateCvDataEntrySchema>;
export type TailorRequest = z.infer<typeof TailorRequestSchema>;
