const HANDLE_PATTERN = /^[a-zA-Z0-9_-]{1,38}$/

export default async function handler(req, res) {
  const handle = String(req.query?.handle || '')
  if (!HANDLE_PATTERN.test(handle)) {
    return res.status(400).json({ error: 'INVALID_HANDLE' })
  }

  try {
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

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    return res.status(200).json({ info, rating, status })
  } catch (err) {
    return res.status(500).json({
      error: 'CODEFORCES_PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unexpected Codeforces proxy error.',
    })
  }
}
