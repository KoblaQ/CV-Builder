import express, { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import User from '../models/user';
import CV from '../models/cv';
import SkillsCategoryModel from '../models/skillsCategory';
import userService from '../services/userService';
import { ChangePasswordSchema, UpdateUserEntrySchema } from '../utils';
import { IUser, UpdateUserEntry } from '../types';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { USER_SALT_ROUNDS } from '../utils/config';

const router = express.Router();

router.use(requireAuth);

router.get(
  '/me',
  async (
    req: AuthenticatedRequest,
    res: Response<IUser | { error: string }>,
  ) => {
    const user = await userService.findById(String(req.userId));
    if (user) {
      res.send(user);
    } else {
      res.status(404).send({ error: 'User not found' });
    }
  },
);

const updateUserParser = (req: Request, _res: Response, next: NextFunction) => {
  try {
    UpdateUserEntrySchema.parse(req.body);
    next();
  } catch (error: unknown) {
    next(error);
  }
};

router.put(
  '/me',
  updateUserParser,
  async (
    req: AuthenticatedRequest<Record<string, string>, unknown, UpdateUserEntry>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const updates: UpdateUserEntry = { ...req.body };
      if (updates.email) {
        const normalized = updates.email.trim().toLowerCase();
        const existing = await User.findOne({
          email: normalized,
          _id: { $ne: req.userId },
        });
        if (existing) {
          res.status(409).json({ error: 'This email is already in use' });
          return;
        }
        updates.email = normalized;
      }

      const updatedEntry = await userService.updateUser(
        String(req.userId),
        updates,
      );
      if (!updatedEntry) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({
        user: {
          id: updatedEntry._id?.toString() ?? String(req.userId),
          firstName: updatedEntry.firstName,
          lastName: updatedEntry.lastName,
          email: updatedEntry.email,
          phone: updatedEntry.phone ?? '',
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/me/password',
  async (
    req: AuthenticatedRequest<
      Record<string, string>,
      unknown,
      { currentPassword: string; newPassword: string }
    >,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const parsed = ChangePasswordSchema.parse(req.body);
      const user = await User.findById(req.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      if (user.passwordHash) {
        const valid = await bcrypt.compare(
          parsed.currentPassword,
          user.passwordHash,
        );
        if (!valid) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }
      }

      user.passwordHash = await bcrypt.hash(
        parsed.newPassword,
        USER_SALT_ROUNDS,
      );
      await user.save();
      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  '/me',
  async (
    req: AuthenticatedRequest,
    res: Response<IUser | { error: string }>,
    next: NextFunction,
  ) => {
    try {
      const userId = String(req.userId);
      await CV.deleteMany({ user: userId });
      await SkillsCategoryModel.deleteMany({ user: userId });
      const deletedUser = await userService.deleteUser(userId);
      if (deletedUser) {
        res.status(204).end();
      } else {
        res.status(404).json({ error: 'User not found' });
      }
    } catch (error) {
      next(error);
    }
  },
);

router.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (error instanceof z.ZodError) {
      res
        .status(400)
        .json({ error: error.issues[0]?.message ?? 'Invalid input', issues: error.issues });
      return;
    }
    next(error);
  },
);

export default router;
