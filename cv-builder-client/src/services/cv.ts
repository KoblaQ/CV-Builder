import type { CvData, TailorReport, UserInfoEntry } from '../types';
import { apiClient } from './api';

const getAll = async (): Promise<CvData[]> => {
  const { data } = await apiClient.get<CvData[]>('/cvs');
  return data;
};

const getByID = async (id: string): Promise<CvData> => {
  const { data } = await apiClient.get<CvData>(`/cvs/${id}`);
  return data;
};

const createCV = async (payload: Partial<CvData> & { cvName: string; personalInfo: UserInfoEntry }): Promise<CvData> => {
  const { data } = await apiClient.post<CvData>('/cvs', payload);
  return data;
};

const duplicateCV = async (cvId: string, cvName?: string): Promise<CvData> => {
  const { data } = await apiClient.post<CvData>(`/cvs/${cvId}/duplicate`, { cvName });
  return data;
};

const deleteCV = async (cvId: string): Promise<void> => {
  await apiClient.delete(`/cvs/${cvId}`);
};

const updateMeta = async (
  cvId: string,
  meta: {
    cvName?: string;
    targetJobTitle?: string;
    sectionVisibility?: Record<string, boolean>;
    sectionOrder?: string[];
  },
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(`/cvs/${cvId}/meta`, meta);
  return data;
};

const updatePersonalInfo = async (
  cvId: string,
  personalInfo: UserInfoEntry,
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/personalInfo`,
    personalInfo,
  );
  return data;
};

const addSectionItem = async <T>(
  cvId: string,
  section: string,
  item: T,
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/${section}`,
    item,
  );
  return data;
};

const updateSectionItem = async <T>(
  cvId: string,
  section: string,
  objectId: string,
  updateObject: T,
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/${section}/${objectId}`,
    updateObject,
  );
  return data;
};

const deleteSectionItem = async (
  cvId: string,
  section: string,
  itemId: string,
): Promise<CvData> => {
  const { data } = await apiClient.delete<CvData>(
    `/cvs/${cvId}/${section}/${itemId}`,
  );
  return data;
};

const switchExperienceVersion = async (
  cvId: string,
  expId: string,
  versionId: string,
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/workExperience/${expId}/switch-version`,
    { versionId },
  );
  return data;
};

const tailorCV = async (
  cvId: string,
  payload: {
    jobDescription: string;
    jobTitle?: string;
    applyChanges?: boolean;
    maxProjects?: number;
  },
): Promise<{ cv: CvData; report: TailorReport }> => {
  const { data } = await apiClient.post<{ cv: CvData; report: TailorReport }>(
    `/cvs/${cvId}/tailor`,
    payload,
  );
  return data;
};

const reorderSection = async (
  cvId: string,
  section: 'workExperience' | 'projects' | 'skills' | 'education',
  orderedIds: string[],
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/${section}/reorder`,
    { orderedIds },
  );
  return data;
};

const importCV = async (payload: {
  file?: File;
  rawText?: string;
  cvName?: string;
}): Promise<{
  cv: CvData;
  summary: {
    experienceCount: number;
    skillsCount: number;
    projectsCount: number;
    educationCount: number;
  };
}> => {
  if (payload.file) {
    const formData = new FormData();
    formData.append('file', payload.file);
    if (payload.cvName) formData.append('cvName', payload.cvName);
    const { data } = await apiClient.post('/cvs/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }

  const { data } = await apiClient.post('/cvs/import', {
    rawText: payload.rawText,
    cvName: payload.cvName,
  });
  return data;
};

const setSkillsBoldBatch = async (
  cvId: string,
  skillIds: string[],
  isBold: boolean,
): Promise<CvData> => {
  const { data } = await apiClient.put<CvData>(
    `/cvs/${cvId}/skills/bold-batch`,
    { skillIds, isBold },
  );
  return data;
};

export default {
  getAll,
  getByID,
  createCV,
  duplicateCV,
  deleteCV,
  updateMeta,
  updatePersonalInfo,
  addSectionItem,
  updateSectionItem,
  deleteSectionItem,
  switchExperienceVersion,
  tailorCV,
  reorderSection,
  setSkillsBoldBatch,
  importCV,
};
