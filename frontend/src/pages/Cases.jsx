// import { useEffect, useState } from 'react'
// import { getAllPersons, updateStatus } from '../utils/api'
// import toast from 'react-hot-toast'

// export default function Cases() {
//   const [persons, setPersons] = useState([])
//   const [loading, setLoading] = useState(true)
//   const [filter, setFilter]   = useState('all')
//   const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

//   const load = () => {
//     setLoading(true)
//     getAllPersons().then(r => { setPersons(r.data); setLoading(false) }).catch(() => setLoading(false))
//   }

//   useEffect(() => { load() }, [])

//   const toggleStatus = async (id, current) => {
//     const next = current === 'missing' ? 'found' : 'missing'
//     try {
//       await updateStatus(id, next)
//       toast.success(`Marked as ${next}`)
//       load()
//     } catch { toast.error('Failed to update') }
//   }

//   const filtered = persons.filter(p => filter === 'all' || p.status === filter)

//   const filters = [
//     { key: 'all',     label: 'All',     count: persons.length },
//     { key: 'missing', label: 'Missing', count: persons.filter(p => p.status === 'missing').length },
//     { key: 'found',   label: 'Found',   count: persons.filter(p => p.status === 'found').length },
//   ]

//   return (
//     <div className="animate-fade-up">
//       {/* Header */}
//       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
//         <div>
//           <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.5px', marginBottom: 4 }}>All Cases</h1>
//           <p style={{ fontSize: 14, color: 'var(--text3)' }}>{persons.length} total records in database</p>
//         </div>
//         {/* Filter chips */}
//         <div style={{ display: 'flex', gap: 8 }}>
//           {filters.map(f => (
//             <button key={f.key} onClick={() => setFilter(f.key)} style={{
//               padding: '7px 16px', borderRadius: 20, border: '1px solid',
//               borderColor: filter === f.key ? 'var(--blue)' : 'var(--border2)',
//               background: filter === f.key ? 'var(--blue-bg)' : 'var(--surface)',
//               color: filter === f.key ? 'var(--blue)' : 'var(--text3)',
//               fontFamily: 'var(--font)', fontWeight: 500, fontSize: 13,
//               cursor: 'pointer', transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 6,
//             }}>
//               {f.label}
//               <span style={{
//                 background: filter === f.key ? 'var(--blue)' : 'var(--border2)',
//                 color: filter === f.key ? 'white' : 'var(--text3)',
//                 borderRadius: 10, padding: '0 6px', fontSize: 11, fontWeight: 600,
//               }}>{f.count}</span>
//             </button>
//           ))}
//         </div>
//       </div>

//       {loading ? (
//         <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
//           <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--blue)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
//           Loading cases...
//         </div>
//       ) : filtered.length === 0 ? (
//         <div className="card" style={{ padding: 60, textAlign: 'center' }}>
//           <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
//           <div style={{ color: 'var(--text3)', fontSize: 16, fontWeight: 500 }}>No cases found</div>
//         </div>
//       ) : (
//         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
//           {filtered.map((p, i) => (
//             <div key={p.id} className="card animate-fade-up" style={{ padding: 20, animationDelay: `${i * 0.05}s` }}>
//               <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
//                 <img src={`${API_URL}/${p.photo_path}`} alt={p.name}
//                   style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
//                   onError={e => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f4"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }} />
//                 <div style={{ flex: 1 }}>
//                   <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text)', marginBottom: 3 }}>{p.name}</div>
//                   <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>Age {p.age} · {p.gender}</div>
//                   <span style={{
//                     padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
//                     background: p.status === 'missing' ? 'var(--red-bg)' : 'var(--green-bg)',
//                     color: p.status === 'missing' ? 'var(--red)' : 'var(--green)',
//                   }}>
//                     {p.status === 'missing' ? '● Missing' : '● Found'}
//                   </span>
//                 </div>
//               </div>

//               <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 14 }}>
//                 <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 6 }}>
//                   <span>📍</span><span>{p.last_seen_location}</span>
//                 </div>
//                 <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 6 }}>
//                   <span>📅</span><span>{p.last_seen_date}</span>
//                 </div>
//                 <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 6 }}>
//                   <span>📞</span><span>{p.contact_phone}</span>
//                 </div>
//               </div>

//               <button className="btn-secondary" style={{ width: '100%', padding: '9px', fontSize: 13, borderRadius: 8 }}
//                 onClick={() => toggleStatus(p.id, p.status)}>
//                 Mark as {p.status === 'missing' ? '✅ Found' : '⚠️ Missing'}
//               </button>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   )
// }

import { useEffect, useState } from 'react'
import { getAllPersons, updateStatus } from '../utils/api'
import toast from 'react-hot-toast'

export default function Cases() {
  const [persons, setPersons] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter]   = useState('all')
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

  // ✅ Helper to show Day, Date, and Time
  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'Not recorded';
    const date = new Date(dateStr);
    return date.toLocaleString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  const load = () => {
    setLoading(true)
    getAllPersons().then(r => { setPersons(r.data); setLoading(false) }).catch(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const toggleStatus = async (id, current) => {
    const next = current === 'missing' ? 'found' : 'missing'
    try {
      await updateStatus(id, next)
      toast.success(`Marked as ${next}`)
      load()
    } catch { toast.error('Failed to update') }
  }

  const filtered = persons.filter(p => filter === 'all' || p.status === filter)

  const filters = [
    { key: 'all',     label: 'All',     count: persons.length },
    { key: 'missing', label: 'Missing', count: persons.filter(p => p.status === 'missing').length },
    { key: 'found',   label: 'Found',   count: persons.filter(p => p.status === 'found').length },
  ]

  return (
    <div className="animate-fade-up">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.5px', marginBottom: 4 }}>All Cases</h1>
          <p style={{ fontSize: 14, color: 'var(--text3)' }}>{persons.length} total records in database</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {filters.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)} style={{
              padding: '7px 16px', borderRadius: 20, border: '1px solid',
              borderColor: filter === f.key ? 'var(--blue)' : 'var(--border2)',
              background: filter === f.key ? 'var(--blue-bg)' : 'var(--surface)',
              color: filter === f.key ? 'var(--blue)' : 'var(--text3)',
              fontFamily: 'var(--font)', fontWeight: 500, fontSize: 13,
              cursor: 'pointer', transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 6,
            }}>
              {f.label}
              <span style={{
                background: filter === f.key ? 'var(--blue)' : 'var(--border2)',
                color: filter === f.key ? 'white' : 'var(--text3)',
                borderRadius: 10, padding: '0 6px', fontSize: 11, fontWeight: 600,
              }}>{f.count}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--blue)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          Loading cases...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {filtered.map((p, i) => (
            <div key={p.id} className="card animate-fade-up" style={{ padding: 20, animationDelay: `${i * 0.05}s` }}>
              <div style={{ display: 'flex', gap: 14, marginBottom: 16 }}>
                <img src={`${API_URL}/${p.photo_path}`} alt={p.name}
                  style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                  onError={e => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f4"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text)', marginBottom: 3 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>Age {p.age} · {p.gender}</div>
                  <span style={{
                    padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                    background: p.status === 'missing' ? 'var(--red-bg)' : 'var(--green-bg)',
                    color: p.status === 'missing' ? 'var(--red)' : 'var(--green)',
                  }}>
                    {p.status === 'missing' ? '● Missing' : '● Found'}
                  </span>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
                <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 8 }}>
                  <span style={{ width: 16 }}>📍</span><span>{p.last_seen_location}</span>
                </div>
                {/* ✅ DISPLAYING FULL DATE AND TIME HERE */}
                <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 8 }}>
                  <span style={{ width: 16 }}>📅</span>
                  <span style={{ fontWeight: 500, color: 'var(--text)' }}>{formatDateTime(p.last_seen_date)}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 8 }}>
                  <span style={{ width: 16 }}>📞</span><span>{p.contact_phone}</span>
                </div>
              </div>

              <button className="btn-secondary" style={{ width: '100%', padding: '9px', fontSize: 13, borderRadius: 8 }}
                onClick={() => toggleStatus(p.id, p.status)}>
                Mark as {p.status === 'missing' ? '✅ Found' : '⚠️ Missing'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}