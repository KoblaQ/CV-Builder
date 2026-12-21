import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

function getEnvVariable(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;

  if (!value) {
    throw new Error(`Environment variable: ${name} is missing`);
  }
  return value;
}

export const PORT = getEnvVariable('PORT', '3000');
export const MONGODB_URI = getEnvVariable('MONGODB_URI');
export const JWT_SECRET = getEnvVariable(
  'JWT_SECRET',
  process.env.NODE_ENV === 'production'
    ? undefined
    : 'dev-fallback-jwt-secret-do-not-use-in-prod',
);
export const USER_SALT_ROUNDS = Number(getEnvVariable('USER_SALT_ROUNDS', '10'));
export const CLIENT_ORIGIN = getEnvVariable(
  'CLIENT_ORIGIN',
  'http://localhost:5173',
);
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? '';

export const connectDB = async (uri: string) => {
  try {
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');
  } catch (error: unknown) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};
