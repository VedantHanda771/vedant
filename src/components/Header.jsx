
import { PROFILE } from '../data/profile'

function SocialGlyph({ id }) {
  if (id === 'linkedin') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    )
  }

  if (id === 'github') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
      </svg>
    )
  }

  if (id === 'leetcode') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l-8 8 8 8" />
        <path d="M16 7l4 4-4 4" />
        <line x1="9" y1="11" x2="17" y2="11" />
      </svg>
    )
  }

  // if (id === 'Resume') {
  //   return (
  //     <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  //       <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
  //       <path d="M14 2v6h6" />
  //       <line x1="8" y1="13" x2="16" y2="13" />
  //       <line x1="8" y1="17" x2="16" y2="17" />
  //     </svg>
  //   )
  // }

  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="10" width="4" height="10" rx="1" />
      <rect x="10" y="5" width="4" height="15" rx="1" />
      <rect x="17" y="13" width="4" height="7" rx="1" />
    </svg>
  )
}

const NAV_ITEMS = [
  { key: 'work', label: 'Work' },
  { key: 'activity', label: 'Activity' },
  { key: 'about', label: 'About' },
]

export default function Header({ route, onNavigate }) {
  return (
    <header className="site-header">
      <div className="header-left">
        <button
          type="button"
          id="nav-home"
          className="monogram-btn"
          onClick={() => onNavigate('home')}
          aria-label="Go to home"
        >
          {PROFILE.monogram}
        </button>
      </div>

      <nav className="header-nav" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            id={`nav-${item.key}`}
            className={`nav-link ${route === item.key ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.key)}
            aria-current={route === item.key ? 'page' : undefined}
          >
            {item.label}
          </button>
        ))}

        {/* Resume link */}
        <a
          href="https://drive.google.com/file/d/1ksQXFD749uUO_HHq_bZGoW-PNlpJEdKl/view"
          target="https://drive.google.com/file/d/1ksQXFD749uUO_HHq_bZGoW-PNlpJEdKl/view"
          rel="noreferrer noopener"
          className="nav-link"
          id="nav-resume"
        >
          Resume <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
         <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
         <path d="M14 2v6h6" />
         <line x1="8" y1="13" x2="16" y2="13" />
         <line x1="8" y1="17" x2="16" y2="17" />
       </svg> ↗
        </a>
      </nav>

      <div className="header-socials" aria-label="Social links">
        {PROFILE.socials.map((social) => (
          <a
            key={social.id}
            href={social.url}
            target="_blank"
            rel="noreferrer noopener"
            className="social-icon-link"
            title={`${social.label} (${social.handle})`}
            aria-label={social.label}
          >
            <SocialGlyph id={social.id} />
          </a>
        ))}
      </div>
    </header>
  )
}
