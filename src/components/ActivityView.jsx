import { useCallback, useEffect, useMemo, useState } from 'react'

import { motion } from 'framer-motion'
import { ArrowUpRight, RefreshCw } from 'lucide-react'
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { PROFILE } from '../data/profile'
import { fetchCodingStats } from '../services/codingApi'
import { fetchGitHubDashboard } from '../services/githubApi'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['', 'Mon', '', 'Wed', '', 'Fri', '']

function parseUtcDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function fmtDate(str, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!str) return '—'
  return parseUtcDate(str.slice(0, 10)).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })
}

function buildWeeks(days) {
  if (!days.length) return { weeks: [], markers: [] }
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  const padStart = parseUtcDate(sorted[0].date).getUTCDay()
  const padded = [...Array.from({ length: padStart }, () => null), ...sorted]
  while (padded.length % 7 !== 0) padded.push(null)

  const weeks = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))

  const markers = []
  let lastMonth = -1
  weeks.forEach((week, i) => {
    const first = week.find(Boolean)
    if (!first) return
    const m = parseUtcDate(first.date).getUTCMonth()
    if (m !== lastMonth) {
      if (!markers.length || i - markers[markers.length - 1].i >= 2) {
        markers.push({ i, label: MONTHS[m] })
      }
      lastMonth = m
    }
  })

  return { weeks, markers }
}

function CustomAxisTick({ payload, x, y, cx, cy, textAnchor }) {
  const words = String(payload?.value || '').split(' ')
  const dy = y < cy ? -6 : y > cy ? 14 : words.length > 1 ? -2 : 4
  const dx = x < cx ? -4 : x > cx ? 4 : 0
  return (
    <text
      x={x + dx}
      y={y + dy}
      textAnchor={textAnchor}
      fill="var(--text)"
      fontSize={10}
      fontFamily="Space Mono, monospace"
      letterSpacing="0.06em"
    >
      {words.map((word, idx) => (
        <tspan key={idx} x={x + dx} dy={idx === 0 ? 0 : 12}>
          {word}
        </tspan>
      ))}
    </text>
  )
}

function RadarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div
      style={{
        background: 'var(--text)',
        color: 'var(--bg)',
        padding: '6px 10px',
        borderRadius: 4,
        fontFamily: 'Space Mono, monospace',
        fontSize: 10,
      }}
    >
      <div>{item.subject}</div>
      <div>
        {item.count.toLocaleString()} ({item.percentage}%)
      </div>
    </div>
  )
}

export default function ActivityView() {
  const [data, setData] = useState(null)
  const [coding, setCoding] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [period, setPeriod] = useState(() => String(new Date().getFullYear()))
  const [showAllPrs, setShowAllPrs] = useState(false)
  const [tip, setTip] = useState(null)

  const sync = useCallback(async ({ forceRefresh = false } = {}) => {
    if (forceRefresh) setRefreshing(true)
    setError(null)
    try {
      const [res, codingRes] = await Promise.all([
        fetchGitHubDashboard(PROFILE.username, { forceRefresh }),
        fetchCodingStats(
          { leetcodeUsername: 'anonymus771', codeforcesHandle: 'vedanthanda' },
          { forceRefresh },
        ).catch(() => null),
      ])
      setData(res)
      if (codingRes) setCoding(codingRes)
      const years = res.contributions?.years || []
      setPeriod((curr) => (curr === '3m' || years.includes(curr) ? curr : years[0] || '3m'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach GitHub right now.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetchGitHubDashboard(PROFILE.username),
      fetchCodingStats({ leetcodeUsername: 'anonymus771', codeforcesHandle: 'vedanthanda' }).catch(
        () => null,
      ),
    ])
      .then(([res, codingRes]) => {
        if (cancelled) return
        setData(res)
        if (codingRes) setCoding(codingRes)
        const years = res.contributions?.years || []
        setPeriod('3m')
        // setPeriod((curr) => (curr === '3m' || years.includes(curr) ? curr : years[0] || '3m'))
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load GitHub data.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    // Re-sync automatically when returning to the tab (respects 10-min cache)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sync({ forceRefresh: false })
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [sync])

  const allDays = useMemo(() => data?.contributions?.all || [], [data])
  const years = useMemo(() => data?.contributions?.years || [], [data])

  const visibleDays = useMemo(() => {
    if (!allDays.length) return []
    if (period === '3m') {
      const todayIso = (data?.fetchedAt || allDays[allDays.length - 1].date).slice(0, 10)
      const eligible = allDays.filter((d) => d.date <= todayIso)
      if (!eligible.length) return []
      const anchor = parseUtcDate(eligible[eligible.length - 1].date)
      const cutoff = new Date(anchor.getTime())
      cutoff.setUTCDate(cutoff.getUTCDate() - 90)
      const cutoffIso = cutoff.toISOString().slice(0, 10)
      return eligible.filter((d) => d.date >= cutoffIso)
    }
    return allDays.filter((d) => d.date.startsWith(`${period}-`))
  }, [allDays, data?.fetchedAt, period])

  const { weeks, markers } = useMemo(() => buildWeeks(visibleDays), [visibleDays])

  const heatTotal = useMemo(
    () => visibleDays.reduce((sum, d) => sum + d.count, 0),
    [visibleDays],
  )

  const activeActivity = useMemo(() => {
    if (!data) return null
    if (data.activityByYear && period !== '3m' && data.activityByYear[period]) {
      return data.activityByYear[period]
    }
    return data.activity
  }, [data, period])

  const activityItems = useMemo(() => {
    const commits = activeActivity?.commits ?? 0
    const prs = activeActivity?.pullRequests ?? 0
    const issues = activeActivity?.issues ?? 0
    const reviews = activeActivity?.codeReviews ?? 0
    const total = commits + prs + issues + reviews
    const raw = [
      { key: 'commits', label: 'Commits', count: commits, color: 'var(--heat-3)' },
      { key: 'prs', label: 'Pull Requests', count: prs, color: 'var(--text)' },
      { key: 'issues', label: 'Issues', count: issues, color: 'var(--accent)' },
      { key: 'reviews', label: 'Code Reviews', count: reviews, color: 'var(--dim)' },
    ]
    const maxLog = Math.log10(Math.max(...raw.map((r) => r.count), 1) + 1)
    return raw.map((item) => ({
      ...item,
      subject: item.label,
      percentage: total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0,
      value: item.count > 0 && maxLog > 0 ? Math.max(16, Math.round((Math.log10(item.count + 1) / maxLog) * 100)) : 0,
    }))
  }, [activeActivity])

  const prs = data?.pullRequests?.items || []
  const shownPrs = showAllPrs ? prs : prs.slice(0, 4)
  const repos = data?.repoStats

  return (
    <main className="page-view page-scroll">
      <div className="activity-container">
        <div className="activity-head">
          <div>
            <span className="entry-meta">Live from GitHub · @{PROFILE.username}</span>
            <h1 className="subpage-heading" style={{ marginTop: 4 }}>
              GitHub Activity
            </h1>
          </div>

          <div className="activity-head-right">
            {data?.fetchedAt && (
              <span className="entry-meta">
                {data.fromCache ? 'Cached · ' : 'Synced '}
                {new Date(data.fetchedAt).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            <button
              type="button"
              id="activity-refresh-btn"
              className="btn-minimal"
              onClick={() => sync({ forceRefresh: true })}
              disabled={loading || refreshing}
            >
              <RefreshCw size={11} strokeWidth={1.8} className={refreshing ? 'spin' : ''} aria-hidden="true" />
              {refreshing ? 'Syncing' : 'Refresh'}
            </button>
          </div>
        </div>

        {data?.warnings?.length > 0 && (
          <div className="notice-line" role="status">
            {data.warnings.join(' · ')}
          </div>
        )}

        {loading && !data ? (
          <div className="panel-block" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="skeleton-line" style={{ width: '40%' }} />
            <div className="skeleton-line" style={{ height: 120, width: '100%' }} />
            <div className="skeleton-line" style={{ width: '60%' }} />
          </div>
        ) : error && !data ? (
          <div className="panel-block">
            <p className="entry-desc">{error}</p>
            <button
              type="button"
              className="btn-minimal"
              style={{ marginTop: 14 }}
              onClick={() => sync({ forceRefresh: true })}
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <>
            <div className="kpi-strip">
              <div className="kpi-cell">
                <span className="kpi-label">Public Repos</span>
                <span className="kpi-value">{repos?.totalRepos ?? 0}</span>
                <span className="kpi-note">published on GitHub</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Stars</span>
                <span className="kpi-value">{repos?.totalStars ?? 0}</span>
                <span className="kpi-note">total stargazers</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Forks</span>
                <span className="kpi-value">{repos?.totalForks ?? 0}</span>
                <span className="kpi-note">community copies</span>
              </div>
              <div className="kpi-cell">
                <span className="kpi-label">Contributions</span>
                <span className="kpi-value">{heatTotal}</span>
                <span className="kpi-note">{period === '3m' ? 'last 3 months' : `in ${period}`}</span>
              </div>
            </div>

<motion.section
  layout
  className={`panel-block contribution-panel ${
    period === '3m' ? 'is-compact' : 'is-full'
  }`}
  style={{
  width: period === '3m' ? 'fit-content' : '100%',
  maxWidth: '100%',
  '--cell': period === '3m' ? '18px' : '12px',
  '--gap': period === '3m' ? '5px' : '4px',
  '--week-count': weeks.length,
  marginInline: 'auto',
}}
  transition={{
    layout: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  }}
>          <div className="panel-top">
                <h2 className="panel-title">Contribution Calendar</h2>
                <div className="period-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    id="act-period-3m"
                    aria-selected={period === '3m'}
                    className={`period-tab ${period === '3m' ? 'is-active' : ''}`}
                    onClick={() => setPeriod('3m')}
                  >
                    Last 3M
                  </button>
                  {years.map((y) => (
                    <button
                      key={y}
                      type="button"
                      role="tab"
                      id={`act-period-${y}`}
                      aria-selected={period === y}
                      className={`period-tab ${period === y ? 'is-active' : ''}`}
                      onClick={() => setPeriod(y)}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div className="heatmap-scroll">
                <div className="heatmap-grid-wrap" onMouseLeave={() => setTip(null)}>
                  <div
                    className="heatmap-months"
                    style={{
  gridTemplateColumns:
    period === '3m'
      ? `repeat(${weeks.length}, var(--cell))`
      : `repeat(${weeks.length}, minmax(0, 1fr))`,
  gap: 'var(--gap)',
}}
                  >
                    {weeks.map((_, idx) => {
                      const hit = markers.find((m) => m.i === idx)
                      return <span key={idx}>{hit ? hit.label : ''}</span>
                    })}
                  </div>
                  <div className="heatmap-row-main">
                    <div className="heatmap-days-label" aria-hidden="true">
                      {WEEKDAYS.map((w, i) => <span key={i}>{w}</span>)}
                    </div>
                    <div className="heatmap-columns">
                      {weeks.map((week, wi) => (
                        <div key={wi} className="heatmap-week-col">
                          {week.map((day, di) =>
                            day ? (
                              <button
                                key={day.date}
                                type="button"
                                className={`heat-cell lvl-${Math.min(day.level || 0, 4)}`}
                                aria-label={`${day.count} contributions on ${fmtDate(day.date)}`}
                                onMouseEnter={(e) => {
                                  const r = e.currentTarget.getBoundingClientRect()
                                  setTip({ x: r.left + r.width / 2, y: r.top, count: day.count, date: fmtDate(day.date) })
                                }}
                              />
                            ) : (
                              <span key={di} className="heat-cell is-blank" />
                            ),
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="heatmap-foot">
                <span>
                  {heatTotal.toLocaleString()} {heatTotal === 1 ? 'contribution' : 'contributions'} ·{' '}
                  {period === '3m' ? 'rolling 90 days' : period}
                </span>
                <div className="heat-legend" aria-label="Activity scale from less to more">
                  <span>Less</span>
                  {[0, 1, 2, 3, 4].map((l) => (
                    <span key={l} className={`heat-swatch lvl-${l}`} aria-hidden="true" />
                  ))}
                  <span>More</span>
                </div>
              </div>
            </motion.section>

            <section className="panel-block">
              <div className="panel-top">
                <h2 className="panel-title">Activity Distribution</h2>
                <span className="entry-meta">
                  {data.source === 'graphql' ? 'GitHub GraphQL' : 'GitHub Public Search API'}
                </span>
              </div>

              <div className="activity-split">
                <div className="radar-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      cx="50%"
                      cy="50%"
                      outerRadius="58%"
                      margin={{ top: 22, right: 32, bottom: 22, left: 32 }}
                      data={activityItems}
                    >
                      <PolarGrid stroke="var(--border)" strokeDasharray="2 4" />
                      <PolarAngleAxis dataKey="subject" tick={CustomAxisTick} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Tooltip content={<RadarTooltip />} />
                      <Radar
                        dataKey="value"
                        stroke="var(--text)"
                        strokeWidth={1.6}
                        fill="var(--heat-3)"
                        fillOpacity={0.28}
                        dot={{ r: 3.5, fill: 'var(--heat-4)', stroke: 'var(--bg)', strokeWidth: 1.5 }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>

                <div className="meter-list">
                  {activityItems.map((item) => (
                    <div key={item.key}>
                      <div className="meter-row-top">
                        <span className="meter-label">{item.label}</span>
                        <span className="meter-val">
                          {item.count.toLocaleString()} <span style={{ color: 'var(--dimmer)' }}>({item.percentage.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div className="meter-track">
                        <div
                          className="meter-bar"
                          style={{
                            width: `${item.count > 0 ? Math.max(item.percentage, 1.5) : 0}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="panel-block">
              <div className="panel-top">
                <h2 className="panel-title">Latest Public Pull Requests ({prs.length})</h2>
                {prs.length > 4 && (
                  <button
                    type="button"
                    id="act-pr-toggle"
                    className="period-tab"
                    onClick={() => setShowAllPrs((prev) => !prev)}
                  >
                    {showAllPrs ? 'Show Less' : `Show All (${prs.length})`}
                  </button>
                )}
              </div>

              <div className="pr-list">
                {shownPrs.map((pr) => (
                  <a
                    key={pr.id}
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="pr-item"
                  >
                    <span className="pr-repo">{pr.repoName}</span>
                    <span className="pr-title">{pr.title}</span>
                    <span className={`pr-badge pr-badge--${pr.state}`}>{pr.state}</span>
                    <span className="pr-date" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {fmtDate(pr.mergedAt || pr.closedAt || pr.createdAt)}
                      <ArrowUpRight size={11} strokeWidth={1.6} aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </section>

            {repos?.languages?.length > 0 && (
              <section className="panel-block">
                <div className="panel-top">
                  <h2 className="panel-title">Languages</h2>
                  <span className="entry-meta">Primary repository languages</span>
                </div>
                <div className="lang-bar">
                  {repos.languages.map((l) => (
                    <span
                      key={l.name}
                      style={{ width: `${Math.max(l.percentage, 1)}%`, backgroundColor: l.color }}
                      title={`${l.name}: ${l.count} (${l.percentage}%)`}
                    />
                  ))}
                </div>
                <div className="lang-grid">
                  {repos.languages.map((l) => (
                    <div key={l.name} className="lang-item">
                      <span className="lang-name">
                        <span className="lang-dot" style={{ backgroundColor: l.color }} />
                        {l.name}
                      </span>
                      <span className="lang-meta">{l.percentage.toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {(coding?.leetcode || coding?.codeforces) && (
              <section aria-label="Competitive programming statistics">
                <div className="coding-grid">
                  {coding.leetcode && (
                    <div className="coding-card">
                      <div className="coding-card-head">
                        <h2 className="panel-title">LeetCode · @{coding.leetcode.username}</h2>
                        <a
                          href={coding.leetcode.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="work-link"
                        >
                          Profile <ArrowUpRight size={10} strokeWidth={1.7} aria-hidden="true" />
                        </a>
                      </div>

                      <div className="coding-card-hero">
                        <div>
                          <div className="coding-big-num">{coding.leetcode.totalSolved}</div>
                          <div className="kpi-note" style={{ marginTop: 4 }}>problems solved</div>
                        </div>
                        {coding.leetcode.contestRating && (
                          <div style={{ textAlign: 'right' }}>
                            <div className="coding-stat-val">{coding.leetcode.contestRating}</div>
                            <div className="kpi-note">
                              contest rating
                              {coding.leetcode.topPercentage ? ` · top ${coding.leetcode.topPercentage}%` : ''}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="difficulty-bar" role="img" aria-label="LeetCode difficulty distribution">
                        <span
                          style={{
                            width: `${(coding.leetcode.easy / Math.max(coding.leetcode.totalSolved, 1)) * 100}%`,
                            backgroundColor: 'var(--heat-2)',
                          }}
                          title={`Easy: ${coding.leetcode.easy}`}
                        />
                        <span
                          style={{
                            width: `${(coding.leetcode.medium / Math.max(coding.leetcode.totalSolved, 1)) * 100}%`,
                            backgroundColor: 'var(--heat-3)',
                          }}
                          title={`Medium: ${coding.leetcode.medium}`}
                        />
                        <span
                          style={{
                            width: `${(coding.leetcode.hard / Math.max(coding.leetcode.totalSolved, 1)) * 100}%`,
                            backgroundColor: 'var(--text)',
                          }}
                          title={`Hard: ${coding.leetcode.hard}`}
                        />
                      </div>

                      <div className="coding-meta-grid">
                        <div className="coding-stat-box">
                          <span className="kpi-label">Easy</span>
                          <span className="coding-stat-val">{coding.leetcode.easy}</span>
                        </div>
                        <div className="coding-stat-box">
                          <span className="kpi-label">Medium</span>
                          <span className="coding-stat-val">{coding.leetcode.medium}</span>
                        </div>
                        <div className="coding-stat-box">
                          <span className="kpi-label">Hard</span>
                          <span className="coding-stat-val">{coding.leetcode.hard}</span>
                        </div>
                      </div>

                      {coding.leetcode.badges?.length > 0 && (
                        <div className="tag-row">
                          {coding.leetcode.badges.map((badge) => (
                            <span key={badge} className="tag-chip">
                              {badge}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {coding.codeforces && (
                    <div className="coding-card">
                      <div className="coding-card-head">
                        <h2 className="panel-title">Codeforces · @{coding.codeforces.handle}</h2>
                        <a
                          href={coding.codeforces.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="work-link"
                        >
                          Profile <ArrowUpRight size={10} strokeWidth={1.7} aria-hidden="true" />
                        </a>
                      </div>

                      <div className="coding-card-hero">
                        <div>
                          <div className="coding-big-num">{coding.codeforces.rating}</div>
                          <div className="kpi-note" style={{ marginTop: 4 }}>
                            current rating · {coding.codeforces.rank}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="coding-stat-val">{coding.codeforces.maxRating}</div>
                          <div className="kpi-note">peak ({coding.codeforces.maxRank})</div>
                        </div>
                      </div>

                      <div className="coding-meta-grid">
                        <div className="coding-stat-box">
                          <span className="kpi-label">Solved</span>
                          <span className="coding-stat-val">{coding.codeforces.solved}</span>
                        </div>
                        <div className="coding-stat-box">
                          <span className="kpi-label">Contests</span>
                          <span className="coding-stat-val">{coding.codeforces.contests}</span>
                        </div>
                        <div className="coding-stat-box">
                          <span className="kpi-label">Rank</span>
                          <span className="coding-stat-val" style={{ textTransform: 'capitalize' }}>
                            {coding.codeforces.rank}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        ) : null}
      </div>

      {tip && (
        <div className="floating-tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
          {tip.count} {tip.count === 1 ? 'contribution' : 'contributions'} · {tip.date}
        </div>
      )}
    </main>
  )
}
