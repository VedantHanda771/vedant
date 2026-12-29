export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' })
  }

  const token = process.env.GITHUB_TOKEN || ''
  if (!token) {
    return res.status(501).json({
      error: 'GITHUB_TOKEN_NOT_CONFIGURED',
      message: 'Set GITHUB_TOKEN in Vercel Environment Variables to enable GraphQL.',
    })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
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
    const data = await upstream.json()
    return res.status(upstream.status).json(data)
  } catch (err) {
    return res.status(500).json({
      error: 'GRAPHQL_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected GraphQL proxy error.',
    })
  }
}
