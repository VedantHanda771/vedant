import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { PROFILE } from '../data/profile'

function formatIstTime() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PROFILE.timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date())
}

export default function HomeView({ onNavigate, activeTheme }) {
  const [time, setTime] = useState(() => formatIstTime())

  useEffect(() => {
    const id = setInterval(() => {
      setTime(formatIstTime())
    }, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <main className="page-view home-poster">
      <div>
        <div className="info-strip">
          <div className="info-col">
            <span className="info-label">{PROFILE.city}</span>
            <span className="info-clock" aria-label={`Local time in Chandigarh: ${time}`}>
              {time}
            </span>
          </div>

          <div className="info-col">
            <span className="info-primary">{PROFILE.fullName}</span>
            <span className="info-muted">{PROFILE.role}</span>
          </div>

          <div className="info-col">
            <span className="info-primary">{PROFILE.focusTitle}</span>
            <span className="info-muted">{PROFILE.focusCopy}</span>
          </div>

          <div className="info-col">
            <span className="info-label">{PROFILE.statusLabel}</span>
            <span className="info-primary">{PROFILE.statusValue}</span>
          </div>
        </div>

        <div className="home-quick-actions">
          <button
            type="button"
            className="inline-cta"
            onClick={() => onNavigate('work')}
          >
            Selected Work <ArrowRight size={12} strokeWidth={1.7} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="inline-cta"
            onClick={() => onNavigate('activity')}
          >
            Live GitHub <ArrowRight size={12} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
      </div>

      <footer className="hero-footer">
        <h1 className="hero-wordmark">
          <span className="hero-line">
            <span className="hero-line-inner">{PROFILE.firstName.toUpperCase()}</span>
          </span>
          <span className="hero-line hero-line--second">
            <span className="hero-line-inner">{PROFILE.lastName.toUpperCase()}</span>
          </span>
        </h1>
        {activeTheme === 'paper' && (
          <p className="paper-note">— &ldquo;{PROFILE.quote}&rdquo;</p>
        )}
      </footer>
    </main>
  )
}
