export default function handler(req, res) {
  const token = process.env.GITHUB_TOKEN || ''
  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({
    graphqlConfigured: Boolean(token),
    source: token ? 'graphql' : 'public',
  })
}
