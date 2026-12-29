const DEFAULT_USERNAME = import.meta.env.VITE_GITHUB_USERNAME || 'VedantHanda771'
const CACHE_TTL_MS = 10 * 60 * 1000 // 10 minutes to respect GitHub public rate limits
const CACHE_PREFIX = 'gh_ledger_v1_'

const LANGUAGE_PALETTE = {
  JavaScript: '#3E6B48',
  TypeScript: '#4A1D26',
  Python: '#8C6239',
  HTML: '#A64B3C',
  CSS: '#5C7667',
  Java: '#7D4E57',
  'Jupyter Notebook': '#B07D4F',
  EJS: '#6C7D60',
  Go: '#3B666B',
  Rust: '#8E4A32',
  C: '#5E504B',
  'C++': '#703D4A',
  Shell: '#4F6D4A',
  PHP: '#6E5A6B',
  Ruby: '#8F323E',
  SCSS: '#8B5E66',
  Vue: '#3D7A56',
  Dart: '#4D6B75',
  Kotlin: '#7A5463',
  Swift: '#A95C42',
}

const FALLBACK_SWATCHES = [
  '#3E6B48',
  '#4A1D26',
  '#8C6239',
  '#5C7667',
  '#A64B3C',
  '#7D4E57',
  '#6C7D60',
  '#8B6D5C',
]

export function getLanguageColor(language, index = 0) {
  return LANGUAGE_PALETTE[language] || FALLBACK_SWATCHES[index % FALLBACK_SWATCHES.length]
}

export function getDefaultUsername() {
  return DEFAULT_USERNAME
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.timestamp || Date.now() - parsed.timestamp > CACHE_TTL_MS) {
      return null
    }
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(key, data) {
  try {
    localStorage.setItem(
      CACHE_PREFIX + key,
      JSON.stringify({ timestamp: Date.now(), data }),
    )
  } catch {
    // Ignore storage quota errors
  }
}

function readStaleCache(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    return JSON.parse(raw)?.data || null
  } catch {
    return null
  }
}

function parseRepoNameFromUrl(repositoryUrl = '') {
  const match = repositoryUrl.match(/repos\/([^/]+\/[^/]+)$/)
  return match ? match[1] : repositoryUrl
}

function normalizePullRequests(items = []) {
  return items.map((item) => {
    const isMerged = Boolean(item.pull_request?.merged_at || item.mergedAt || item.merged)
    const state = isMerged
      ? 'merged'
      : item.state?.toLowerCase() === 'open'
        ? 'open'
        : 'closed'

    const repoFullName =
      item.repository?.nameWithOwner || parseRepoNameFromUrl(item.repository_url || '')
    const [owner = '', repoName = repoFullName] = repoFullName.split('/')

    return {
      id: item.id || item.number || item.url || item.html_url,
      title: item.title,
      number: item.number,
      repoFullName,
      owner,
      repoName,
      state,
      createdAt: item.created_at || item.createdAt,
      closedAt: item.closed_at || item.closedAt || null,
      mergedAt: item.pull_request?.merged_at || item.mergedAt || null,
      updatedAt: item.updated_at || item.updatedAt || item.created_at || item.createdAt,
      url: item.html_url || item.url,
    }
  })
}

function computeLanguageStats(repos = []) {
  const counts = new Map()
  let totalWithLanguage = 0

  for (const repo of repos) {
    const lang = repo.primaryLanguage?.name || repo.language
    if (!lang) continue
    totalWithLanguage += 1
    counts.set(lang, (counts.get(lang) || 0) + 1)
  }

  return Array.from(counts.entries())
    .map(([name, count], idx) => ({
      name,
      count,
      percentage: totalWithLanguage > 0 ? Math.round((count / totalWithLanguage) * 1000) / 10 : 0,
      color: getLanguageColor(name, idx),
    }))
    .sort((a, b) => b.count - a.count)
}

function computeRepoStats(repos = [], fallbackTotalCount = null) {
  const totalRepos = fallbackTotalCount !== null ? Math.max(fallbackTotalCount, repos.length) : repos.length
  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazers_count ?? repo.stargazerCount ?? 0), 0)
  const totalForks = repos.reduce((sum, repo) => sum + (repo.forks_count ?? repo.forkCount ?? 0), 0)
  const languages = computeLanguageStats(repos)

  const topRepositories = [...repos]
    .sort((a, b) => {
      const starDiff =
        (b.stargazers_count ?? b.stargazerCount ?? 0) -
        (a.stargazers_count ?? a.stargazerCount ?? 0)
      if (starDiff !== 0) return starDiff
      const forkDiff =
        (b.forks_count ?? b.forkCount ?? 0) - (a.forks_count ?? a.forkCount ?? 0)
      if (forkDiff !== 0) return forkDiff
      return (
        new Date(b.pushed_at || b.pushedAt || b.updated_at || 0).getTime() -
        new Date(a.pushed_at || a.pushedAt || a.updated_at || 0).getTime()
      )
    })
    .slice(0, 6)
    .map((repo) => ({
      id: repo.id || repo.name,
      name: repo.name,
      description: repo.description || '',
      language: repo.primaryLanguage?.name || repo.language || null,
      stars: repo.stargazers_count ?? repo.stargazerCount ?? 0,
      forks: repo.forks_count ?? repo.forkCount ?? 0,
      url: repo.html_url || repo.url,
      updatedAt: repo.pushed_at || repo.pushedAt || repo.updated_at || null,
      isFork: Boolean(repo.fork || repo.isFork),
    }))

  return {
    totalRepos,
    totalStars,
    totalForks,
    languages,
    topRepositories,
    reposLoaded: repos.length,
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options)
  if (!response.ok) {
    const err = new Error(`HTTP ${response.status}`)
    err.status = response.status
    try {
      const body = await response.json()
      if (body?.message) err.message = body.message
      if (body?.error) err.code = body.error
    } catch {
      // Keep default status message
    }
    throw err
  }
  return response.json()
}

async function fetchProxyStatus() {
  try {
    return await fetchJson('/api/github/status')
  } catch {
    return { graphqlConfigured: false, source: 'public' }
  }
}

async function fetchRestWithFallback(restPath) {
  try {
    return await fetchJson(`/api/github/rest?path=${encodeURIComponent(restPath)}`)
  } catch (err) {
    if (err.status === 404 || err.status === 502 || err.status === 500) {
      return fetchJson(`https://api.github.com${restPath}`, {
        headers: {
          Accept: 'application/vnd.github+json',
        },
      })
    }
    throw err
  }
}

async function fetchContributionsViaProxyOrDirect(username) {
  try {
    return await fetchJson(
      `/api/github/contributions?username=${encodeURIComponent(username)}`,
    )
  } catch {
    return fetchJson(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}`,
    )
  }
}

const GRAPHQL_DASHBOARD_QUERY = `
  query DashboardOverview($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      bio
      avatarUrl
      url
      location
      company
      followers { totalCount }
      following { totalCount }
      createdAt
      repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER, orderBy: { field: PUSHED_AT, direction: DESC }) {
        totalCount
        nodes {
          id
          name
          description
          url
          stargazerCount
          forkCount
          isFork
          pushedAt
          primaryLanguage {
            name
            color
          }
        }
      }
      pullRequests(first: 30, orderBy: { field: CREATED_AT, direction: DESC }) {
        totalCount
        nodes {
          id
          number
          title
          state
          merged
          mergedAt
          createdAt
          closedAt
          updatedAt
          url
          repository {
            nameWithOwner
          }
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`

const GRAPHQL_YEAR_SUMMARY_QUERY = `
  query YearContributions($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
}

function flattenCalendar(calendar) {
  const days = []
  for (const week of calendar?.weeks || []) {
    for (const day of week.contributionDays || []) {
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: LEVEL_MAP[day.contributionLevel] ?? 0,
      })
    }
  }
  return days
}

async function fetchViaGraphQL(username) {
  const currentYear = new Date().getFullYear()
  const from = `${currentYear}-01-01T00:00:00Z`
  const to = `${currentYear}-12-31T23:59:59Z`

  const res = await fetchJson('/api/github/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: GRAPHQL_DASHBOARD_QUERY,
      variables: { login: username, from, to },
    }),
  })

  if (res.errors?.length) {
    throw new Error(res.errors[0].message || 'GitHub GraphQL error')
  }

  const user = res.data?.user
  if (!user) {
    throw new Error(`GitHub user "${username}" was not found.`)
  }

  const contribCollection = user.contributionsCollection
  const createdYear = new Date(user.createdAt).getFullYear()
  const years = []
  for (let y = currentYear; y >= Math.max(createdYear, currentYear - 4); y -= 1) {
    years.push(String(y))
  }

  // Gather multi-year calendars in parallel via GraphQL for seamless year switching
  const totalsByYear = {
    [String(currentYear)]: contribCollection.contributionCalendar.totalContributions,
  }
  const contributionsByYear = {
    [String(currentYear)]: flattenCalendar(contribCollection.contributionCalendar),
  }
  const activityByYear = {
    [String(currentYear)]: {
      commits: contribCollection.totalCommitContributions,
      pullRequests: contribCollection.totalPullRequestContributions,
      issues: contribCollection.totalIssueContributions,
      codeReviews: contribCollection.totalPullRequestReviewContributions,
      restricted: contribCollection.restrictedContributionsCount || 0,
    },
  }

  const olderYears = years.slice(1)
  await Promise.all(
    olderYears.map(async (yr) => {
      try {
        const yRes = await fetchJson('/api/github/graphql', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: GRAPHQL_YEAR_SUMMARY_QUERY,
            variables: {
              login: username,
              from: `${yr}-01-01T00:00:00Z`,
              to: `${yr}-12-31T23:59:59Z`,
            },
          }),
        })
        const cc = yRes.data?.user?.contributionsCollection
        if (!cc) return
        totalsByYear[yr] = cc.contributionCalendar.totalContributions
        contributionsByYear[yr] = flattenCalendar(cc.contributionCalendar)
        activityByYear[yr] = {
          commits: cc.totalCommitContributions,
          pullRequests: cc.totalPullRequestContributions,
          issues: cc.totalIssueContributions,
          codeReviews: cc.totalPullRequestReviewContributions,
          restricted: cc.restrictedContributionsCount || 0,
        }
      } catch {
        // Keep available years
      }
    }),
  )

  const allContributions = Object.values(contributionsByYear)
    .flat()
    .sort((a, b) => a.date.localeCompare(b.date))

  const repoNodes = user.repositories?.nodes || []
  const repoStats = computeRepoStats(repoNodes, user.repositories?.totalCount ?? null)
  const pullRequests = normalizePullRequests(user.pullRequests?.nodes || [])

  return {
    source: 'graphql',
    fetchedAt: new Date().toISOString(),
    profile: {
      login: user.login,
      name: user.name || user.login,
      bio: user.bio || '',
      avatarUrl: user.avatarUrl,
      url: user.url,
      location: user.location || '',
      company: user.company || '',
      followers: user.followers?.totalCount ?? null,
      following: user.following?.totalCount ?? null,
      createdAt: user.createdAt,
    },
    contributions: {
      all: allContributions,
      totalsByYear,
      years: Object.keys(totalsByYear).sort((a, b) => Number(b) - Number(a)),
    },
    activity: activityByYear[String(currentYear)],
    activityByYear,
    pullRequests: {
      items: pullRequests,
      totalCount: user.pullRequests?.totalCount ?? pullRequests.length,
    },
    repoStats,
    warnings: [],
  }
}

async function fetchViaPublicApis(username) {
  const warnings = []

  // Kick off independent official public sources in parallel:
  // 1) Contribution calendar (real daily GitHub contributions)
  // 2) GitHub Search API (separate bucket from core REST API, works even if core is rate-limited)
  // 3) Optional REST user profile (for full name, bio, followers when core quota allows)
  const [contribResult, reposSearchResult, prsResult, issuesResult, reviewsResult, commitsResult, userRestResult] =
    await Promise.allSettled([
      fetchContributionsViaProxyOrDirect(username),
      fetchRestWithFallback(
        `/search/repositories?q=${encodeURIComponent(`user:${username}`)}&per_page=100`,
      ),
      fetchRestWithFallback(
        `/search/issues?q=${encodeURIComponent(`author:${username} type:pr is:public`)}&sort=created&order=desc&per_page=30`,
      ),
      fetchRestWithFallback(
        `/search/issues?q=${encodeURIComponent(`author:${username} type:issue is:public`)}&per_page=1`,
      ),
      fetchRestWithFallback(
        `/search/issues?q=${encodeURIComponent(`reviewed-by:${username} type:pr is:public`)}&per_page=1`,
      ),
      fetchRestWithFallback(
        `/search/commits?q=${encodeURIComponent(`author:${username}`)}&per_page=1`,
      ),
      fetchRestWithFallback(`/users/${encodeURIComponent(username)}`),
    ])

  // Profile (prefer REST /users/:u, fall back gracefully to Search /users if REST core is rate-limited)
  let profile = {
    login: username,
    name: username,
    bio: '',
    avatarUrl: `https://github.com/${encodeURIComponent(username)}.png`,
    url: `https://github.com/${encodeURIComponent(username)}`,
    location: '',
    company: '',
    followers: null,
    following: null,
    createdAt: null,
  }

  if (userRestResult.status === 'fulfilled') {
    const u = userRestResult.value
    profile = {
      login: u.login,
      name: u.name || u.login,
      bio: u.bio || '',
      avatarUrl: u.avatar_url,
      url: u.html_url,
      location: u.location || '',
      company: u.company || '',
      followers: u.followers ?? null,
      following: u.following ?? null,
      createdAt: u.created_at || null,
    }
  } else {
    if (userRestResult.reason?.status === 404) {
      throw new Error(`GitHub user "${username}" was not found.`)
    }
    try {
      const userSearch = await fetchRestWithFallback(
        `/search/users?q=${encodeURIComponent(`user:${username}`)}`,
      )
      const hit = userSearch.items?.[0]
      if (hit) {
        profile.login = hit.login
        profile.name = hit.login
        profile.avatarUrl = hit.avatar_url
        profile.url = hit.html_url
      }
    } catch {
      // Keep default avatar URL pointing directly to GitHub
    }
    if (userRestResult.reason?.status === 403) {
      warnings.push(
        'GitHub unauthenticated REST core limit reached — loaded repository, PR, and activity metrics via GitHub Search API. Add GITHUB_TOKEN to .env for full GraphQL precision.',
      )
    }
  }

  // Contributions calendar
  let allContributions = []
  let totalsByYear = {}
  let years = [String(new Date().getFullYear())]

  if (contribResult.status === 'fulfilled') {
    const payload = contribResult.value
    allContributions = (payload.contributions || [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
    totalsByYear = payload.total || {}
    years = Object.keys(totalsByYear).sort((a, b) => Number(b) - Number(a))
    if (!years.length) {
      years = [String(new Date().getFullYear())]
    }
  } else {
    warnings.push('Could not load the daily contribution calendar right now.')
  }

  // Repository stats
  let repoStats = computeRepoStats([], 0)
  if (reposSearchResult.status === 'fulfilled') {
    const data = reposSearchResult.value
    repoStats = computeRepoStats(data.items || [], data.total_count ?? null)
  } else {
    warnings.push('Could not load repository statistics (GitHub API rate limit may apply).')
  }

  // Pull requests
  let pullRequests = []
  let totalPullRequests = 0
  if (prsResult.status === 'fulfilled') {
    pullRequests = normalizePullRequests(prsResult.value.items || [])
    totalPullRequests = prsResult.value.total_count ?? pullRequests.length
  } else {
    warnings.push('Could not load public pull requests right now.')
  }

  // Activity Overview counts (real GitHub Search totals)
  const activity = {
    commits: commitsResult.status === 'fulfilled' ? commitsResult.value.total_count ?? 0 : 0,
    pullRequests: totalPullRequests,
    issues: issuesResult.status === 'fulfilled' ? issuesResult.value.total_count ?? 0 : 0,
    codeReviews: reviewsResult.status === 'fulfilled' ? reviewsResult.value.total_count ?? 0 : 0,
    restricted: 0,
  }

  return {
    source: 'public',
    fetchedAt: new Date().toISOString(),
    profile,
    contributions: {
      all: allContributions,
      totalsByYear,
      years,
    },
    activity,
    activityByYear: null,
    pullRequests: {
      items: pullRequests,
      totalCount: totalPullRequests,
    },
    repoStats,
    warnings,
  }
}

export async function fetchGitHubDashboard(username = DEFAULT_USERNAME, { forceRefresh = false } = {}) {
  const cleanUsername = username.trim()
  if (!cleanUsername) {
    throw new Error('Please provide a valid GitHub username.')
  }

  const cacheKey = cleanUsername.toLowerCase()
  if (!forceRefresh) {
    const cached = readCache(cacheKey)
    if (cached) {
      return { ...cached, fromCache: true }
    }
  }

  const status = await fetchProxyStatus()

  try {
    let data
    if (status.graphqlConfigured) {
      try {
        data = await fetchViaGraphQL(cleanUsername)
      } catch (gqlErr) {
        console.warn('GraphQL fetch failed, falling back to public GitHub APIs:', gqlErr)
        data = await fetchViaPublicApis(cleanUsername)
        data.warnings = [
          `GraphQL request failed (${gqlErr.message}); displaying public API data instead.`,
          ...(data.warnings || []),
        ]
      }
    } else {
      data = await fetchViaPublicApis(cleanUsername)
    }

    writeCache(cacheKey, data)
    return { ...data, fromCache: false }
  } catch (err) {
    const stale = readStaleCache(cacheKey)
    if (stale) {
      return {
        ...stale,
        fromCache: true,
        warnings: [
          `Unable to reach GitHub live (${err.message}). Showing your most recent cached snapshot.`,
          ...(stale.warnings || []),
        ],
      }
    }
    throw err
  }
}
