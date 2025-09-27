const axios = require('axios');

class GitHubService {
  constructor() {
    this.baseUrl = 'https://api.github.com';
    this.token = process.env.GITHUB_TOKEN || '';
    this.rateLimitRemaining = 5000;
    this.rateLimitReset = null;
    
    this.initialize();
  }

  /**
   * Initialize GitHub service
   */
  initialize() {
    if (!this.token) {
      console.warn('⚠️  GitHub token not configured. Some features may be limited.');
      this.isMockMode = true;
    } else {
      this.isMockMode = false;
      console.log('✅ GitHub service initialized with token');
    }
  }

  /**
   * Get repository information
   * @param {string} repoUrl - GitHub repository URL
   * @returns {Object} Repository information
   */
  async getRepositoryInfo(repoUrl) {
    try {
      const repoInfo = this.parseGitHubUrl(repoUrl);
      
      if (this.isMockMode) {
        return this.mockGetRepositoryInfo(repoInfo);
      }

      const response = await this.makeGitHubRequest(`/repos/${repoInfo.owner}/${repoInfo.repo}`);
      
      return {
        success: true,
        data: {
          id: response.data.id,
          name: response.data.name,
          fullName: response.data.full_name,
          owner: {
            login: response.data.owner.login,
            id: response.data.owner.id,
            type: response.data.owner.type,
            avatarUrl: response.data.owner.avatar_url
          },
          description: response.data.description,
          url: response.data.html_url,
          cloneUrl: response.data.clone_url,
          sshUrl: response.data.ssh_url,
          language: response.data.language,
          languages: await this.getRepositoryLanguages(repoInfo.owner, repoInfo.repo),
          size: response.data.size,
          stars: response.data.stargazers_count,
          forks: response.data.forks_count,
          watchers: response.data.watchers_count,
          openIssues: response.data.open_issues_count,
          defaultBranch: response.data.default_branch,
          createdAt: response.data.created_at,
          updatedAt: response.data.updated_at,
          pushedAt: response.data.pushed_at,
          topics: response.data.topics,
          license: response.data.license,
          archived: response.data.archived,
          disabled: response.data.disabled,
          visibility: response.data.visibility,
          hasPages: response.data.has_pages,
          hasWiki: response.data.has_wiki,
          hasIssues: response.data.has_issues,
          hasProjects: response.data.has_projects,
          hasDownloads: response.data.has_downloads
        },
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get repository info:', error.message);
      throw error;
    }
  }

  /**
   * Get repository languages
   * @param {string} owner - Repository owner
   * @param {string} repo - Repository name
   * @returns {Object} Language statistics
   */
  async getRepositoryLanguages(owner, repo) {
    try {
      if (this.isMockMode) {
        return {
          JavaScript: 45678,
          TypeScript: 12345,
          HTML: 5678,
          CSS: 2345
        };
      }

      const response = await this.makeGitHubRequest(`/repos/${owner}/${repo}/languages`);
      return response.data;
    } catch (error) {
      console.error('❌ Failed to get repository languages:', error.message);
      return {};
    }
  }

  /**
   * Get repository commits
   * @param {string} repoUrl - GitHub repository URL
   * @param {number} limit - Number of commits to fetch (default: 30)
   * @returns {Object} Recent commits
   */
  async getRepositoryCommits(repoUrl, limit = 30) {
    try {
      const repoInfo = this.parseGitHubUrl(repoUrl);
      
      if (this.isMockMode) {
        return this.mockGetCommits(limit);
      }

      const response = await this.makeGitHubRequest(
        `/repos/${repoInfo.owner}/${repoInfo.repo}/commits`,
        { per_page: Math.min(limit, 100) }
      );

      const commits = response.data.map(commit => ({
        sha: commit.sha,
        message: commit.commit.message,
        author: {
          name: commit.commit.author.name,
          email: commit.commit.author.email,
          date: commit.commit.author.date
        },
        committer: {
          name: commit.commit.committer.name,
          email: commit.commit.committer.email,
          date: commit.commit.committer.date
        },
        url: commit.html_url,
        stats: commit.stats,
        files: commit.files ? commit.files.map(file => ({
          filename: file.filename,
          status: file.status,
          additions: file.additions,
          deletions: file.deletions,
          changes: file.changes
        })) : []
      }));

      return {
        success: true,
        data: {
          commits,
          total: commits.length,
          repository: `${repoInfo.owner}/${repoInfo.repo}`
        },
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get repository commits:', error.message);
      throw error;
    }
  }

  /**
   * Get repository issues
   * @param {string} repoUrl - GitHub repository URL
   * @param {string} state - Issue state (open, closed, all)
   * @param {number} limit - Number of issues to fetch
   * @returns {Object} Repository issues
   */
  async getRepositoryIssues(repoUrl, state = 'open', limit = 30) {
    try {
      const repoInfo = this.parseGitHubUrl(repoUrl);
      
      if (this.isMockMode) {
        return this.mockGetIssues(limit);
      }

      const response = await this.makeGitHubRequest(
        `/repos/${repoInfo.owner}/${repoInfo.repo}/issues`,
        { 
          state,
          per_page: Math.min(limit, 100),
          sort: 'updated',
          direction: 'desc'
        }
      );

      const issues = response.data.map(issue => ({
        number: issue.number,
        title: issue.title,
        body: issue.body,
        state: issue.state,
        user: {
          login: issue.user.login,
          id: issue.user.id,
          avatarUrl: issue.user.avatar_url
        },
        labels: issue.labels.map(label => ({
          name: label.name,
          color: label.color,
          description: label.description
        })),
        assignees: issue.assignees.map(assignee => ({
          login: assignee.login,
          id: assignee.id,
          avatarUrl: assignee.avatar_url
        })),
        createdAt: issue.created_at,
        updatedAt: issue.updated_at,
        closedAt: issue.closed_at,
        url: issue.html_url,
        comments: issue.comments,
        pullRequest: issue.pull_request ? {
          url: issue.pull_request.html_url,
          diffUrl: issue.pull_request.diff_url,
          patchUrl: issue.pull_request.patch_url
        } : null
      }));

      return {
        success: true,
        data: {
          issues,
          total: issues.length,
          repository: `${repoInfo.owner}/${repoInfo.repo}`,
          state
        },
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get repository issues:', error.message);
      throw error;
    }
  }

  /**
   * Get repository pull requests
   * @param {string} repoUrl - GitHub repository URL
   * @param {string} state - PR state (open, closed, all)
   * @param {number} limit - Number of PRs to fetch
   * @returns {Object} Repository pull requests
   */
  async getRepositoryPullRequests(repoUrl, state = 'open', limit = 30) {
    try {
      const repoInfo = this.parseGitHubUrl(repoUrl);
      
      if (this.isMockMode) {
        return this.mockGetPullRequests(limit);
      }

      const response = await this.makeGitHubRequest(
        `/repos/${repoInfo.owner}/${repoInfo.repo}/pulls`,
        { 
          state,
          per_page: Math.min(limit, 100),
          sort: 'updated',
          direction: 'desc'
        }
      );

      const pullRequests = response.data.map(pr => ({
        number: pr.number,
        title: pr.title,
        body: pr.body,
        state: pr.state,
        user: {
          login: pr.user.login,
          id: pr.user.id,
          avatarUrl: pr.user.avatar_url
        },
        head: {
          ref: pr.head.ref,
          sha: pr.head.sha,
          repo: pr.head.repo ? {
            name: pr.head.repo.name,
            fullName: pr.head.repo.full_name
          } : null
        },
        base: {
          ref: pr.base.ref,
          sha: pr.base.sha,
          repo: {
            name: pr.base.repo.name,
            fullName: pr.base.repo.full_name
          }
        },
        labels: pr.labels.map(label => ({
          name: label.name,
          color: label.color,
          description: label.description
        })),
        assignees: pr.assignees.map(assignee => ({
          login: assignee.login,
          id: assignee.id,
          avatarUrl: assignee.avatar_url
        })),
        createdAt: pr.created_at,
        updatedAt: pr.updated_at,
        closedAt: pr.closed_at,
        mergedAt: pr.merged_at,
        url: pr.html_url,
        diffUrl: pr.diff_url,
        patchUrl: pr.patch_url,
        commits: pr.commits,
        additions: pr.additions,
        deletions: pr.deletions,
        changedFiles: pr.changed_files,
        mergeable: pr.mergeable,
        mergeableState: pr.mergeable_state,
        merged: pr.merged,
        draft: pr.draft
      }));

      return {
        success: true,
        data: {
          pullRequests,
          total: pullRequests.length,
          repository: `${repoInfo.owner}/${repoInfo.repo}`,
          state
        },
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get repository pull requests:', error.message);
      throw error;
    }
  }

  /**
   * Get repository contributors
   * @param {string} repoUrl - GitHub repository URL
   * @returns {Object} Repository contributors
   */
  async getRepositoryContributors(repoUrl) {
    try {
      const repoInfo = this.parseGitHubUrl(repoUrl);
      
      if (this.isMockMode) {
        return this.mockGetContributors();
      }

      const response = await this.makeGitHubRequest(
        `/repos/${repoInfo.owner}/${repoInfo.repo}/contributors`,
        { per_page: 100 }
      );

      const contributors = response.data.map(contributor => ({
        login: contributor.login,
        id: contributor.id,
        avatarUrl: contributor.avatar_url,
        contributions: contributor.contributions,
        type: contributor.type,
        siteAdmin: contributor.site_admin
      }));

      return {
        success: true,
        data: {
          contributors,
          total: contributors.length,
          repository: `${repoInfo.owner}/${repoInfo.repo}`
        },
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to get repository contributors:', error.message);
      throw error;
    }
  }

  /**
   * Parse GitHub URL to extract owner and repo
   * @param {string} url - GitHub repository URL
   * @returns {Object} Parsed repository info
   */
  parseGitHubUrl(url) {
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+)(?:\/|$)/,
      /git@github\.com:([^\/]+)\/([^\/]+)(?:\.git)?$/,
      /https:\/\/github\.com\/([^\/]+)\/([^\/]+)(?:\.git)?$/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return {
          owner: match[1],
          repo: match[2].replace('.git', '')
        };
      }
    }

    throw new Error('Invalid GitHub repository URL');
  }

  /**
   * Make authenticated GitHub API request
   * @param {string} endpoint - API endpoint
   * @param {Object} params - Query parameters
   * @returns {Object} API response
   */
  async makeGitHubRequest(endpoint, params = {}) {
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'CertAI-Backend'
    };

    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }

    const response = await axios.get(`${this.baseUrl}${endpoint}`, {
      headers,
      params,
      timeout: 10000
    });

    // Update rate limit info
    this.rateLimitRemaining = parseInt(response.headers['x-ratelimit-remaining'] || '0');
    this.rateLimitReset = parseInt(response.headers['x-ratelimit-reset'] || '0');

    return response;
  }

  /**
   * Get rate limit status
   * @returns {Object} Rate limit information
   */
  getRateLimitStatus() {
    return {
      remaining: this.rateLimitRemaining,
      reset: this.rateLimitReset,
      resetDate: this.rateLimitReset ? new Date(this.rateLimitReset * 1000).toISOString() : null
    };
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: !this.isMockMode,
      isMockMode: this.isMockMode,
      hasToken: !!this.token,
      baseUrl: this.baseUrl,
      rateLimit: this.getRateLimitStatus()
    };
  }

  // Mock methods for testing/development
  mockGetRepositoryInfo(repoInfo) {
    console.log('🔧 Mock: Getting repository info');
    return {
      success: true,
      data: {
        id: Math.floor(Math.random() * 1000000),
        name: repoInfo.repo,
        fullName: `${repoInfo.owner}/${repoInfo.repo}`,
        owner: {
          login: repoInfo.owner,
          id: Math.floor(Math.random() * 100000),
          type: 'User',
          avatarUrl: 'https://avatars.githubusercontent.com/u/12345?v=4'
        },
        description: 'A sample repository for testing',
        url: `https://github.com/${repoInfo.owner}/${repoInfo.repo}`,
        cloneUrl: `https://github.com/${repoInfo.owner}/${repoInfo.repo}.git`,
        language: 'JavaScript',
        languages: {
          JavaScript: 45678,
          TypeScript: 12345,
          HTML: 5678,
          CSS: 2345
        },
        size: 1024,
        stars: Math.floor(Math.random() * 1000),
        forks: Math.floor(Math.random() * 100),
        watchers: Math.floor(Math.random() * 500),
        openIssues: Math.floor(Math.random() * 50),
        defaultBranch: 'main',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: new Date().toISOString(),
        topics: ['javascript', 'testing', 'sample'],
        archived: false,
        disabled: false,
        visibility: 'public'
      },
      retrievedAt: new Date().toISOString()
    };
  }

  mockGetCommits(limit) {
    console.log('🔧 Mock: Getting repository commits');
    const commits = Array.from({ length: limit }, (_, i) => ({
      sha: `abc123def456${i}`,
      message: `Sample commit message ${i + 1}`,
      author: {
        name: 'John Doe',
        email: 'john@example.com',
        date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString()
      },
      url: `https://github.com/user/repo/commit/abc123def456${i}`
    }));

    return {
      success: true,
      data: {
        commits,
        total: commits.length,
        repository: 'user/repo'
      },
      retrievedAt: new Date().toISOString()
    };
  }

  mockGetIssues(limit) {
    console.log('🔧 Mock: Getting repository issues');
    const issues = Array.from({ length: limit }, (_, i) => ({
      number: i + 1,
      title: `Sample issue ${i + 1}`,
      body: `This is a sample issue description ${i + 1}`,
      state: i % 3 === 0 ? 'closed' : 'open',
      user: {
        login: 'user',
        id: 12345,
        avatarUrl: 'https://avatars.githubusercontent.com/u/12345?v=4'
      },
      labels: [
        { name: 'bug', color: 'd73a4a' },
        { name: 'enhancement', color: 'a2eeef' }
      ],
      createdAt: new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString(),
      url: `https://github.com/user/repo/issues/${i + 1}`,
      comments: Math.floor(Math.random() * 10)
    }));

    return {
      success: true,
      data: {
        issues,
        total: issues.length,
        repository: 'user/repo',
        state: 'open'
      },
      retrievedAt: new Date().toISOString()
    };
  }

  mockGetPullRequests(limit) {
    console.log('🔧 Mock: Getting repository pull requests');
    const pullRequests = Array.from({ length: limit }, (_, i) => ({
      number: i + 1,
      title: `Sample PR ${i + 1}`,
      body: `This is a sample pull request description ${i + 1}`,
      state: i % 4 === 0 ? 'closed' : 'open',
      user: {
        login: 'user',
        id: 12345,
        avatarUrl: 'https://avatars.githubusercontent.com/u/12345?v=4'
      },
      createdAt: new Date(Date.now() - i * 3 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - i * 12 * 60 * 60 * 1000).toISOString(),
      url: `https://github.com/user/repo/pull/${i + 1}`,
      commits: Math.floor(Math.random() * 20) + 1,
      additions: Math.floor(Math.random() * 1000),
      deletions: Math.floor(Math.random() * 500),
      changedFiles: Math.floor(Math.random() * 20) + 1,
      merged: i % 5 === 0
    }));

    return {
      success: true,
      data: {
        pullRequests,
        total: pullRequests.length,
        repository: 'user/repo',
        state: 'open'
      },
      retrievedAt: new Date().toISOString()
    };
  }

  mockGetContributors() {
    console.log('🔧 Mock: Getting repository contributors');
    const contributors = [
      {
        login: 'maintainer',
        id: 12345,
        avatarUrl: 'https://avatars.githubusercontent.com/u/12345?v=4',
        contributions: 500,
        type: 'User'
      },
      {
        login: 'contributor1',
        id: 67890,
        avatarUrl: 'https://avatars.githubusercontent.com/u/67890?v=4',
        contributions: 100,
        type: 'User'
      },
      {
        login: 'contributor2',
        id: 54321,
        avatarUrl: 'https://avatars.githubusercontent.com/u/54321?v=4',
        contributions: 50,
        type: 'User'
      }
    ];

    return {
      success: true,
      data: {
        contributors,
        total: contributors.length,
        repository: 'user/repo'
      },
      retrievedAt: new Date().toISOString()
    };
  }
}

// Create singleton instance
const githubService = new GitHubService();

module.exports = githubService;
