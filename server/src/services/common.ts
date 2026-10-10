import { Activity } from '../models/Activity.js';
import { AuditLog } from '../models/Activity.js';
import { Achievement, UserAchievement, Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import type { Types } from 'mongoose';

export async function logActivity(input: {
  userId: string | Types.ObjectId;
  type: string;
  title: string;
  description?: string;
  entityType?: string;
  entityId?: string | Types.ObjectId;
  meta?: Record<string, unknown>;
}) {
  return Activity.create(input);
}

export async function logAudit(input: {
  userId?: string | Types.ObjectId;
  action: string;
  ip?: string;
  userAgent?: string;
  meta?: Record<string, unknown>;
}) {
  return AuditLog.create(input);
}

export async function createNotification(input: {
  userId: string | Types.ObjectId;
  type: string;
  title: string;
  body?: string;
  link?: string;
  meta?: Record<string, unknown>;
}) {
  return Notification.create(input);
}

const LEVEL_XP = 100;

export async function awardXp(userId: string, xp: number) {
  const user = await User.findById(userId);
  if (!user) return null;
  user.xp += xp;
  user.level = Math.floor(user.xp / LEVEL_XP) + 1;
  await user.save();
  return user;
}

export async function unlockAchievement(userId: string, key: string) {
  const achievement = await Achievement.findOne({ key });
  if (!achievement) return null;
  const existing = await UserAchievement.findOne({ userId, achievementId: achievement._id });
  if (existing) return null;
  const unlocked = await UserAchievement.create({ userId, achievementId: achievement._id });
  await awardXp(userId, achievement.xp);
  await createNotification({
    userId,
    type: 'achievement',
    title: `Achievement unlocked: ${achievement.title}`,
    body: achievement.description,
    link: '/achievements',
  });
  await logActivity({
    userId,
    type: 'achievement_unlocked',
    title: achievement.title,
    description: achievement.description,
  });
  return unlocked;
}

/** SM-2 inspired spaced repetition adjustment */
export function nextRevisionSchedule(
  rating: 'easy' | 'good' | 'difficult' | 'need_revision',
  current: { intervalDays: number; easeFactor: number; repetitions: number },
) {
  let { intervalDays, easeFactor, repetitions } = current;
  if (rating === 'need_revision' || rating === 'difficult') {
    repetitions = 0;
    intervalDays = rating === 'need_revision' ? 1 : 2;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.round(intervalDays * easeFactor);
    if (rating === 'easy') {
      easeFactor += 0.15;
      intervalDays = Math.round(intervalDays * 1.3);
    } else {
      easeFactor = Math.max(1.3, easeFactor + 0.05);
    }
  }
  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + Math.max(1, intervalDays));
  return { intervalDays, easeFactor, repetitions, nextReviewAt };
}

export function buildRoadmapForGoal(careerGoal: string) {
  const maps: Record<string, Array<{ topic: string; description: string }>> = {
    'Frontend Developer': [
      { topic: 'HTML & CSS', description: 'Semantic markup and modern layout' },
      { topic: 'JavaScript', description: 'Language fundamentals and ESNext' },
      { topic: 'React', description: 'Components, hooks, and state' },
      { topic: 'TypeScript', description: 'Typed frontends' },
      { topic: 'Testing', description: 'Component and E2E tests' },
      { topic: 'Performance', description: 'Bundling, caching, Core Web Vitals' },
    ],
    'Backend Developer': [
      { topic: 'JavaScript / TypeScript', description: 'Runtime fundamentals' },
      { topic: 'Node.js', description: 'Event loop and modules' },
      { topic: 'Express', description: 'REST APIs and middleware' },
      { topic: 'Databases', description: 'MongoDB and SQL modeling' },
      { topic: 'Authentication', description: 'Sessions, JWT, OAuth' },
      { topic: 'Testing', description: 'API and integration tests' },
      { topic: 'Deployment', description: 'Containers and CI/CD' },
    ],
    'Full Stack Developer': [
      { topic: 'JavaScript', description: 'Core language' },
      { topic: 'React', description: 'Frontend UI' },
      { topic: 'Node.js', description: 'Backend runtime' },
      { topic: 'Express', description: 'API layer' },
      { topic: 'Database', description: 'Persistent storage' },
      { topic: 'Authentication', description: 'Secure access' },
      { topic: 'Testing', description: 'Quality assurance' },
      { topic: 'Deployment', description: 'Ship to production' },
      { topic: 'System Design', description: 'Scalable architecture' },
    ],
    'AI/ML Engineer': [
      { topic: 'Python', description: 'Core language for ML' },
      { topic: 'Math Foundations', description: 'Linear algebra & probability' },
      { topic: 'Machine Learning', description: 'Supervised & unsupervised models' },
      { topic: 'Deep Learning', description: 'Neural networks' },
      { topic: 'MLOps', description: 'Training pipelines and deployment' },
    ],
    'DevOps Engineer': [
      { topic: 'Linux & Shell', description: 'System fundamentals' },
      { topic: 'Git & CI/CD', description: 'Automation pipelines' },
      { topic: 'Containers', description: 'Docker and orchestration' },
      { topic: 'Cloud', description: 'Infrastructure as code' },
      { topic: 'Observability', description: 'Logs, metrics, tracing' },
    ],
    'Competitive Programmer': [
      { topic: 'Arrays & Strings', description: 'Core patterns' },
      { topic: 'Two Pointers & Sliding Window', description: 'Linear techniques' },
      { topic: 'Trees & Graphs', description: 'Traversal and search' },
      { topic: 'Dynamic Programming', description: 'Optimal substructure' },
      { topic: 'Advanced Topics', description: 'Segment trees, flows, etc.' },
    ],
    'Open Source Developer': [
      { topic: 'Git Mastery', description: 'Branching and collaboration' },
      { topic: 'Issue Triage', description: 'Communicate and prioritize' },
      { topic: 'First Contribution', description: 'Good first issues' },
      { topic: 'Maintainer Skills', description: 'Reviews and releases' },
    ],
  };

  const items = (maps[careerGoal] || maps['Full Stack Developer']).map((item, order) => ({
    ...item,
    resources: [],
    tasks: [{ title: `Complete ${item.topic}`, completed: false }],
    practiceProblems: [],
    completed: false,
    order,
  }));

  return {
    title: `${careerGoal} Roadmap`,
    description: `Personalized learning path for ${careerGoal}`,
    careerGoal,
    items,
    isActive: true,
  };
}
