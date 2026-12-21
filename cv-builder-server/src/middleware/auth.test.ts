import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { AuthenticatedRequest, requireAuth } from './auth';
import { JWT_SECRET } from '../utils/config';
import {
  NewProjectEntrySchema,
  NewUserInfoEntrySchema,
  TailorRequestSchema,
} from '../utils';

function createMockRes() {
  let statusCode = 200;
  let body: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      return res;
    },
  } as unknown as Response;
  return { res, getStatus: () => statusCode, getBody: () => body };
}

test('requireAuth rejects requests with no Authorization header', () => {
  const req = { headers: {} } as AuthenticatedRequest;
  const { res, getStatus } = createMockRes();
  let nextCalled = false;

  requireAuth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(getStatus(), 401);
});

test('requireAuth rejects invalid JWT tokens', () => {
  const req = {
    headers: { authorization: 'Bearer invalid.jwt.token' },
  } as AuthenticatedRequest;
  const { res, getStatus } = createMockRes();
  let nextCalled = false;

  requireAuth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(getStatus(), 401);
});

test('requireAuth accepts valid JWT and attaches userId and userEmail', () => {
  const token = jwt.sign(
    { userId: 'user-123', email: 'test@example.com' },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
  const req = {
    headers: { authorization: `Bearer ${token}` },
  } as AuthenticatedRequest;
  const { res } = createMockRes();
  let nextCalled = false;

  requireAuth(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.userId, 'user-123');
  assert.equal(req.userEmail, 'test@example.com');
});

test('Zod URL validation blocks javascript: and data: protocols', () => {
  assert.throws(() =>
    NewUserInfoEntrySchema.parse({
      name: 'Test User',
      jobTitle: 'Dev',
      tel: '123',
      email: 'a@b.com',
      linkedIn: 'javascript:alert(1)',
    }),
  );

  assert.throws(() =>
    NewProjectEntrySchema.parse({
      name: 'Evil Project',
      description: 'Desc',
      techStack: ['JS'],
      url: 'data:text/html,<script>alert(1)</script>',
      isVisible: true,
    }),
  );

  const valid = NewProjectEntrySchema.parse({
    name: 'Good Project',
    description: 'Desc',
    techStack: ['Python'],
    url: 'https://github.com/example/repo',
    isVisible: true,
  });
  assert.equal(valid.url, 'https://github.com/example/repo');
});

test('TailorRequestSchema rejects overly short job descriptions', () => {
  assert.throws(() =>
    TailorRequestSchema.parse({ jobDescription: 'too short' }),
  );
});
