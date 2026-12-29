import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { THEMES } from '../data/profile'

export default function ThemeSwitcher({ activeTheme, onChange }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const current = THEMES.find((t) => t.id === activeTheme) || THEMES[0]

  useEffect(() => {
    if (!open) return undefined

    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  return (
    <div className="theme-switcher" ref={containerRef}>
      {open && (
        <div className="theme-menu" role="menu" aria-label="Select visual theme">
          <div className="theme-menu-header">Atmosphere</div>
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              role="menuitemradio"
              id={`theme-opt-${theme.id}`}
              aria-checked={activeTheme === theme.id}
              className={`theme-option ${activeTheme === theme.id ? 'is-active' : ''}`}
              onClick={() => {
                onChange(theme.id)
                setOpen(false)
              }}
            >
              <span className="theme-option-left">
                <span
                  className="theme-dot"
                  style={{ backgroundColor: theme.dot }}
                  aria-hidden="true"
                />
                <span>{theme.name}</span>
                {theme.badge && <span className="theme-badge">{theme.badge}</span>}
              </span>
              {activeTheme === theme.id && <Check size={12} strokeWidth={2} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        id="theme-switcher-btn"
        className="theme-pill"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span
          className="theme-dot"
          style={{ backgroundColor: current.dot }}
          aria-hidden="true"
        />
        <span>{current.name}</span>
      </button>
    </div>
  )
}
