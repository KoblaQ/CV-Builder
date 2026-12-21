import express, { Response, Request, NextFunction } from 'express';
import { z } from 'zod';
import skillsCategoryService from '../services/skillsCategoryService';
import { NewSkillsCategoryEntry } from '../types';
import { NewSkillsCategoryEntrySchema } from '../utils';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const categories = await skillsCategoryService.getAllByUser(
        String(req.userId),
      );
      res.json(categories);
    } catch (error) {
      next(error);
    }
  },
);

const newCategoryParser = (req: Request, _res: Response, next: NextFunction) => {
  try {
    NewSkillsCategoryEntrySchema.parse(req.body);
    next();
  } catch (error: unknown) {
    next(error);
  }
};

router.post(
  '/',
  newCategoryParser,
  async (
    req: AuthenticatedRequest<
      Record<string, string>,
      unknown,
      NewSkillsCategoryEntry
    >,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const addedEntry = await skillsCategoryService.addCategory(
        String(req.userId),
        req.body,
      );
      res.status(201).json(addedEntry);
    } catch (error) {
      next(error);
    }
  },
);

router.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    next(error);
  },
);

export default router;
