import { Schema, model } from 'mongoose';
import {
  AboutMeEntry,
  CertificateEntry,
  CustomSectionEntry,
  CustomSectionItem,
  CvData,
  EducationEntry,
  LanguageEntry,
  ProjectEntry,
  SkillEntry,
  UserInfoEntry,
  WorkExperienceEntry,
  WorkExperienceVersion,
} from '../types';

export const userInfoEntrySchema = new Schema<UserInfoEntry>({
  name: String,
  jobTitle: String,
  location: String,
  tel: String,
  email: String,
  linkedIn: String,
  gitHub: String,
});

export const aboutMeSchema = new Schema<AboutMeEntry>({
  role: String,
  description: String,
  isVisible: Boolean,
});

export const workExperienceVersionSchema = new Schema<WorkExperienceVersion>({
  versionName: { type: String, required: true },
  position: String,
  keywords: [String],
  jobDescription: [String],
});

export const workExperienceSchema = new Schema<WorkExperienceEntry>({
  companyName: String,
  position: String,
  startDate: String,
  endDate: String,
  jobDescription: [String],
  isVisible: Boolean,
  activeVersionId: String,
  versions: [workExperienceVersionSchema],
});

export const educationSchema = new Schema<EducationEntry>({
  degree: String,
  fieldOfStudy: String,
  institution: String,
  startYear: Number,
  endYear: Number,
  gpa: String,
  isVisible: Boolean,
});

export const skillSchema = new Schema<SkillEntry>({
  name: String,
  displayName: String,
  categoryId: String,
  keywords: [String],
  isVisible: Boolean,
  isBold: { type: Boolean, default: false },
});

export const customSectionItemSchema = new Schema<CustomSectionItem>({
  title: { type: String, required: true },
  subtitle: String,
  dateRange: String,
  description: String,
  bullets: [String],
});

export const customSectionSchema = new Schema<CustomSectionEntry>({
  title: { type: String, required: true },
  isVisible: { type: Boolean, default: true },
  items: [customSectionItemSchema],
});

export const projectSchema = new Schema<ProjectEntry>({
  name: String,
  description: String,
  techStack: [String],
  keywords: [String],
  url: String,
  isVisible: Boolean,
});

export const languageSchema = new Schema<LanguageEntry>({
  language: String,
  proficiency: String,
  isVisible: Boolean,
});

export const certificateSchema = new Schema<CertificateEntry>({
  name: String,
  issueDate: String,
  expiryDate: String,
  url: String,
  isVisible: Boolean,
});

const cvSchema = new Schema<CvData>(
  {
    user: { type: String, required: true, index: true },
    cvName: { type: String, required: true },
    targetJobTitle: String,
    lastTailoredAt: Date,
    personalInfo: userInfoEntrySchema,
    aboutMe: [aboutMeSchema],
    workExperience: [workExperienceSchema],
    education: [educationSchema],
    skills: [skillSchema],
    projects: [projectSchema],
    languages: [languageSchema],
    certificates: [certificateSchema],
    sectionVisibility: { type: Schema.Types.Mixed, default: {} },
    sectionOrder: [String],
    customSections: [customSectionSchema],
  },
  { timestamps: true },
);

cvSchema.set('toJSON', {
  transform: (_document, returnedObject: Record<string, any>) => {
    returnedObject.id = returnedObject._id?.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
  },
});

const CV = model<CvData>('CV', cvSchema);

export default CV;
