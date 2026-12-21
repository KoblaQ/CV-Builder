import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import { CLIENT_ORIGIN, MONGODB_URI, PORT, connectDB } from './utils/config';
import authRouter from './routes/auth';
import cvRouter from './routes/cv';
import userRouter from './routes/user';
import skillsCategoryRouter from './routes/skillsCategory';

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: CLIENT_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many authentication attempts, please try again in 15 minutes.',
    },
  });

  app.get('/api/ping', (_req, res) => {
    res.json({ status: 'ok', message: 'pong cv builder' });
  });

  // Expose interactive Swagger docs only outside production
  if (process.env.NODE_ENV !== 'production') {
    const swaggerOptions = {
      failOnErrors: false,
      definition: {
        openapi: '3.0.0',
        info: {
          title: 'CV-Builder',
          version: '1.0.0',
          description: 'API documentation for CV-Builder application',
        },
      },
      apis: ['./src/routes/*.ts'],
    };
    app.use(
      '/api-docs',
      swaggerUi.serve,
      swaggerUi.setup(swaggerJsdoc(swaggerOptions)),
    );
  }

  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/google', authLimiter);
  app.use('/api/auth', authRouter);
  app.use('/api/cvs', cvRouter);
  app.use('/api/users', userRouter);
  app.use('/api/skillsCategories', skillsCategoryRouter);

  // Global error handler
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof Error && err.message.startsWith('Unsupported file type')) {
        res.status(400).json({ error: err.message });
        return;
      }
      console.error('Unhandled error:', err);
      res.status(500).json({ error: 'Internal server error' });
    },
  );

  return app;
};

if (require.main === module) {
  connectDB(MONGODB_URI).then(() => {
    const app = createApp();
    const server = app.listen(Number(PORT), () => {
      console.log(`Server running on port ${PORT}`);
    });

    const shutdown = (signal: string) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        try {
          await mongoose.connection.close();
          console.log('MongoDB connection closed.');
        } finally {
          process.exit(0);
        }
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  });
}
