const ALLOWED_REST_PREFIXES = ['/users/', '/search/', '/repos/']

export default async function handler(req, res) {
  const restPath = String(req.query?.path || '')
  const isAllowed =
    restPath.startsWith('/') &&
    !restPath.startsWith('//') &&
    !restPath.includes('://') &&
    ALLOWED_REST_PREFIXES.some((prefix) => restPath.startsWith(prefix))

  if (!isAllowed) {
    return res.status(400).json({ error: 'INVALID_REST_PATH' })
  }

  try {
    const token = process.env.GITHUB_TOKEN || ''
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'vedant-portfolio',
    }
    if (token) headers.Authorization = `Bearer ${token}`

    const upstream = await fetch(`https://api.github.com${restPath}`, { headers })
    const data = await upstream.json()
    return res.status(upstream.status).json(data)
  } catch (err) {
    return res.status(500).json({
      error: 'REST_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected REST proxy error.',
    })
  }
}
