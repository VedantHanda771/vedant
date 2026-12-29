const USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9_-]{0,37}[a-zA-Z0-9])?$/

export default async function handler(req, res) {
  const username = String(req.query?.username || '')
  if (!USERNAME_PATTERN.test(username)) {
    return res.status(400).json({ error: 'INVALID_USERNAME' })
  }

  try {
    const upstream = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}`,
      { headers: { 'User-Agent': 'vedant-portfolio' } },
    )
    const data = await upstream.json()
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    return res.status(upstream.status).json(data)
  } catch (err) {
    return res.status(500).json({
      error: 'CONTRIBUTIONS_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected contributions proxy error.',
    })
  }
}
