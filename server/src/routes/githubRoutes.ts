import { Router } from 'express';
import { GitHubAccount, GitHubRepository } from '../models/GitHub.js';
import { authenticate, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/apiResponse.js';
import { getGitHubProvider } from '../integrations/github/index.js';
import { Errors } from '../utils/errors.js';
import { env } from '../config/env.js';
import { generateToken, hashToken } from '../utils/auth.js';
import { unlockAchievement } from '../services/common.js';

// In-memory OAuth state store (swap for Redis in production)
const oauthStates = new Map<string, { userId: string; expires: number }>();

export const githubRouter = Router();

githubRouter.get(
  '/status',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const provider = getGitHubProvider();
    const account = await GitHubAccount.findOne({ userId: req.user!.id }).lean();
    return success(res, {
      connected: Boolean(account),
      providerConfigured: provider.configured,
      usingMock: provider.isMock,
      account: account
        ? {
            username: account.username,
            avatarUrl: account.avatarUrl,
            followers: account.followers,
            following: account.following,
            publicRepos: account.publicRepos,
            lastSyncedAt: account.lastSyncedAt,
            isMock: account.isMock,
          }
        : null,
    });
  }),
);

githubRouter.get(
  '/connect',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const provider = getGitHubProvider();
    const state = generateToken(16);
    oauthStates.set(hashToken(state), {
      userId: req.user!.id,
      expires: Date.now() + 10 * 60 * 1000,
    });
    return success(res, {
      url: provider.getAuthUrl(state),
      usingMock: provider.isMock,
      message: provider.isMock
        ? 'GitHub OAuth credentials are not configured. Using mock provider for development.'
        : 'Redirect user to GitHub OAuth',
    });
  }),
);

githubRouter.get(
  '/mock-connect',
  asyncHandler(async (req, res) => {
    const state = String(req.query.state || '');
    const entry = oauthStates.get(hashToken(state));
    if (!entry || entry.expires < Date.now()) throw Errors.badRequest('Invalid OAuth state');
    oauthStates.delete(hashToken(state));

    const provider = getGitHubProvider();
    const { accessToken, scope } = await provider.exchangeCode('mock');
    const profile = await provider.getProfile(accessToken);
    const repos = await provider.getRepositories(accessToken);

    await GitHubAccount.findOneAndUpdate(
      { userId: entry.userId },
      {
        userId: entry.userId,
        githubId: profile.id,
        username: profile.login,
        avatarUrl: profile.avatar_url,
        accessTokenEncrypted: hashToken(accessToken), // never store raw token in plaintext in real deploys — encrypt
        scope,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.public_repos,
        lastSyncedAt: new Date(),
        isMock: true,
      },
      { upsert: true, new: true },
    );

    await GitHubRepository.deleteMany({ userId: entry.userId });
    await GitHubRepository.insertMany(
      repos.map((r) => ({
        userId: entry.userId,
        githubId: String(r.id),
        name: r.name,
        fullName: r.full_name,
        description: r.description || '',
        language: r.language || '',
        stars: r.stargazers_count,
        forks: r.forks_count,
        openIssues: r.open_issues_count,
        url: r.html_url,
        pushedAt: r.pushed_at ? new Date(r.pushed_at) : undefined,
        private: r.private,
      })),
    );

    await unlockAchievement(entry.userId, 'github_connected');
    res.redirect(`${env.APP_URL}/github?connected=1`);
  }),
);

githubRouter.get(
  '/callback',
  asyncHandler(async (req, res) => {
    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    const entry = oauthStates.get(hashToken(state));
    if (!entry || entry.expires < Date.now()) throw Errors.badRequest('Invalid OAuth state');
    oauthStates.delete(hashToken(state));

    const provider = getGitHubProvider();
    if (provider.isMock) throw Errors.badRequest('Real GitHub OAuth is not configured');

    const { accessToken, scope } = await provider.exchangeCode(code);
    const profile = await provider.getProfile(accessToken);
    const repos = await provider.getRepositories(accessToken);

    await GitHubAccount.findOneAndUpdate(
      { userId: entry.userId },
      {
        userId: entry.userId,
        githubId: String(profile.id),
        username: profile.login,
        avatarUrl: profile.avatar_url,
        accessTokenEncrypted: hashToken(accessToken),
        scope,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.public_repos,
        lastSyncedAt: new Date(),
        isMock: false,
      },
      { upsert: true, new: true },
    );

    await GitHubRepository.deleteMany({ userId: entry.userId });
    await GitHubRepository.insertMany(
      repos.map((r) => ({
        userId: entry.userId,
        githubId: String(r.id),
        name: r.name,
        fullName: r.full_name,
        description: r.description || '',
        language: r.language || '',
        stars: r.stargazers_count,
        forks: r.forks_count,
        openIssues: r.open_issues_count,
        url: r.html_url,
        pushedAt: r.pushed_at ? new Date(r.pushed_at) : undefined,
        private: r.private,
      })),
    );

    res.redirect(`${env.APP_URL}/github?connected=1`);
  }),
);

githubRouter.get(
  '/analytics',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    const account = await GitHubAccount.findOne({ userId: req.user!.id });
    if (!account) throw Errors.notFound('GitHub account not connected');
    const repos = await GitHubRepository.find({ userId: req.user!.id }).sort({ stars: -1 }).lean();
    const languages: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) languages[repo.language] = (languages[repo.language] || 0) + 1;
    }
    return success(res, {
      account: {
        username: account.username,
        avatarUrl: account.avatarUrl,
        followers: account.followers,
        following: account.following,
        publicRepos: account.publicRepos,
        isMock: account.isMock,
        lastSyncedAt: account.lastSyncedAt,
      },
      repositories: repos,
      languages,
      totalStars: repos.reduce((s, r) => s + r.stars, 0),
      demoNotice: account.isMock
        ? 'Showing mock GitHub data because OAuth credentials are not configured.'
        : undefined,
    });
  }),
);

githubRouter.delete(
  '/disconnect',
  authenticate,
  asyncHandler(async (req: AuthedRequest, res) => {
    await GitHubAccount.deleteOne({ userId: req.user!.id });
    await GitHubRepository.deleteMany({ userId: req.user!.id });
    return success(res, { disconnected: true });
  }),
);
