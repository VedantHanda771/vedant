const CACHE_KEY = 'vedant_coding_stats_v1'
const CACHE_TTL_MS = 10 * 60 * 1000

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.timestamp || Date.now() - parsed.timestamp > CACHE_TTL_MS) return null
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }))
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeLeetCode(payload) {
  const user = payload?.data?.matchedUser
  if (!user) return null

  const counts = { All: 0, Easy: 0, Medium: 0, Hard: 0 }
  for (const row of user.submitStatsGlobal?.acSubmissionNum || []) {
    if (row.difficulty in counts) counts[row.difficulty] = row.count
  }

  const contest = payload?.data?.userContestRanking
  return {
    username: user.username,
    totalSolved: counts.All,
    easy: counts.Easy,
    medium: counts.Medium,
    hard: counts.Hard,
    ranking: user.profile?.ranking ?? null,
    contestRating: contest?.rating ? Math.round(contest.rating) : null,
    topPercentage: contest?.topPercentage ?? null,
    attendedContests: contest?.attendedContestsCount ?? 0,
    badges: Array.from(new Set((user.badges || []).map((b) => b.displayName))).slice(0, 4),
    url: `https://leetcode.com/u/${encodeURIComponent(user.username)}/`,
  }
}

function normalizeCodeforces(payload) {
  const user = payload?.info?.result?.[0]
  if (!user) return null

  const solvedSet = new Set()
  const submissions = payload?.status?.result || []
  for (const sub of submissions) {
    if (sub.verdict === 'OK' && sub.problem) {
      solvedSet.add(`${sub.problem.contestId || 'x'}-${sub.problem.index}`)
    }
  }

  const contests = payload?.rating?.result || []
  return {
    handle: user.handle,
    rating: user.rating ?? 0,
    maxRating: user.maxRating ?? 0,
    rank: user.rank || 'unrated',
    maxRank: user.maxRank || 'unrated',
    solved: solvedSet.size,
    contests: contests.length,
    url: `https://codeforces.com/profile/${encodeURIComponent(user.handle)}`,
  }
}

async function fetchLeetCode(username) {
  const res = await fetch(`/api/coding/leetcode?username=${encodeURIComponent(username)}`)
  if (!res.ok) throw new Error(`LeetCode HTTP ${res.status}`)
  const json = await res.json()
  return normalizeLeetCode(json)
}

async function fetchCodeforces(handle) {
  try {
    const res = await fetch(`/api/coding/codeforces?handle=${encodeURIComponent(handle)}`)
    if (res.ok) {
      const json = await res.json()
      return normalizeCodeforces(json)
    }
  } catch {
    // Fall back directly to Codeforces public CORS API (for static hosts like GitHub Pages)
  }

  const [infoRes, ratingRes, statusRes] = await Promise.all([
    fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`),
    fetch(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`),
    fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=1000`),
  ])
  const [info, rating, status] = await Promise.all([
    infoRes.json(),
    ratingRes.json(),
    statusRes.json(),
  ])
  return normalizeCodeforces({ info, rating, status })
}

export async function fetchCodingStats(
  { leetcodeUsername = 'anonymus771', codeforcesHandle = 'vedanthanda' } = {},
  { forceRefresh = false } = {},
) {
  if (!forceRefresh) {
    const cached = readCache()
    if (cached) return { ...cached, fromCache: true }
  }

  const [lcRes, cfRes] = await Promise.allSettled([
    fetchLeetCode(leetcodeUsername),
    fetchCodeforces(codeforcesHandle),
  ])

  const result = {
    leetcode: lcRes.status === 'fulfilled' ? lcRes.value : null,
    codeforces: cfRes.status === 'fulfilled' ? cfRes.value : null,
    fetchedAt: new Date().toISOString(),
  }

  if (result.leetcode || result.codeforces) {
    writeCache(result)
  }

  return { ...result, fromCache: false }
}
