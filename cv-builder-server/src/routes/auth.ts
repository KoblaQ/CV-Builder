import express, { NextFunction, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import User from '../models/user';
import CV from '../models/cv';
import {
  GOOGLE_CLIENT_ID,
  JWT_SECRET,
  USER_SALT_ROUNDS,
} from '../utils/config';
import { LoginSchema, RegisterSchema } from '../utils';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { LoginEntry, RegisterEntry } from '../types';

const router = express.Router();
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID || undefined);

const signToken = (userId: string, email: string): string => {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: '7d' });
};

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     summary: Register a new user account
 *     tags:
 *       - Auth
 *     responses:
 *       201:
 *         description: User registered
 */
router.post(
  '/register',
  async (
    req: Request<unknown, unknown, RegisterEntry>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const parsed = RegisterSchema.parse(req.body);
      const normalizedEmail = parsed.email.trim().toLowerCase();

      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        res
          .status(409)
          .json({ error: 'An account with this email already exists' });
        return;
      }

      const passwordHash = await bcrypt.hash(parsed.password, USER_SALT_ROUNDS);
      const newUser = new User({
        firstName: parsed.firstName.trim(),
        lastName: parsed.lastName.trim(),
        email: normalizedEmail,
        passwordHash,
      });

      const savedUser = await newUser.save();
      const userId = savedUser._id.toString();

      // Create a starter Master CV for the new user
      const starterCv = new CV({
        user: userId,
        cvName: 'Master CV',
        personalInfo: {
          name: `${savedUser.firstName} ${savedUser.lastName}`,
          jobTitle: '',
          location: '',
          tel: '',
          email: savedUser.email,
          linkedIn: '',
          gitHub: '',
        },
        aboutMe: [],
        workExperience: [],
        education: [],
        skills: [],
        projects: [],
        languages: [],
        certificates: [],
      });
      await starterCv.save();

      const token = signToken(userId, savedUser.email);
      res.status(201).json({
        token,
        user: {
          id: userId,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          email: savedUser.email,
          phone: savedUser.phone ?? '',
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Log in with email and password
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Authenticated
 */
router.post(
  '/login',
  async (
    req: Request<unknown, unknown, LoginEntry>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const parsed = LoginSchema.parse(req.body);
      const normalizedEmail = parsed.email.trim().toLowerCase();

      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      if (!user.passwordHash) {
        res.status(401).json({
          error: 'This account uses Google Sign-In. Please continue with Google.',
        });
        return;
      }

      const passwordValid = await bcrypt.compare(
        parsed.password,
        user.passwordHash,
      );
      if (!passwordValid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const userId = user._id.toString();
      const token = signToken(userId, user.email);

      res.json({
        token,
        user: {
          id: userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone ?? '',
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @openapi
 * /api/auth/google:
 *   post:
 *     summary: Sign in or register using a Google (Gmail) ID token
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Authenticated with Google
 */
router.post(
  '/google',
  async (
    req: Request<unknown, unknown, { credential?: string }>,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      if (!GOOGLE_CLIENT_ID) {
        res.status(503).json({
          error:
            'Google Sign-In is not configured on the server (missing GOOGLE_CLIENT_ID).',
        });
        return;
      }

      const credential = req.body?.credential;
      if (!credential) {
        res.status(400).json({ error: 'Google credential token is required' });
        return;
      }

      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email || !payload.email_verified) {
        res.status(401).json({ error: 'Invalid or unverified Google account' });
        return;
      }

      const normalizedEmail = payload.email.trim().toLowerCase();
      let user = await User.findOne({ email: normalizedEmail });

      if (!user) {
        const firstName = payload.given_name?.trim() || payload.name?.split(' ')[0] || 'User';
        const lastName =
          payload.family_name?.trim() ||
          payload.name?.split(' ').slice(1).join(' ') ||
          'Account';

        user = new User({
          firstName,
          lastName,
          email: normalizedEmail,
          googleId: payload.sub,
          authProvider: 'google',
        });
        await user.save();

        const starterCv = new CV({
          user: user._id.toString(),
          cvName: 'Master CV',
          personalInfo: {
            name: `${user.firstName} ${user.lastName}`,
            jobTitle: '',
            location: '',
            tel: '',
            email: user.email,
            linkedIn: '',
            gitHub: '',
          },
          aboutMe: [],
          workExperience: [],
          education: [],
          skills: [],
          projects: [],
          languages: [],
          certificates: [],
        });
        await starterCv.save();
      } else if (!user.googleId) {
        user.googleId = payload.sub;
        await user.save();
      }

      const userId = user._id.toString();
      const token = signToken(userId, user.email);

      res.json({
        token,
        user: {
          id: userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone ?? '',
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated user
 *     tags:
 *       - Auth
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get(
  '/me',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await User.findById(req.userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json({
        user: {
          id: user._id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone ?? '',
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.use(
  (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid input', issues: error.issues });
      return;
    }
    next(error);
  },
);

export default router;
