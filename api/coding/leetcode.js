const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{1,38}$/

const LEETCODE_QUERY = `
  query getUserProfile($username: String!) {
    matchedUser(username: $username) {
      username
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      profile {
        ranking
      }
      badges {
        displayName
      }
      userCalendar {
        streak
        totalActiveDays
      }
    }
    userContestRanking(username: $username) {
      rating
      globalRanking
      attendedContestsCount
      topPercentage
    }
  }
`

export default async function handler(req, res) {
  const username = String(req.query?.username || '')
  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({ error: 'INVALID_USERNAME' })
  }

  try {
    const upstream = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: 'https://leetcode.com',
        'User-Agent': 'vedant-portfolio',
      },
      body: JSON.stringify({
        query: LEETCODE_QUERY,
        variables: { username },
      }),
    })
    const data = await upstream.json()
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    return res.status(upstream.status).json(data)
  } catch (err) {
    return res.status(500).json({
      error: 'LEETCODE_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected LeetCode proxy error.',
    })
  }
}
