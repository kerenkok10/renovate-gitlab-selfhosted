module.exports = {
  platform: 'gitlab',
  endpoint: process.env.CI_API_V4_URL || 'https://gitlab.example.com/api/v4',
  autodiscover: true,
  autodiscoverFilter: ['my-group/**', '!my-group/archive/**'],
  gitAuthor: 'Renovate Bot <renovate-bot@example.com>',
  onboarding: false,
  requireConfig: 'optional',
  inheritConfig: true,
  inheritConfigRepoName: process.env.CI_PROJECT_PATH || 'my-group/renovate-runner',
  inheritConfigFileName: 'renovate/default.json',
  inheritConfigStrict: true,
  repositoryCache: 'enabled',
};
