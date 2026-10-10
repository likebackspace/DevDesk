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

  it('registers and logs in a user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@devdesk.app',
      username: 'testuser',
      password: 'Test@12345',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
    accessToken = res.body.data.accessToken;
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
    const other = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: 'other@devdesk.app',
      username: 'otheruser',
      password: 'Other@12345',
    });
    const res = await request(app)
      .get(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${other.body.data.accessToken}`);
    expect(res.status).toBe(404);
  });

  it('logs out', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
  });
});
