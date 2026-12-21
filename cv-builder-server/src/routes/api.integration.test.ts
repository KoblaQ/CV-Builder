import assert from 'node:assert/strict';
import test from 'node:test';
import http from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../index';

const TEST_MONGODB_URI = process.env.TEST_MONGODB_URI;

test(
  'Full API integration: auth, multi-tenant isolation, CV CRUD, tailor, reorder, and account deletion',
  { skip: !TEST_MONGODB_URI },
  async () => {
    await mongoose.connect(TEST_MONGODB_URI!);
    await mongoose.connection.db?.dropDatabase();

    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const baseUrl = `http://127.0.0.1:${port}/api`;

    try {
      // 1. Health ping
      const pingRes = await fetch(`${baseUrl}/ping`);
      assert.equal(pingRes.status, 200);

      // 2. Register User A
      const regA = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Alice',
          lastName: 'Dev',
          email: 'alice@example.com',
          password: 'Password123!',
        }),
      });
      assert.equal(regA.status, 201);
      const dataA = (await regA.json()) as {
        token: string;
        user: { id: string; email: string };
      };
      assert.ok(dataA.token);

      // Duplicate registration returns 409
      const dupRes = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Alice',
          lastName: 'Dev',
          email: 'alice@example.com',
          password: 'Password123!',
        }),
      });
      assert.equal(dupRes.status, 409);

      // 3. Register User B
      const regB = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: 'Bob',
          lastName: 'PM',
          email: 'bob@example.com',
          password: 'Password123!',
        }),
      });
      assert.equal(regB.status, 201);
      const dataB = (await regB.json()) as { token: string };

      // 4. User A gets starter Master CV
      const cvsRes = await fetch(`${baseUrl}/cvs`, {
        headers: { Authorization: `Bearer ${dataA.token}` },
      });
      assert.equal(cvsRes.status, 200);
      const cvsA = (await cvsRes.json()) as { id: string; cvName: string }[];
      assert.equal(cvsA.length, 1);
      const cvIdA = cvsA[0].id;

      // 5. Multi-tenant isolation: User B cannot read User A's CV
      const forbiddenRead = await fetch(`${baseUrl}/cvs/${cvIdA}`, {
        headers: { Authorization: `Bearer ${dataB.token}` },
      });
      assert.equal(forbiddenRead.status, 404);

      // 6. Add skill + tailor CV
      const addSkillRes = await fetch(`${baseUrl}/cvs/${cvIdA}/skills`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataA.token}`,
        },
        body: JSON.stringify({
          name: 'Node.js',
          categoryId: 'Frameworks',
          keywords: ['node.js', 'nodejs'],
          isVisible: true,
        }),
      });
      assert.equal(addSkillRes.status, 200);

      const tailorRes = await fetch(`${baseUrl}/cvs/${cvIdA}/tailor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataA.token}`,
        },
        body: JSON.stringify({
          jobTitle: 'Backend Engineer',
          jobDescription:
            'We are seeking an experienced NODEJS backend engineer to build scalable REST APIs.',
          applyChanges: true,
        }),
      });
      assert.equal(tailorRes.status, 200);
      const tailored = (await tailorRes.json()) as {
        cv: { skills: { displayName?: string; isBold?: boolean }[] };
      };
      assert.equal(tailored.cv.skills[0].displayName, 'NODEJS');
      assert.equal(tailored.cv.skills[0].isBold, true);

      // 7. Reorder sections via /meta
      const metaRes = await fetch(`${baseUrl}/cvs/${cvIdA}/meta`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataA.token}`,
        },
        body: JSON.stringify({
          sectionOrder: ['aboutMe', 'skills', 'workExperience', 'education'],
        }),
      });
      assert.equal(metaRes.status, 200);

      // 8. Persist custom skill category in MongoDB
      const catRes = await fetch(`${baseUrl}/skillsCategories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${dataA.token}`,
        },
        body: JSON.stringify({ name: 'AI & ML' }),
      });
      assert.equal(catRes.status, 201);

      // 9. Delete User A account -> cascades CV deletion
      const delAcc = await fetch(`${baseUrl}/users/me`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${dataA.token}` },
      });
      assert.equal(delAcc.status, 204);

      const meAfterDel = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${dataA.token}` },
      });
      assert.equal(meAfterDel.status, 404);
    } finally {
      server.close();
      await mongoose.connection.close();
    }
  },
);
