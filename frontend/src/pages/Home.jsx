import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, FilePlus, Users, Activity, AlertTriangle, CheckCircle } from 'lucide-react'
import { getStats, getAllPersons } from '../utils/api'

export default function Home() {
  const [stats, setStats]   = useState(null)
  const [recent, setRecent] = useState([])
  const nav = useNavigate()
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

  useEffect(() => {
    getStats().then(r => setStats(r.data)).catch(() => {})
    getAllPersons().then(r => setRecent(r.data.slice(0, 5))).catch(() => {})
  }, [])

  const statCards = [
    { label: 'Currently Missing', val: stats?.currently_missing ?? '—', color: 'var(--red)',    bg: 'var(--red-bg)',    icon: AlertTriangle },
    { label: 'People Found',      val: stats?.found ?? '—',             color: 'var(--green2)', bg: 'var(--green-bg)', icon: CheckCircle   },
    { label: 'Total Reported',    val: stats?.total_reported ?? '—',    color: 'var(--blue)',   bg: 'var(--blue-bg)',  icon: Users         },
    { label: 'Total AI Scans',    val: stats?.total_scans ?? '—',       color: 'var(--text3)',  bg: 'var(--card2)',    icon: Activity      },
  ]

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', marginBottom: 4, letterSpacing: '-0.5px' }}>
          Dashboard
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text3)' }}>
          AI-powered missing person identification platform
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 28 }}>
        {statCards.map((s, i) => (
          <div key={s.label} className="card animate-fade-up" style={{ padding: '20px 24px', animationDelay: `${i * 0.07}s` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <s.icon size={18} color={s.color} strokeWidth={2} />
              </div>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--muted)', letterSpacing: .5,
                background: 'var(--card2)', padding: '2px 8px', borderRadius: 10 }}>LIVE</span>
            </div>
            <div style={{ fontSize: 32, fontWeight: 700, color: s.color, marginBottom: 4, letterSpacing: '-1px' }}>{s.val}</div>
            <div style={{ fontSize: 13, color: 'var(--text3)', fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* CTA Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 32 }}>
        <button className="btn-primary animate-fade-up delay-300" style={{ padding: '18px', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 10 }} onClick={() => nav('/report')}>
          <FilePlus size={18} /> Report Missing Person
        </button>
        <button className="btn-secondary animate-fade-up delay-400" style={{ padding: '18px', fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 10 }} onClick={() => nav('/scan')}>
          <Search size={18} /> Scan with AI
        </button>
      </div>

      {/* Recent Cases */}
      <div className="animate-fade-up delay-400">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)' }}>Recent Cases</h2>
          <button onClick={() => nav('/cases')} style={{ fontSize: 13, color: 'var(--blue)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}>View all →</button>
        </div>

        {recent.length === 0 ? (
          <div className="card" style={{ padding: 48, textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>📋</div>
            <div style={{ color: 'var(--text3)', fontSize: 15 }}>No cases reported yet</div>
            <button className="btn-primary" style={{ marginTop: 16, padding: '10px 24px' }} onClick={() => nav('/report')}>Report First Case</button>
          </div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            {recent.map((p, i) => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '14px 20px',
                borderBottom: i < recent.length - 1 ? '1px solid var(--border)' : 'none',
                transition: 'background .15s',
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <img src={`${API_URL}/${p.photo_path}`} alt={p.name}
                  style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                  onError={e => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f4"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 2 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)' }}>Age {p.age} · {p.last_seen_location}</div>
                </div>
                <span style={{
                  padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                  background: p.status === 'missing' ? 'var(--red-bg)' : 'var(--green-bg)',
                  color: p.status === 'missing' ? 'var(--red)' : 'var(--green)',
                }}>
                  {p.status === 'missing' ? 'Missing' : 'Found'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}