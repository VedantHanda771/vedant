import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const ALLOWED_REST_PREFIXES = ['/users/', '/search/', '/repos/']
const USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9_-]{0,37}[a-zA-Z0-9])?$/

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

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 64 * 1024) {
        reject(new Error('Payload too large'))
        req.destroy()
      }
    })
    req.on('end', () => resolve(raw))
    req.on('error', reject)
  })
}

function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

/**
 * Server-side proxy plugin so GITHUB_TOKEN stays strictly in Node.js memory
 * and LeetCode/Codeforces/GitHub requests avoid browser CORS issues in dev/preview.
 */
function apiProxyPlugin(token) {
  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/github', async (req, res, next) => {
      try {
        const parsed = new URL(req.url || '/', 'http://localhost')
        const pathname = parsed.pathname

        if (pathname === '/status' && req.method === 'GET') {
          return sendJson(res, 200, {
            graphqlConfigured: Boolean(token),
            source: token ? 'graphql' : 'public',
          })
        }

        if (pathname === '/graphql' && req.method === 'POST') {
          if (!token) {
            return sendJson(res, 501, {
              error: 'GITHUB_TOKEN_NOT_CONFIGURED',
              message: 'Set GITHUB_TOKEN in your local .env file to enable GitHub GraphQL queries.',
            })
          }

          const rawBody = await readBody(req)
          const body = JSON.parse(rawBody || '{}')
          const upstream = await fetch('https://api.github.com/graphql', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              'User-Agent': 'vedant-portfolio',
            },
            body: JSON.stringify({
              query: body.query,
              variables: body.variables || {},
            }),
          })

          const text = await upstream.text()
          res.statusCode = upstream.status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(text)
          return
        }

        if (pathname === '/rest' && req.method === 'GET') {
          const restPath = parsed.searchParams.get('path') || ''
          const isAllowed =
            restPath.startsWith('/') &&
            !restPath.startsWith('//') &&
            !restPath.includes('://') &&
            ALLOWED_REST_PREFIXES.some((prefix) => restPath.startsWith(prefix))

          if (!isAllowed) {
            return sendJson(res, 400, { error: 'INVALID_REST_PATH' })
          }

          const headers = {
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'vedant-portfolio',
          }
          if (token) {
            headers.Authorization = `Bearer ${token}`
          }

          const upstream = await fetch(`https://api.github.com${restPath}`, { headers })
          const text = await upstream.text()
          res.statusCode = upstream.status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(text)
          return
        }

        if (pathname === '/contributions' && req.method === 'GET') {
          const username = parsed.searchParams.get('username') || ''
          if (!USERNAME_PATTERN.test(username)) {
            return sendJson(res, 400, { error: 'INVALID_USERNAME' })
          }

          const upstream = await fetch(
            `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}`,
            { headers: { 'User-Agent': 'vedant-portfolio' } },
          )
          const text = await upstream.text()
          res.statusCode = upstream.status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(text)
          return
        }

        return next()
      } catch (err) {
        return sendJson(res, 500, {
          error: 'PROXY_ERROR',
          message: err instanceof Error ? err.message : 'Unexpected server proxy error.',
        })
      }
    })

    middlewares.use('/api/coding', async (req, res, next) => {
      try {
        const parsed = new URL(req.url || '/', 'http://localhost')
        const pathname = parsed.pathname

        if (pathname === '/leetcode' && req.method === 'GET') {
          const username = parsed.searchParams.get('username') || ''
          if (!USERNAME_PATTERN.test(username)) {
            return sendJson(res, 400, { error: 'INVALID_USERNAME' })
          }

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

          const text = await upstream.text()
          res.statusCode = upstream.status
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(text)
          return
        }

        if (pathname === '/codeforces' && req.method === 'GET') {
          const handle = parsed.searchParams.get('handle') || ''
          if (!USERNAME_PATTERN.test(handle)) {
            return sendJson(res, 400, { error: 'INVALID_HANDLE' })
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

          return sendJson(res, 200, { info, rating, status })
        }

        return next()
      } catch (err) {
        return sendJson(res, 500, {
          error: 'CODING_PROXY_ERROR',
          message: err instanceof Error ? err.message : 'Unexpected coding proxy error.',
        })
      }
    })
  }

  return {
    name: 'portfolio-api-proxy',
    configureServer(server) {
      attachMiddleware(server.middlewares)
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const githubToken = env.GITHUB_TOKEN || process.env.GITHUB_TOKEN || ''

  return {
    plugins: [react(), apiProxyPlugin(githubToken)],
  }
})
