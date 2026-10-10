import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { Note } from '../models/Note.js';
import { Snippet } from '../models/Snippet.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { DSAProblem, Revision } from '../models/DSA.js';
import { Bookmark } from '../models/Bookmark.js';
import { CalendarEvent } from '../models/CalendarEvent.js';
import { Achievement, Notification } from '../models/Notification.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { Activity, CodingSession } from '../models/Activity.js';
import { hashPassword } from '../utils/auth.js';
import { buildRoadmapForGoal } from '../services/common.js';
import { logger } from '../utils/logger.js';

const ACHIEVEMENTS = [
  { key: 'streak_7', title: '7 Day Coding Streak', description: 'Code for 7 consecutive days', xp: 100, icon: 'flame' },
  { key: 'streak_30', title: '30 Day Coding Streak', description: 'Code for 30 consecutive days', xp: 300, icon: 'flame' },
  { key: 'dsa_100', title: '100 DSA Problems', description: 'Solve 100 DSA problems', xp: 200, icon: 'brain' },
  { key: 'dsa_500', title: '500 DSA Problems', description: 'Solve 500 DSA problems', xp: 500, icon: 'brain' },
  { key: 'first_project', title: 'First Project', description: 'Create your first project', xp: 50, icon: 'rocket' },
  { key: 'ten_projects', title: '10 Projects', description: 'Create 10 projects', xp: 200, icon: 'rocket' },
  { key: 'github_100', title: '100 GitHub Commits', description: 'Reach 100 commits', xp: 150, icon: 'git-branch' },
  { key: 'github_500', title: '500 GitHub Commits', description: 'Reach 500 commits', xp: 400, icon: 'git-branch' },
  { key: 'notes_100', title: '100 Notes', description: 'Create 100 knowledge base notes', xp: 150, icon: 'book' },
  { key: 'first_oss', title: 'First Open Source Contribution', description: 'Make your first OSS contribution', xp: 200, icon: 'heart' },
  { key: 'github_connected', title: 'GitHub Connected', description: 'Connect your GitHub account', xp: 25, icon: 'link' },
];

async function seed() {
  await connectDatabase();

  await Promise.all([
    User.deleteMany({}),
    Note.deleteMany({}),
    Snippet.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    DSAProblem.deleteMany({}),
    Revision.deleteMany({}),
    Bookmark.deleteMany({}),
    CalendarEvent.deleteMany({}),
    Notification.deleteMany({}),
    LearningRoadmap.deleteMany({}),
    Activity.deleteMany({}),
    CodingSession.deleteMany({}),
    Achievement.deleteMany({}),
  ]);

  await Achievement.insertMany(ACHIEVEMENTS);

  const passwordHash = await hashPassword('Demo@12345');
  const demo = await User.create({
    name: 'Anurag Sharma',
    email: 'demo@devdesk.app',
    username: 'anurag',
    passwordHash,
    role: 'user',
    emailVerified: true,
    onboardingCompleted: true,
    college: 'Demo Institute of Technology',
    degree: 'B.Tech',
    branch: 'Computer Science',
    semester: '6',
    languages: ['JavaScript', 'TypeScript', 'Python'],
    skillLevel: 'intermediate',
    interests: ['Web Development', 'DSA', 'Open Source'],
    careerGoal: 'Full Stack Developer',
    preferredTechnologies: ['React', 'Node.js', 'MongoDB'],
    bio: 'Building DevDesk and leveling up every day.',
    codingStreak: 18,
    longestStreak: 18,
    xp: 420,
    level: 5,
    lastCodingDate: new Date(),
    dashboardWidgets: [
      'today_tasks',
      'coding_streak',
      'dsa_progress',
      'active_projects',
      'upcoming_deadlines',
      'github_activity',
      'learning_progress',
      'recent_notes',
      'recent_snippets',
      'bookmarks',
      'productivity',
      'ai_recommendations',
    ].map((id, order) => ({ id, enabled: true, order })),
  });

  await User.create({
    name: 'Admin User',
    email: 'admin@devdesk.app',
    username: 'admin',
    passwordHash: await hashPassword('Admin@12345'),
    role: 'admin',
    emailVerified: true,
    onboardingCompleted: true,
    careerGoal: 'Full Stack Developer',
  });

  const reactNote = await Note.create({
    userId: demo._id,
    title: 'React Hooks Deep Dive',
    content: '# React Hooks\n\n## useEffect\nUse for side effects and data fetching.\n\n```ts\nuseEffect(() => {\n  // fetch\n}, [deps]);\n```',
    category: 'React',
    tags: ['react', 'hooks'],
    type: 'tutorial',
    favorite: true,
  });

  const authNote = await Note.create({
    userId: demo._id,
    title: 'JWT Authentication',
    content: '# JWT\nAccess tokens + refresh tokens. Never store secrets in source.',
    category: 'Node.js',
    tags: ['auth', 'jwt'],
    relatedNoteIds: [reactNote._id],
  });

  await Note.create({
    userId: demo._id,
    title: 'Axios API Requests',
    content: 'Patterns for interceptors and error handling.',
    category: 'JavaScript',
    tags: ['axios', 'http'],
    relatedNoteIds: [authNote._id],
  });

  await Snippet.create({
    userId: demo._id,
    title: 'Debounce utility',
    description: 'Generic debounce helper',
    language: 'typescript',
    code: 'export function debounce<T extends (...args: never[]) => void>(fn: T, wait = 300) {\n  let t: ReturnType<typeof setTimeout>;\n  return (...args: Parameters<T>) => {\n    clearTimeout(t);\n    t = setTimeout(() => fn(...args), wait);\n  };\n}',
    tags: ['utils', 'performance'],
    visibility: 'public',
    slug: 'debounce-util',
    favorite: true,
  });

  const project = await Project.create({
    userId: demo._id,
    name: 'Smart Classroom',
    description: 'Campus learning platform with attendance and notes.',
    techStack: ['React', 'Node.js', 'MongoDB'],
    status: 'in_progress',
    progress: 62,
    githubRepo: 'https://github.com/devdesk-demo/smart-classroom',
    liveUrl: 'https://example.com',
    deadline: new Date(Date.now() + 14 * 86400000),
    members: [{ userId: demo._id, role: 'owner' }],
    visibility: 'public',
    featured: true,
  });

  await Project.create({
    userId: demo._id,
    name: 'DevDesk',
    description: 'Developer operating system',
    techStack: ['React', 'Express', 'MongoDB'],
    status: 'in_progress',
    progress: 40,
    members: [{ userId: demo._id, role: 'owner' }],
  });

  await Task.insertMany([
    {
      userId: demo._id,
      title: 'Complete React module',
      priority: 'high',
      status: 'done',
      projectId: project._id,
      dueDate: new Date(),
      completedAt: new Date(),
      tags: ['learning'],
    },
    {
      userId: demo._id,
      title: 'Solve 3 DSA problems',
      priority: 'medium',
      status: 'todo',
      dueDate: new Date(),
      tags: ['dsa'],
    },
    {
      userId: demo._id,
      title: 'Finish backend API',
      priority: 'critical',
      status: 'in_progress',
      projectId: project._id,
      dueDate: new Date(Date.now() + 2 * 86400000),
      tags: ['backend'],
    },
  ]);

  const problems = await DSAProblem.insertMany([
    {
      userId: demo._id,
      title: 'Two Sum',
      difficulty: 'easy',
      topic: 'Arrays',
      platform: 'leetcode',
      status: 'solved',
      timeTakenMinutes: 20,
      solution: 'Hash map',
    },
    {
      userId: demo._id,
      title: 'Binary Search',
      difficulty: 'easy',
      topic: 'Binary Search',
      platform: 'leetcode',
      status: 'solved',
      timeTakenMinutes: 15,
    },
    {
      userId: demo._id,
      title: 'LRU Cache',
      difficulty: 'medium',
      topic: 'Hashing',
      platform: 'leetcode',
      status: 'solved',
      timeTakenMinutes: 45,
    },
    {
      userId: demo._id,
      title: 'Longest Increasing Subsequence',
      difficulty: 'medium',
      topic: 'Dynamic Programming',
      platform: 'leetcode',
      status: 'solved',
      timeTakenMinutes: 60,
    },
  ]);

  await Revision.create({
    userId: demo._id,
    resourceType: 'dsa',
    resourceId: problems[1]._id,
    title: 'Binary Search',
    nextReviewAt: new Date(),
    intervalDays: 1,
    easeFactor: 2.5,
    repetitions: 1,
  });

  await Bookmark.insertMany([
    {
      userId: demo._id,
      url: 'https://react.dev',
      title: 'React Docs',
      type: 'docs',
      tags: ['react'],
      folder: 'Frontend',
      favorite: true,
      read: true,
    },
    {
      userId: demo._id,
      url: 'https://github.com/vercel/next.js',
      title: 'Next.js',
      type: 'github',
      tags: ['next'],
      folder: 'Repos',
    },
  ]);

  await CalendarEvent.insertMany([
    {
      userId: demo._id,
      title: 'Algorithms Midterm',
      type: 'exam',
      startAt: new Date(Date.now() + 5 * 86400000),
      allDay: true,
      color: '#ef4444',
    },
    {
      userId: demo._id,
      title: 'Smart Classroom deadline',
      type: 'project_deadline',
      startAt: new Date(Date.now() + 14 * 86400000),
      color: '#f59e0b',
    },
    {
      userId: demo._id,
      title: 'Weekly contest',
      type: 'contest',
      startAt: new Date(Date.now() + 3 * 86400000),
      color: '#22c55e',
    },
  ]);

  await LearningRoadmap.create({
    userId: demo._id,
    ...buildRoadmapForGoal('Full Stack Developer'),
  });

  await Notification.insertMany([
    {
      userId: demo._id,
      type: 'dsa_revision',
      title: 'Revision due: Binary Search',
      body: 'Marked for review today',
      link: '/dsa',
    },
    {
      userId: demo._id,
      type: 'task_deadline',
      title: 'Task due soon',
      body: 'Finish backend API',
      link: '/tasks',
    },
    {
      userId: demo._id,
      type: 'ai_recommendation',
      title: 'Practice Dynamic Programming',
      body: 'Your activity suggests DP needs more reps.',
      link: '/ai',
    },
  ]);

  await CodingSession.create({
    userId: demo._id,
    startedAt: new Date(Date.now() - 2 * 3600000),
    endedAt: new Date(),
    durationMinutes: 272,
    language: 'TypeScript',
    projectId: project._id,
  });

  await Activity.insertMany([
    {
      userId: demo._id,
      type: 'note_created',
      title: 'Created React Hooks Deep Dive',
      entityType: 'note',
      entityId: reactNote._id,
    },
    {
      userId: demo._id,
      type: 'dsa_solved',
      title: 'Solved Binary Search problem',
      entityType: 'dsa',
      entityId: problems[1]._id,
    },
    {
      userId: demo._id,
      type: 'task_completed',
      title: 'Completed Project task',
    },
    {
      userId: demo._id,
      type: 'project_created',
      title: 'Created new project Smart Classroom',
      entityType: 'project',
      entityId: project._id,
      createdAt: new Date(Date.now() - 86400000),
    },
  ]);

  logger.info('Seed complete', {
    demoEmail: 'demo@devdesk.app',
    demoPassword: 'Demo@12345',
    adminEmail: 'admin@devdesk.app',
    adminPassword: 'Admin@12345',
  });

  await disconnectDatabase();
}

seed().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
