import express, { Response, Request, NextFunction } from 'express';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import z from 'zod';
import cvService from '../services/cvService';
import {
  extractTextFromFile,
  parseCvTextToData,
} from '../services/cvImportService';
import {
  NewAboutMeEntrySchema,
  NewCertificateEntrySchema,
  NewCustomSectionEntrySchema,
  NewCvDataEntrySchema,
  NewEducationEntrySchema,
  NewLanguageEntrySchema,
  NewProjectEntrySchema,
  NewSkillEntrySchema,
  NewUserInfoEntrySchema,
  NewWorkExperienceEntrySchema,
  TailorRequestSchema,
} from '../utils';
import {
  CvData,
  NewCvDataEntry,
  TailorReport,
  TailorRequest,
  UserInfoEntry,
} from '../types';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

const router = express.Router();

const ALLOWED_UPLOAD_EXTENSIONS = /\.(pdf|docx|txt)$/i;
const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/octet-stream',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const extOk = ALLOWED_UPLOAD_EXTENSIONS.test(file.originalname);
    const mimeOk = ALLOWED_UPLOAD_MIMES.has(file.mimetype);
    if (extOk && mimeOk) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Unsupported file type. Please upload a .pdf, .docx, or .txt resume.',
        ),
      );
    }
  },
});

const importLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many CV import requests, please try again shortly.' },
});

const REORDERABLE_SECTIONS = new Set([
  'workExperience',
  'projects',
  'skills',
  'education',
]);

const SECTION_SCHEMAS: Record<string, z.ZodObject<z.ZodRawShape>> = {
  aboutMe: NewAboutMeEntrySchema,
  workExperience: NewWorkExperienceEntrySchema,
  education: NewEducationEntrySchema,
  skills: NewSkillEntrySchema,
  projects: NewProjectEntrySchema,
  languages: NewLanguageEntrySchema,
  certificates: NewCertificateEntrySchema,
  customSections: NewCustomSectionEntrySchema,
};

const UpdateMetaSchema = z.object({
  cvName: z.string().trim().min(1, 'CV name cannot be empty').optional(),
  targetJobTitle: z.string().optional(),
  sectionVisibility: z.record(z.string(), z.boolean()).optional(),
  sectionOrder: z.array(z.string()).optional(),
});

// All CV routes require authentication
router.use(requireAuth);

router.get(
  '/',
  async (req: AuthenticatedRequest, res: Response<CvData[]>) => {
    const cvs = await cvService.getCvsByUser(String(req.userId));
    res.json(cvs);
  },
);

router.get(
  '/:id',
  async (
    req: AuthenticatedRequest<{ id: string }>,
    res: Response<CvData | { error: string }>,
  ) => {
    const cv = await cvService.findByIdForUser(
      req.params.id,
      String(req.userId),
    );
    if (cv) {
      res.json(cv);
    } else {
      res.status(404).json({ error: 'CV not found' });
    }
  },
);

const newCVParser = (req: Request, _res: Response, next: NextFunction) => {
  try {
    NewCvDataEntrySchema.parse(req.body);
    next();
  } catch (error: unknown) {
    next(error);
  }
};

router.post(
  '/',
  newCVParser,
  async (
    req: AuthenticatedRequest<
      Record<string, string>,
      unknown,
      NewCvDataEntry
    >,
    res: Response<CvData>,
  ) => {
    const addedEntry = await cvService.addCV(req.body, String(req.userId));
    res.status(201).json(addedEntry);
  },
);

router.post(
  '/import',
  importLimiter,
  upload.single('file'),
  async (
    req: AuthenticatedRequest<
      Record<string, string>,
      unknown,
      { cvName?: string; rawText?: string }
    >,
    res: Response<
      | {
          cv: CvData;
          summary: {
            experienceCount: number;
            skillsCount: number;
            projectsCount: number;
            educationCount: number;
          };
        }
      | { error: string }
    >,
    next: NextFunction,
  ) => {
    try {
      let text = '';
      let defaultName = 'Imported CV';

      if (req.file) {
        text = await extractTextFromFile(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
        );
        defaultName = req.file.originalname.replace(/\.[^.]+$/, '');
      } else if (typeof req.body?.rawText === 'string' && req.body.rawText.trim()) {
        text = req.body.rawText;
      } else {
        res
          .status(400)
          .json({ error: 'Please upload a PDF, DOCX, or TXT file (or paste CV text).' });
        return;
      }

      if (text.trim().length < 20) {
        res
          .status(400)
          .json({ error: 'Could not extract enough readable text from the file.' });
        return;
      }

      const cvName = req.body?.cvName?.trim() || defaultName;
      const parsedEntry = parseCvTextToData(text, cvName);
      const savedCv = await cvService.addCV(parsedEntry, String(req.userId));

      res.status(201).json({
        cv: savedCv,
        summary: {
          experienceCount: savedCv.workExperience?.length ?? 0,
          skillsCount: savedCv.skills?.length ?? 0,
          projectsCount: savedCv.projects?.length ?? 0,
          educationCount: savedCv.education?.length ?? 0,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/duplicate',
  async (
    req: AuthenticatedRequest<{ id: string }, unknown, { cvName?: string }>,
    res: Response<CvData | { error: string }>,
  ) => {
    const cloned = await cvService.duplicateCV(
      req.params.id,
      String(req.userId),
      req.body?.cvName,
    );
    if (!cloned) {
      res.status(404).json({ error: 'CV not found' });
      return;
    }
    res.status(201).json(cloned);
  },
);

router.post(
  '/:id/tailor',
  async (
    req: AuthenticatedRequest<{ id: string }, unknown, TailorRequest>,
    res: Response<{ cv: CvData; report: TailorReport } | { error: string }>,
    next: NextFunction,
  ) => {
    try {
      const parsed = TailorRequestSchema.parse(req.body);
      const result = await cvService.tailorCV(
        req.params.id,
        String(req.userId),
        parsed,
      );
      if (!result) {
        res.status(404).json({ error: 'CV not found' });
        return;
      }
      res.json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:id/meta',
  async (
    req: AuthenticatedRequest<
      { id: string },
      unknown,
      { cvName?: string; targetJobTitle?: string }
    >,
    res: Response<CvData | { error: string }>,
    next: NextFunction,
  ) => {
    try {
      const parsed = UpdateMetaSchema.parse(req.body);
      const updated = await cvService.updateCvMeta(
        req.params.id,
        String(req.userId),
        {
          ...(parsed.cvName !== undefined ? { cvName: parsed.cvName } : {}),
          ...(parsed.targetJobTitle !== undefined
            ? { targetJobTitle: parsed.targetJobTitle }
            : {}),
          ...(parsed.sectionVisibility !== undefined
            ? { sectionVisibility: parsed.sectionVisibility }
            : {}),
          ...(parsed.sectionOrder !== undefined
            ? { sectionOrder: parsed.sectionOrder }
            : {}),
        },
      );
      if (!updated) {
        res.status(404).json({ error: 'CV not found' });
        return;
      }
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:cvId/personalInfo',
  async (
    req: AuthenticatedRequest<{ cvId: string }, unknown, UserInfoEntry>,
    res: Response<CvData | { error: string }>,
    next: NextFunction,
  ) => {
    try {
      const parsed = NewUserInfoEntrySchema.parse(req.body);
      const updated = await cvService.updatePersonalInfo(
        req.params.cvId,
        String(req.userId),
        parsed,
      );
      if (!updated) {
        res.status(404).json({ error: 'CV not found' });
        return;
      }
      res.json(updated);
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:cvId/workExperience/:expId/switch-version',
  async (
    req: AuthenticatedRequest<
      { cvId: string; expId: string },
      unknown,
      { versionId: string }
    >,
    res: Response<CvData | { error: string }>,
  ) => {
    if (!req.body?.versionId) {
      res.status(400).json({ error: 'versionId is required' });
      return;
    }
    const updated = await cvService.switchExperienceVersion(
      req.params.cvId,
      String(req.userId),
      req.params.expId,
      req.body.versionId,
    );
    if (!updated) {
      res.status(404).json({ error: 'Experience or version not found' });
      return;
    }
    res.json(updated);
  },
);

router.put(
  '/:cvId/skills/bold-batch',
  async (
    req: AuthenticatedRequest<
      { cvId: string },
      unknown,
      { skillIds: string[]; isBold: boolean }
    >,
    res: Response<CvData | { error: string }>,
  ) => {
    if (!Array.isArray(req.body?.skillIds) || typeof req.body?.isBold !== 'boolean') {
      res.status(400).json({ error: 'skillIds array and isBold boolean are required' });
      return;
    }
    const updated = await cvService.setSkillsBoldBatch(
      req.params.cvId,
      String(req.userId),
      req.body.skillIds,
      req.body.isBold,
    );
    if (!updated) {
      res.status(404).json({ error: 'CV not found' });
      return;
    }
    res.json(updated);
  },
);

router.put(
  '/:cvId/:section/reorder',
  async (
    req: AuthenticatedRequest<
      { cvId: string; section: string },
      unknown,
      { orderedIds: string[] }
    >,
    res: Response<CvData | { error: string }>,
  ) => {
    const { cvId, section } = req.params;
    if (!REORDERABLE_SECTIONS.has(section)) {
      res.status(400).json({ error: `Section cannot be reordered: ${section}` });
      return;
    }
    if (!Array.isArray(req.body?.orderedIds)) {
      res.status(400).json({ error: 'orderedIds array is required' });
      return;
    }

    const updated = await cvService.reorderSection(
      cvId,
      String(req.userId),
      section as 'workExperience' | 'projects' | 'skills' | 'education',
      req.body.orderedIds,
    );
    if (!updated) {
      res.status(404).json({ error: 'CV not found' });
      return;
    }
    res.json(updated);
  },
);

router.put(
  '/:cvId/:section/:itemId',
  async (
    req: AuthenticatedRequest<
      { cvId: string; section: keyof CvData; itemId: string },
      unknown,
      Record<string, unknown>
    >,
    res: Response<CvData | { error: string }>,
    next: NextFunction,
  ) => {
    const { cvId, section, itemId } = req.params;
    const schema = SECTION_SCHEMAS[String(section)];
    if (!schema) {
      res.status(400).json({ error: `Invalid section: ${String(section)}` });
      return;
    }

    try {
      const parsed = schema.partial().parse(req.body);
      const updatedEntry = await cvService.updateSectionItem(
        cvId,
        String(req.userId),
        section,
        itemId,
        parsed,
      );
      if (!updatedEntry) {
        res.status(404).json({ error: 'CV or section item not found' });
        return;
      }
      res.json(updatedEntry);
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/:cvId/:section',
  async (
    req: AuthenticatedRequest<
      { cvId: string; section: keyof CvData },
      unknown,
      Record<string, unknown>
    >,
    res: Response<CvData | { error: string }>,
    next: NextFunction,
  ) => {
    const { cvId, section } = req.params;
    const schema = SECTION_SCHEMAS[String(section)];
    if (!schema) {
      res.status(400).json({ error: `Invalid section: ${String(section)}` });
      return;
    }

    try {
      const parsed = schema.parse(req.body);
      const addedSection = await cvService.addSectionItem(
        cvId,
        String(req.userId),
        section,
        parsed,
      );
      if (!addedSection) {
        res.status(404).json({ error: 'CV not found' });
        return;
      }
      res.json(addedSection);
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/:cvId/:section/:itemId',
  async (
    req: AuthenticatedRequest<{
      cvId: string;
      section: keyof CvData;
      itemId: string;
    }>,
    res: Response<CvData | { error: string }>,
  ) => {
    const { cvId, section, itemId } = req.params;
    if (!SECTION_SCHEMAS[String(section)]) {
      res.status(400).json({ error: `Invalid section: ${String(section)}` });
      return;
    }

    const updatedCv = await cvService.deleteSectionItem(
      cvId,
      String(req.userId),
      section,
      itemId,
    );

    if (updatedCv) {
      res.json(updatedCv);
    } else {
      res.status(404).json({ error: 'Item not found' });
    }
  },
);

router.delete(
  '/:id',
  async (
    req: AuthenticatedRequest<{ id: string }>,
    res: Response<CvData | { error: string }>,
  ) => {
    const deletedCv = await cvService.deleteCV(
      req.params.id,
      String(req.userId),
    );
    if (deletedCv) {
      res.status(204).end();
    } else {
      res.status(404).json({ error: 'CV not found' });
    }
  },
);

router.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({
        error: error.issues[0]?.message ?? 'Validation error',
        issues: error.issues,
      });
      return;
    }
    next(error);
  },
);

export default router;
