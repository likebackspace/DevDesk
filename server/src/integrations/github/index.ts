import { env } from '../../config/env.js';

export type GitHubProfile = {
  id: string;
  login: string;
  avatar_url: string;
  followers: number;
  following: number;
  public_repos: number;
};

export type GitHubRepo = {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  html_url: string;
  pushed_at: string | null;
  private: boolean;
};

export interface GitHubProvider {
  configured: boolean;
  isMock: boolean;
  getAuthUrl(state: string): string;
  exchangeCode(code: string): Promise<{ accessToken: string; scope: string }>;
  getProfile(accessToken: string): Promise<GitHubProfile>;
  getRepositories(accessToken: string): Promise<GitHubRepo[]>;
  getAnalytics(accessToken: string): Promise<{
    languages: Record<string, number>;
    totalStars: number;
    totalRepos: number;
    recentActivity: Array<{ type: string; repo: string; date: string }>;
  }>;
}

class MockGitHubProvider implements GitHubProvider {
  configured = true;
  isMock = true;

  getAuthUrl(state: string) {
    return `${env.API_URL}/api/github/mock-connect?state=${encodeURIComponent(state)}`;
  }

  async exchangeCode(_code: string) {
    return { accessToken: 'mock-github-token', scope: 'read:user,repo' };
  }

  async getProfile(_accessToken: string): Promise<GitHubProfile> {
    return {
      id: 'mock-123',
      login: 'devdesk-demo',
      avatar_url: 'https://avatars.githubusercontent.com/u/9919?v=4',
      followers: 42,
      following: 18,
      public_repos: 12,
    };
  }

  async getRepositories(_accessToken: string): Promise<GitHubRepo[]> {
    return [
      {
        id: 1,
        name: 'smart-classroom',
        full_name: 'devdesk-demo/smart-classroom',
        description: 'Campus learning platform',
        language: 'TypeScript',
        stargazers_count: 24,
        forks_count: 3,
        open_issues_count: 2,
        html_url: 'https://github.com/devdesk-demo/smart-classroom',
        pushed_at: new Date().toISOString(),
        private: false,
      },
      {
        id: 2,
        name: 'dsa-notes',
        full_name: 'devdesk-demo/dsa-notes',
        description: 'Problem solutions and patterns',
        language: 'Python',
        stargazers_count: 11,
        forks_count: 1,
        open_issues_count: 0,
        html_url: 'https://github.com/devdesk-demo/dsa-notes',
        pushed_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        private: false,
      },
      {
        id: 3,
        name: 'devdesk',
        full_name: 'devdesk-demo/devdesk',
        description: 'Developer operating system',
        language: 'TypeScript',
        stargazers_count: 89,
        forks_count: 12,
        open_issues_count: 5,
        html_url: 'https://github.com/devdesk-demo/devdesk',
        pushed_at: new Date(Date.now() - 3600000).toISOString(),
        private: false,
      },
    ];
  }

  async getAnalytics(accessToken: string) {
    const repos = await this.getRepositories(accessToken);
    const languages: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) languages[repo.language] = (languages[repo.language] || 0) + 1;
    }
    return {
      languages,
      totalStars: repos.reduce((s, r) => s + r.stargazers_count, 0),
      totalRepos: repos.length,
      recentActivity: [
        { type: 'PushEvent', repo: 'devdesk-demo/devdesk', date: new Date().toISOString() },
        {
          type: 'PullRequestEvent',
          repo: 'devdesk-demo/smart-classroom',
          date: new Date(Date.now() - 86400000).toISOString(),
        },
      ],
    };
  }
}

class RealGitHubProvider implements GitHubProvider {
  configured: boolean;
  isMock = false;

  constructor(
    private clientId: string,
    private clientSecret: string,
    private callbackUrl: string,
  ) {
    this.configured = Boolean(clientId && clientSecret);
  }

  getAuthUrl(state: string) {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.callbackUrl,
      scope: 'read:user repo',
      state,
    });
    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  async exchangeCode(code: string) {
    const response = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code,
      }),
    });
    const data = (await response.json()) as { access_token?: string; scope?: string; error?: string };
    if (!data.access_token) throw new Error(data.error || 'GitHub OAuth failed');
    return { accessToken: data.access_token, scope: data.scope || '' };
  }

  async getProfile(accessToken: string): Promise<GitHubProfile> {
    const response = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error('Failed to fetch GitHub profile');
    return response.json() as Promise<GitHubProfile>;
  }

  async getRepositories(accessToken: string): Promise<GitHubRepo[]> {
    const response = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated', {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error('Failed to fetch GitHub repositories');
    return response.json() as Promise<GitHubRepo[]>;
  }

  async getAnalytics(accessToken: string) {
    const repos = await this.getRepositories(accessToken);
    const languages: Record<string, number> = {};
    for (const repo of repos) {
      if (repo.language) languages[repo.language] = (languages[repo.language] || 0) + 1;
    }
    return {
      languages,
      totalStars: repos.reduce((s, r) => s + r.stargazers_count, 0),
      totalRepos: repos.length,
      recentActivity: repos.slice(0, 10).map((r) => ({
        type: 'PushEvent',
        repo: r.full_name,
        date: r.pushed_at || new Date().toISOString(),
      })),
    };
  }
}

export function getGitHubProvider(): GitHubProvider {
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    return new RealGitHubProvider(
      env.GITHUB_CLIENT_ID,
      env.GITHUB_CLIENT_SECRET,
      env.GITHUB_CALLBACK_URL || `${env.API_URL}/api/github/callback`,
    );
  }
  return new MockGitHubProvider();
}
