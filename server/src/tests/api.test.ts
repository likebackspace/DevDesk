import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { Achievement } from '../models/Notification.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-32chars-minimum';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri('devdesk-test'));
  await Achievement.create({
    key: 'first_project',
    title: 'First Project',
    description: 'Create your first project',
    xp: 50,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('DevDesk API', () => {
  let accessToken = '';
  let noteId = '';
  let projectId = '';

  it('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.api).toBe('up');
  });

  it('requires email verification before login', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@devdesk.app',
      username: 'testuser',
      password: 'Test@12345',
    });

    expect(registration.status).toBe(201);
    expect(registration.body.data.user.emailVerified).toBe(false);
    expect(registration.body.data.accessToken).toBeUndefined();
    expect(registration.headers['set-cookie']).toBeUndefined();

    const blockedLogin = await request(app).post('/api/auth/login').send({
      email: 'test@devdesk.app',
      password: 'Test@12345',
    });

    expect(blockedLogin.status).toBe(403);

    const verification = await request(app)
        .post('/api/auth/verify-email')
        .send({ token: registration.body.data.emailVerificationToken });

    expect(verification.status).toBe(200);

    const successfulLogin = await request(app).post('/api/auth/login').send({
      email: 'test@devdesk.app',
      password: 'Test@12345',
    });

    expect(successfulLogin.status).toBe(200);
    expect(successfulLogin.body.data.accessToken).toBeTruthy();

    accessToken = successfulLogin.body.data.accessToken;
  });

  it('rejects weak passwords', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak',
      email: 'weak@devdesk.app',
      username: 'weakuser',
      password: 'password',
    });
    expect(res.status).toBe(422);
  });

  it('creates a note', async () => {
    const res = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Auth Notes', content: '# Hello', category: 'Node.js', tags: ['auth'] });
    expect(res.status).toBe(201);
    noteId = res.body.data.note._id;
  });
  it('rejects an invalid MongoDB ID in note routes', async () => {
    const res = await request(app)
        .get('/api/notes/invalid-id')
        .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
  it('creates a project', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Demo Project', description: 'Testing', techStack: ['React'] });
    expect(res.status).toBe(201);
    projectId = res.body.data.project._id;
  });

  it('creates a task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'Write tests', projectId, priority: 'high' });
    expect(res.status).toBe(201);
  });

  it('logs a DSA problem', async () => {
    const res = await request(app)
      .post('/api/dsa')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Two Sum',
        difficulty: 'easy',
        topic: 'Arrays',
        status: 'solved',
      });
    expect(res.status).toBe(201);
  });

  it('returns analytics without fabricated certainty', async () => {
    const res = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.weeklyReport.dataSource).toContain('real DevDesk activity');
  });

  it('prevents access to another users note', async () => {
    const registration = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: 'other@devdesk.app',
      username: 'otheruser',
      password: 'Other@12345',
    });

    expect(registration.status).toBe(201);

    const verification = await request(app)
        .post('/api/auth/verify-email')
        .send({
          token: registration.body.data.emailVerificationToken,
        });

    expect(verification.status).toBe(200);

    const login = await request(app).post('/api/auth/login').send({
      email: 'other@devdesk.app',
      password: 'Other@12345',
    });

    expect(login.status).toBe(200);

    const res = await request(app)
        .get(`/api/notes/${noteId}`)
        .set('Authorization', `Bearer ${login.body.data.accessToken}`);

    expect(res.status).toBe(404);
  });

  it('logs out', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
  });
});
