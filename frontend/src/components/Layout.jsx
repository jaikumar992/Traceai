import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { Search, FilePlus, List, Map, Home, Sun, Moon, Video } from 'lucide-react'
import { useState, useEffect } from 'react'
import { getStats } from '../utils/api'

const nav = [
  { to: '/',         label: 'Dashboard',      icon: Home     },
  { to: '/report',   label: 'Report Missing', icon: FilePlus },
  { to: '/scan',     label: 'AI Scan',        icon: Search   },
  { to: '/livescan', label: 'CCTV Scan',      icon: Video    },
  { to: '/cases',    label: 'All Cases',      icon: List     },
  { to: '/map',      label: 'Map View',       icon: Map      },
]

const pageTitles = {
  '/': 'Dashboard', '/report': 'Report Missing Person',
  '/scan': 'AI Scan', '/livescan': 'CCTV Live Scan',
  '/cases': 'All Cases', '/map': 'Map View',
}

const darkVars = `:root{--bg:#0f0f0f;--bg2:#141414;--surface:#1a1a1a;--card:#1e1e1e;--card2:#252525;--border:#2a2a2a;--border2:#333;--border3:#444;--blue:#4da3ff;--blue2:#3d8fe8;--blue-bg:rgba(77,163,255,0.1);--red:#ff6b6b;--red-bg:rgba(255,107,107,0.1);--green:#69db7c;--green2:#51cf66;--green-bg:rgba(81,207,102,0.1);--orange:#ffa94d;--orange-bg:rgba(255,169,77,0.1);--yellow:#ffd43b;--text:#e8e8e8;--text2:#c0c0c0;--text3:#909090;--muted:#606060;--muted2:#505050;--cyan:#4da3ff;--font:'DM Sans',sans-serif;--title:'DM Sans',sans-serif;--mono:'IBM Plex Mono',monospace;--shadow-sm:0 1px 3px rgba(0,0,0,.4);--shadow-md:0 2px 8px rgba(0,0,0,.5);}`
const lightVars = `:root{--bg:#f8f9fa;--bg2:#fff;--surface:#fff;--card:#fff;--card2:#f1f3f4;--border:#e8eaed;--border2:#dadce0;--border3:#bdc1c6;--blue:#1a73e8;--blue2:#1557b0;--blue-bg:#e8f0fe;--red:#ea4335;--red-bg:#fce8e6;--green:#137333;--green2:#34a853;--green-bg:#e6f4ea;--orange:#e37400;--orange-bg:#fef7e0;--yellow:#fbbc04;--text:#202124;--text2:#3c4043;--text3:#5f6368;--muted:#80868b;--muted2:#9aa0a6;--cyan:#1a73e8;--font:'DM Sans',sans-serif;--title:'DM Sans',sans-serif;--mono:'IBM Plex Mono',monospace;--shadow-sm:0 1px 2px rgba(60,64,67,.10),0 1px 3px rgba(60,64,67,.08);--shadow-md:0 1px 3px rgba(60,64,67,.12),0 2px 8px rgba(60,64,67,.10);}`

export default function Layout() {
  const [stats, setStats] = useState(null)
  const [dark, setDark]   = useState(() => localStorage.getItem('traceai-theme') === 'dark')
  const location = useLocation()
  const pageTitle = pageTitles[location.pathname] || 'TraceAI'

  useEffect(() => {
    let el = document.getElementById('traceai-theme-vars')
    if (!el) { el = document.createElement('style'); el.id = 'traceai-theme-vars'; document.head.appendChild(el) }
    el.textContent = dark ? darkVars : lightVars
    localStorage.setItem('traceai-theme', dark ? 'dark' : 'light')
    document.body.style.background = dark ? '#0f0f0f' : '#f8f9fa'
  }, [dark])

  useEffect(() => { getStats().then(r => setStats(r.data)).catch(() => {}) }, [])

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)' }}>

      {/* Sidebar */}
      <aside style={{ width: 240, background: 'var(--surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', flexShrink: 0 }}>

        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 18 }}>🔍</span>
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                <span style={{ color: '#4285f4' }}>T</span><span style={{ color: '#ea4335' }}>r</span>
                <span style={{ color: '#fbbc04' }}>a</span><span style={{ color: '#4285f4' }}>c</span>
                <span style={{ color: '#34a853' }}>e</span><span style={{ color: '#ea4335' }}>AI</span>
              </div>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>Missing Finder</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: '10px 0', flex: 1 }}>
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '10px 16px 10px 20px', margin: '1px 8px 1px 0',
              borderRadius: '0 24px 24px 0', textDecoration: 'none',
              fontWeight: isActive ? 600 : 500, fontSize: 14,
              color: isActive ? 'var(--blue)' : 'var(--text2)',
              background: isActive ? 'var(--blue-bg)' : 'transparent',
              transition: 'all .15s',
            })}>
              <Icon size={17} /> {label}
            </NavLink>
          ))}
        </nav>

        {/* Stats */}
        {stats && (
          <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              {[
                { label: 'Missing', val: stats.currently_missing, color: 'var(--red)'    },
                { label: 'Found',   val: stats.found,             color: 'var(--green2)' },
                { label: 'Total',   val: stats.total_reported,    color: 'var(--blue)'   },
                { label: 'Scans',   val: stats.total_scans,       color: 'var(--text3)'  },
              ].map(s => (
                <div key={s.label} style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 17, fontWeight: 700, color: s.color }}>{s.val}</div>
                  <div style={{ fontSize: 10, color: 'var(--muted)' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* System Online */}
        <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="live-dot" />
            <span style={{ fontSize: 11, color: 'var(--green2)' }}>System Online</span>
          </div>
        </div>
      </aside>

      {/* Right side */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

        {/* Header with theme toggle */}
        <header style={{ height: 52, background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', position: 'sticky', top: 0, zIndex: 100 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)' }}>{pageTitle}</span>
          <button onClick={() => setDark(d => !d)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 16px', borderRadius: 20, border: `1.5px solid ${dark ? '#555' : '#dadce0'}`, background: dark ? '#2a2a2a' : '#f1f3f4', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: dark ? '#ffd43b' : '#5f6368' }}>
            {dark ? <><Sun size={14} color="#ffd43b" />&nbsp;Light Mode</> : <><Moon size={14} color="#5f6368" />&nbsp;Dark Mode</>}
          </button>
        </header>

        <main style={{ flex: 1, padding: '32px 40px', overflowY: 'auto', background: 'var(--bg)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}