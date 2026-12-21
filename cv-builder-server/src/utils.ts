import {
  NewUserEntry,
  UpdateUserEntry,
  UserInfoEntry,
  AboutMeEntry,
  WorkExperienceEntry,
  EducationEntry,
  NewSkillsCategoryEntry,
  SkillEntry,
  ProjectEntry,
  LanguageEntry,
  CertificateEntry,
  NewCvDataEntry,
  UpdateCvDataEntry,
} from './types';

import { z } from 'zod';

// Auth Schemas
export const RegisterSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const LoginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

// User Entry Schema
export const NewUserEntrySchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.string().trim().email(),
  phone: z.string().trim().optional(),
  password: z.string().min(8),
  cvs: z.array(z.string()).optional(),
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export const toNewUserEntry = (object: unknown): NewUserEntry => {
  return NewUserEntrySchema.parse(object);
};

// Update User Schema
export const UpdateUserEntrySchema = NewUserEntrySchema.partial().omit({
  password: true,
});

export const toUpdateUser = (object: unknown): UpdateUserEntry => {
  return UpdateUserEntrySchema.parse(object);
};

const isSafeExternalUrl = (val: string): boolean => {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return true;
};

const SafeUrlString = z
  .string()
  .refine(isSafeExternalUrl, 'URL uses a disallowed protocol');

// UserInfo Entry Schema
export const NewUserInfoEntrySchema = z.object({
  name: z.string(),
  jobTitle: z.string(),
  location: z.string().optional(),
  tel: z.string(),
  email: z.string(),
  linkedIn: SafeUrlString,
  gitHub: SafeUrlString.optional(),
});

export const toNewUserInfoEntry = (object: unknown): UserInfoEntry => {
  return NewUserInfoEntrySchema.parse(object);
};

// AboutMe Entry Schema
export const NewAboutMeEntrySchema = z.object({
  role: z.string().trim().min(1),
  description: z.string().trim().min(1),
  isVisible: z.boolean(),
});

export const toNewAboutMeEntry = (object: unknown): AboutMeEntry => {
  return NewAboutMeEntrySchema.parse(object);
};

// WorkExperience Version Schema
export const NewWorkExperienceVersionSchema = z.object({
  _id: z.string().optional(),
  versionName: z.string().trim().min(1),
  position: z.string().optional(),
  keywords: z.array(z.string()).default([]),
  jobDescription: z.array(z.string()).default([]),
});

// WorkExperience Entry Schema
export const NewWorkExperienceEntrySchema = z.object({
  companyName: z.string().trim().min(1),
  position: z.string().trim().min(1),
  startDate: z.string(),
  endDate: z.string().optional(),
  jobDescription: z.array(z.string()),
  isVisible: z.boolean(),
  activeVersionId: z.string().optional(),
  versions: z.array(NewWorkExperienceVersionSchema).optional(),
});

export const toNewWorkExperienceEntry = (
  object: unknown,
): WorkExperienceEntry => {
  return NewWorkExperienceEntrySchema.parse(object);
};

// Education Entry Schema
export const NewEducationEntrySchema = z.object({
  degree: z.string().trim().min(1),
  fieldOfStudy: z.string().trim().min(1),
  institution: z.string().trim().min(1),
  startYear: z.number(),
  endYear: z.number().optional(),
  gpa: z.string().optional(),
  isVisible: z.boolean(),
});

export const toNewEducationEntry = (object: unknown): EducationEntry => {
  return NewEducationEntrySchema.parse(object);
};

// SkillsCategory Entry Schema
export const NewSkillsCategoryEntrySchema = z.object({
  name: z.string(),
});

export const toNewSkillsCategoryEntry = (
  object: unknown,
): NewSkillsCategoryEntry => {
  return NewSkillsCategoryEntrySchema.parse(object);
};

// Skill Entry Schema
export const NewSkillEntrySchema = z.object({
  name: z.string().trim().min(1),
  displayName: z.string().trim().optional(),
  categoryId: z.string().trim().min(1),
  keywords: z.array(z.string()),
  isVisible: z.boolean(),
  isBold: z.boolean().optional(),
});

export const toNewSkillEntry = (object: unknown): SkillEntry => {
  return NewSkillEntrySchema.parse(object);
};

// Project Entry Schema
export const NewProjectEntrySchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  techStack: z.array(z.string()),
  keywords: z.array(z.string()).optional(),
  url: SafeUrlString.default(''),
  isVisible: z.boolean(),
});

export const toNewProjectEntry = (object: unknown): ProjectEntry => {
  return NewProjectEntrySchema.parse(object);
};

// Language Entry Schema
export const NewLanguageEntrySchema = z.object({
  language: z.string().trim().min(1),
  proficiency: z.string().trim().min(1),
  isVisible: z.boolean(),
});

export const toNewLanguageEntry = (object: unknown): LanguageEntry => {
  return NewLanguageEntrySchema.parse(object);
};

// Certificates Entry Schema
export const NewCertificateEntrySchema = z.object({
  name: z.string().trim().min(1),
  issueDate: z.string(),
  expiryDate: z.string().optional(),
  url: z.string().optional(),
  isVisible: z.boolean(),
});

export const toNewCertificateEntry = (object: unknown): CertificateEntry => {
  return NewCertificateEntrySchema.parse(object);
};

// Custom Section Schema
export const NewCustomSectionItemSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1),
  subtitle: z.string().optional(),
  dateRange: z.string().optional(),
  description: z.string().optional(),
  bullets: z.array(z.string()).optional(),
});

export const NewCustomSectionEntrySchema = z.object({
  title: z.string().trim().min(1),
  isVisible: z.boolean().default(true),
  items: z.array(NewCustomSectionItemSchema).default([]),
});

// CvData Entry Schema
export const NewCvDataEntrySchema = z.object({
  user: z.string().optional(),
  cvName: z.string().trim().min(1),
  targetJobTitle: z.string().optional(),
  personalInfo: NewUserInfoEntrySchema,
  aboutMe: z.array(NewAboutMeEntrySchema).optional(),
  workExperience: z.array(NewWorkExperienceEntrySchema).optional(),
  education: z.array(NewEducationEntrySchema).optional(),
  skills: z.array(NewSkillEntrySchema).optional(),
  projects: z.array(NewProjectEntrySchema).optional(),
  languages: z.array(NewLanguageEntrySchema).optional(),
  certificates: z.array(NewCertificateEntrySchema).optional(),
});

export const toNewCvDataEntry = (object: unknown): NewCvDataEntry => {
  return NewCvDataEntrySchema.parse(object);
};

// Update CvData Schema
export const UpdateCvDataEntrySchema = NewCvDataEntrySchema.partial();

export const toUpdateCvData = (object: unknown): UpdateCvDataEntry => {
  return UpdateCvDataEntrySchema.parse(object);
};

// Tailor Request Schema
export const TailorRequestSchema = z.object({
  jobDescription: z
    .string()
    .trim()
    .min(20, 'Please paste at least 20 characters of the job description'),
  jobTitle: z.string().trim().optional(),
  applyChanges: z.boolean().optional().default(true),
  maxProjects: z.number().int().min(1).max(20).optional(),
});
