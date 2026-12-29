import { useEffect, useState } from 'react'
import AboutView from './components/AboutView'
import ActivityView from './components/ActivityView'
import Header from './components/Header'
import HomeView from './components/HomeView'
import ThemeSwitcher from './components/ThemeSwitcher'
import WorkView from './components/WorkView'
import { THEMES } from './data/profile'

const VALID_ROUTES = ['home', 'work', 'activity', 'about']
const THEME_STORAGE_KEY = 'vedant_portfolio_theme'

function readInitialRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase()
  return VALID_ROUTES.includes(hash) ? hash : 'home'
}

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved && THEMES.some((t) => t.id === saved)) return saved
  } catch {
    // Ignore storage access issues
  }
  return 'monochrome'
}

export default function App() {
  const [route, setRoute] = useState(readInitialRoute)
  const [theme, setTheme] = useState(readInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage access issues
    }
  }, [theme])

  useEffect(() => {
    const onHashChange = () => setRoute(readInitialRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = (nextRoute) => {
    setRoute(nextRoute)
    window.location.hash = nextRoute === 'home' ? '' : `#/${nextRoute}`
  }

  return (
    <>
      <div className="ambient-canvas" aria-hidden="true">
        <span className="wash-blob wash-blob--one" />
        <span className="wash-blob wash-blob--two" />
        <span className="wash-blob wash-blob--three" />
      </div>

      <div className="site-shell">
        <Header route={route} onNavigate={navigate} />

        {route === 'home' && <HomeView onNavigate={navigate} activeTheme={theme} />}
        {route === 'work' && <WorkView />}
        {route === 'activity' && <ActivityView />}
        {route === 'about' && <AboutView />}
      </div>

      <ThemeSwitcher activeTheme={theme} onChange={setTheme} />
    </>
  )
}
