import mongoose from 'mongoose';
import {
  CvData,
  NewCvDataEntry,
  TailorReport,
  TailorRequest,
  UserInfoEntry,
} from '../types';
import CV from '../models/cv';
import { analyzeAndTailorCv } from './tailorService';

const isValidObjectId = (id: string): boolean =>
  mongoose.Types.ObjectId.isValid(id);

const getCvsByUser = async (userId: string): Promise<CvData[]> => {
  return CV.find({ user: userId }).sort({ updatedAt: -1 });
};

const findByIdForUser = async (
  id: string,
  userId: string,
): Promise<CvData | null> => {
  if (!isValidObjectId(id)) return null;
  return CV.findOne({ _id: id, user: userId });
};

const addCV = async (
  entry: NewCvDataEntry,
  userId: string,
): Promise<CvData> => {
  const newCVEntry = new CV({
    ...entry,
    user: userId,
  });
  return newCVEntry.save();
};

const duplicateCV = async (
  cvId: string,
  userId: string,
  newName?: string,
): Promise<CvData | null> => {
  const existing = await findByIdForUser(cvId, userId);
  if (!existing) return null;

  const plain = (existing as unknown as { toObject: () => CvData }).toObject();
  const { id: _id, ...rest } = plain as CvData & { _id?: unknown };
  delete (rest as Record<string, unknown>)._id;
  delete (rest as Record<string, unknown>).createdAt;
  delete (rest as Record<string, unknown>).updatedAt;

  const cloned = new CV({
    ...rest,
    user: userId,
    cvName: newName?.trim() || `${existing.cvName} (Copy)`,
  });

  return cloned.save();
};

const updateCvMeta = async (
  cvId: string,
  userId: string,
  fields: {
    cvName?: string;
    targetJobTitle?: string;
    sectionVisibility?: Record<string, boolean>;
    sectionOrder?: string[];
  },
): Promise<CvData | null> => {
  if (!isValidObjectId(cvId)) return null;
  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $set: fields },
    { returnDocument: 'after' },
  );
};

const updatePersonalInfo = async (
  cvId: string,
  userId: string,
  personalInfo: UserInfoEntry,
): Promise<CvData | null> => {
  if (!isValidObjectId(cvId)) return null;
  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $set: { personalInfo } },
    { returnDocument: 'after' },
  );
};

const updateSectionItem = async (
  cvId: string,
  userId: string,
  section: keyof CvData,
  itemId: string,
  updateFields: Record<string, unknown>,
): Promise<CvData | null> => {
  if (!isValidObjectId(cvId) || !isValidObjectId(itemId)) return null;

  const filter = { _id: cvId, user: userId, [`${section}._id`]: itemId };
  const setPayload = Object.fromEntries(
    Object.entries(updateFields)
      .filter(([key]) => key !== '_id')
      .map(([key, value]) => [`${section}.$.${key}`, value]),
  );

  return CV.findOneAndUpdate(
    filter,
    { $set: setPayload },
    { returnDocument: 'after' },
  );
};

const addSectionItem = async (
  cvId: string,
  userId: string,
  section: keyof CvData,
  item: Record<string, unknown>,
): Promise<CvData | null> => {
  if (!isValidObjectId(cvId)) return null;

  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $push: { [section]: item } },
    { returnDocument: 'after' },
  );
};

const deleteSectionItem = async (
  cvId: string,
  userId: string,
  section: keyof CvData,
  itemId: string,
): Promise<CvData | null> => {
  if (!isValidObjectId(cvId) || !isValidObjectId(itemId)) return null;

  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $pull: { [section]: { _id: itemId } } },
    { returnDocument: 'after' },
  );
};

const switchExperienceVersion = async (
  cvId: string,
  userId: string,
  expId: string,
  versionId: string,
): Promise<CvData | null> => {
  const cv = await findByIdForUser(cvId, userId);
  if (!cv) return null;

  const exp = cv.workExperience?.find((w) => w._id?.toString() === expId);
  if (!exp) return null;

  const version = exp.versions?.find((v) => v._id?.toString() === versionId);
  if (!version) return null;

  const updateFields: Record<string, unknown> = {
    'workExperience.$.activeVersionId': versionId,
    'workExperience.$.jobDescription': version.jobDescription,
  };
  if (version.position?.trim()) {
    updateFields['workExperience.$.position'] = version.position;
  }

  return CV.findOneAndUpdate(
    { _id: cvId, user: userId, 'workExperience._id': expId },
    { $set: updateFields },
    { returnDocument: 'after' },
  );
};

const tailorCV = async (
  cvId: string,
  userId: string,
  request: TailorRequest,
): Promise<{ cv: CvData; report: TailorReport } | null> => {
  const existing = await findByIdForUser(cvId, userId);
  if (!existing) return null;

  const plain = (existing as unknown as { toObject: () => CvData }).toObject();
  const { tailoredCv, report } = analyzeAndTailorCv(plain, {
    jobDescription: request.jobDescription,
    jobTitle: request.jobTitle,
    maxProjects: request.maxProjects,
  });

  if (!request.applyChanges) {
    return { cv: existing, report };
  }

  const updated = await CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    {
      $set: {
        targetJobTitle: tailoredCv.targetJobTitle,
        lastTailoredAt: tailoredCv.lastTailoredAt,
        aboutMe: tailoredCv.aboutMe,
        workExperience: tailoredCv.workExperience,
        skills: tailoredCv.skills,
        projects: tailoredCv.projects,
      },
    },
    { returnDocument: 'after' },
  );

  if (!updated) return null;
  return { cv: updated, report: { ...report, applied: true } };
};

const reorderSection = async (
  cvId: string,
  userId: string,
  section: 'workExperience' | 'projects' | 'skills' | 'education',
  orderedIds: string[],
): Promise<CvData | null> => {
  const existing = await findByIdForUser(cvId, userId);
  if (!existing) return null;

  const plain = (existing as unknown as { toObject: () => CvData }).toObject();
  const list = (plain[section] ?? []) as { _id?: { toString(): string } | string }[];
  const byId = new Map(list.map((item) => [item._id?.toString() ?? '', item]));

  const reordered = orderedIds
    .map((id) => byId.get(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  // Append any items not included in orderedIds so nothing is ever lost
  const included = new Set(orderedIds);
  for (const item of list) {
    const id = item._id?.toString() ?? '';
    if (!included.has(id)) {
      reordered.push(item);
    }
  }

  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $set: { [section]: reordered } },
    { returnDocument: 'after' },
  );
};

const setSkillsBoldBatch = async (
  cvId: string,
  userId: string,
  skillIds: string[],
  isBold: boolean,
): Promise<CvData | null> => {
  const existing = await findByIdForUser(cvId, userId);
  if (!existing) return null;

  const idSet = new Set(skillIds);
  const plain = (existing as unknown as { toObject: () => CvData }).toObject();
  const updatedSkills = (plain.skills ?? []).map((skill) =>
    idSet.has(skill._id?.toString() ?? '') ? { ...skill, isBold } : skill,
  );

  return CV.findOneAndUpdate(
    { _id: cvId, user: userId },
    { $set: { skills: updatedSkills } },
    { returnDocument: 'after' },
  );
};

const deleteCV = async (
  id: string,
  userId: string,
): Promise<CvData | null> => {
  if (!isValidObjectId(id)) return null;
  return CV.findOneAndDelete({ _id: id, user: userId });
};

export default {
  getCvsByUser,
  findByIdForUser,
  addCV,
  duplicateCV,
  updateCvMeta,
  updatePersonalInfo,
  updateSectionItem,
  addSectionItem,
  deleteSectionItem,
  switchExperienceVersion,
  tailorCV,
  reorderSection,
  setSkillsBoldBatch,
  deleteCV,
};
