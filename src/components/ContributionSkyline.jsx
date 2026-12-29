
import { useMemo } from 'react'

const COLORS = [
  '#161b22',
  '#0e4429',
  '#006d32',
  '#26a641',
  '#39d353',
]

function getLevel(day, maxCount) {
  if (!day.count) return 0
  if (day.level != null) return Math.min(4, Math.max(1, day.level))

  const ratio = day.count / Math.max(maxCount, 1)
  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3
  return 4
}

function buildWeeks(days) {
  if (!days?.length) return []

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  const firstDate = new Date(`${sorted[0].date}T00:00:00Z`)
  const startOffset = firstDate.getUTCDay()

  const padded = [
    ...Array.from({ length: startOffset }, () => null),
    ...sorted,
  ]

  while (padded.length % 7 !== 0) padded.push(null)

  const weeks = []
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7))
  }

  return weeks
}

function Tower({ day, maxCount }) {
  if (!day) {
    return <div className="skyline-empty" />
  }

  const level = getLevel(day, maxCount)
  const height = day.count === 0
    ? 3
    : 9 + Math.min(48, Math.log2(day.count + 1) * 10)

  const color = COLORS[level]
  const date = new Date(`${day.date}T00:00:00Z`)
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

  return (
    <div
      className="skyline-tower-wrap"
      title={`${day.count} contributions on ${formattedDate}`}
    >
      <div
        className="skyline-tower"
        style={{
          height: `${height}px`,
          '--tower-color': color,
        }}
      >
        <span className="skyline-face skyline-front" />
        <span className="skyline-face skyline-side" />
        <span className="skyline-face skyline-top" />
      </div>
    </div>
  )
}

export default function ContributionSkyline({
  days = [],
  title = 'Contribution Skyline',
  showStats = true,
  showLegend = true,
}) {
  const weeks = useMemo(() => buildWeeks(days), [days])

  const maxCount = useMemo(
    () => Math.max(...days.map((day) => day.count || 0), 1),
    [days],
  )

  const total = useMemo(
    () => days.reduce((sum, day) => sum + (day.count || 0), 0),
    [days],
  )

  const activeDays = useMemo(
    () => days.filter((day) => day.count > 0).length,
    [days],
  )

  if (!days.length) {
    return (
      <section className="skyline-panel">
        <h2 className="skyline-title">{title}</h2>
        <p className="skyline-muted">No contribution data available.</p>
      </section>
    )
  }

  return (
    <section className="skyline-panel">
      <div className="skyline-header">
        <div>
          <span className="skyline-eyebrow">GITHUB ACTIVITY</span>
          <h2 className="skyline-title">{title}</h2>
        </div>
        <span className="skyline-live">LIVE DATA</span>
      </div>

      {showStats && (
        <div className="skyline-stats">
          <div>
            <strong>{total.toLocaleString()}</strong>
            <span>Contributions</span>
          </div>
          <div>
            <strong>{activeDays}</strong>
            <span>Active days</span>
          </div>
          <div>
            <strong>{days.length}</strong>
            <span>Days tracked</span>
          </div>
        </div>
      )}

      <div className="skyline-scroller">
        <div className="skyline-scene">
          <div className="skyline-grid">
            {weeks.map((week, weekIndex) => (
              <div className="skyline-week" key={weekIndex}>
                {week.map((day, dayIndex) => (
                  <Tower
                    key={day?.date || `empty-${weekIndex}-${dayIndex}`}
                    day={day}
                    maxCount={maxCount}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {showLegend && (
        <div className="skyline-footer">
          <span>Less</span>
          {COLORS.map((color, index) => (
            <span
              key={index}
              className="skyline-legend-cell"
              style={{ backgroundColor: color }}
            />
          ))}
          <span>More</span>
        </div>
      )}

      <style>{`
        .skyline-panel {
          width: 100%;
          box-sizing: border-box;
          overflow: hidden;
          padding: 22px;
          border: 1px solid var(--border, #30363d);
          border-radius: 12px;
          background: var(--panel, #0d1117);
        }

        .skyline-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .skyline-eyebrow {
          color: var(--dim, #8b949e);
          font: 10px 'Space Mono', monospace;
          letter-spacing: .12em;
        }

        .skyline-title {
          margin: 5px 0 0;
          color: var(--text, #e6edf3);
          font-size: 18px;
          font-weight: 600;
        }

        .skyline-live {
          padding: 5px 8px;
          border: 1px solid #238636;
          border-radius: 5px;
          color: #3fb950;
          font: 9px 'Space Mono', monospace;
          letter-spacing: .08em;
        }

        .skyline-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 26px;
          margin-bottom: 12px;
        }

        .skyline-stats div {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .skyline-stats strong {
          color: var(--text, #e6edf3);
          font-size: 21px;
          font-weight: 600;
        }

        .skyline-stats span {
          color: var(--dim, #8b949e);
          font: 10px 'Space Mono', monospace;
        }

        .skyline-scroller {
          width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          padding: 22px 12px 36px;
          scrollbar-width: thin;
        }

        .skyline-scene {
          display: flex;
          justify-content: center;
          min-width: max-content;
          padding: 18px 24px 26px;
          perspective: 850px;
        }

        .skyline-grid {
          display: flex;
          gap: 7px;
          transform: rotateX(52deg) rotateZ(-35deg);
          transform-style: preserve-3d;
        }

        .skyline-week {
          display: flex;
          flex-direction: column;
          gap: 7px;
          transform-style: preserve-3d;
        }

        .skyline-tower-wrap,
        .skyline-empty {
          width: 13px;
          height: 13px;
          flex: 0 0 13px;
          position: relative;
        }

        .skyline-tower {
          width: 13px;
          min-height: 3px;
          position: absolute;
          bottom: 0;
          left: 0;
          transform-style: preserve-3d;
          transition: filter .18s ease, transform .18s ease;
        }

        .skyline-tower-wrap:hover .skyline-tower {
          filter: brightness(1.5);
          transform: translateZ(5px);
        }

        .skyline-face {
          position: absolute;
          display: block;
          background: var(--tower-color);
        }

        .skyline-front {
          inset: 0;
          transform: translateZ(5px);
          border: 1px solid rgba(255,255,255,.06);
        }

        .skyline-side {
          top: 0;
          right: -5px;
          width: 5px;
          height: 100%;
          filter: brightness(.62);
          transform: rotateY(90deg);
          transform-origin: left center;
        }

        .skyline-top {
          top: -5px;
          left: 0;
          width: 13px;
          height: 5px;
          filter: brightness(1.35);
          transform: rotateX(90deg);
          transform-origin: bottom center;
        }

        .skyline-empty {
          opacity: 0;
        }

        .skyline-footer {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 5px;
          color: var(--dim, #8b949e);
          font: 10px 'Space Mono', monospace;
        }

        .skyline-legend-cell {
          width: 10px;
          height: 10px;
          border-radius: 2px;
        }

        .skyline-muted {
          color: var(--dim, #8b949e);
          font-size: 12px;
        }

        @media (max-width: 600px) {
          .skyline-panel {
            padding: 15px;
          }

          .skyline-scene {
            justify-content: flex-start;
          }

          .skyline-stats {
            gap: 16px;
          }
        }
      `}</style>
    </section>
  )
}
