import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MapPin, Calendar, Search, Download, QrCode, X } from 'lucide-react'
import { getAllPersons, updateStatus } from '../utils/api'
import toast from 'react-hot-toast'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const APP_URL = import.meta.env.VITE_APP_URL || window.location.origin

// QR Modal Component
function QRModal({ person, onClose }) {
  const caseUrl = `${APP_URL}/case/${person.id}`
  const qrUrl   = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(caseUrl)}&color=6c5dd3&bgcolor=111118`

  const downloadQR = async () => {
    try {
      const res  = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(caseUrl)}&color=000000&bgcolor=ffffff`)
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `TraceAI_QR_${person.name.replace(/ /g,'_')}.png`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('QR Code downloaded!')
    } catch { toast.error('Download failed') }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(caseUrl)
    toast.success('Link copied!')
  }

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.8)', backdropFilter:'blur(8px)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}
      onClick={onClose}>
      <div style={{ background:'#111118', border:'1px solid rgba(108,93,211,0.3)', borderRadius:24, padding:32, maxWidth:360, width:'100%', textAlign:'center' }}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <div style={{ textAlign:'left' }}>
            <div style={{ fontWeight:800, fontSize:17 }}>QR Code</div>
            <div style={{ fontSize:12, color:'#a0a0ab' }}>Scan to view case</div>
          </div>
          <button onClick={onClose} style={{ background:'rgba(255,255,255,0.05)', border:'none', borderRadius:8, padding:6, color:'#a0a0ab', cursor:'pointer' }}>
            <X size={16}/>
          </button>
        </div>

        {/* Person Info */}
        <div style={{ display:'flex', alignItems:'center', gap:12, background:'rgba(108,93,211,0.08)', borderRadius:12, padding:'10px 14px', marginBottom:20, textAlign:'left' }}>
          <img src={`${API_URL}/${person.photo_path}`} alt={person.name}
            style={{ width:44, height:44, borderRadius:10, objectFit:'cover', border:'2px solid rgba(108,93,211,0.4)', flexShrink:0 }}
            onError={e => e.target.style.display='none'}/>
          <div>
            <div style={{ fontWeight:700, fontSize:14 }}>{person.name}</div>
            <div style={{ fontSize:12, color:'#a0a0ab' }}>Age {person.age} · {person.gender}</div>
            <div style={{ fontSize:11, color:'#63636e' }}>📍 {person.last_seen_location}</div>
          </div>
        </div>

        {/* QR Code */}
        <div style={{ background:'#fff', borderRadius:16, padding:12, display:'inline-block', marginBottom:16 }}>
          <img src={qrUrl} alt="QR Code" style={{ width:220, height:220, display:'block' }}/>
        </div>

        {/* Status badge */}
        <div style={{ marginBottom:16 }}>
          <span style={{ fontSize:11, fontWeight:700, padding:'3px 12px', borderRadius:20,
            background: person.status==='missing'?'rgba(255,77,77,0.15)':'rgba(34,197,94,0.15)',
            color: person.status==='missing'?'#ff4d4d':'#22c55e' }}>
            {person.status.toUpperCase()}
          </span>
        </div>

        {/* Case URL */}
        <div style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'8px 12px', marginBottom:16, fontSize:11, color:'#a0a0ab', fontFamily:'IBM Plex Mono,monospace', wordBreak:'break-all', cursor:'pointer' }}
          onClick={copyLink}>
          {caseUrl}
          <span style={{ color:'#6c5dd3', marginLeft:8, fontWeight:600 }}>Copy</span>
        </div>

        {/* Buttons */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
          <button onClick={copyLink} style={{ padding:'10px', borderRadius:10, border:'1px solid rgba(108,93,211,0.3)', background:'rgba(108,93,211,0.1)', color:'#6c5dd3', fontSize:13, fontWeight:700, cursor:'pointer' }}>
            🔗 Copy Link
          </button>
          <button onClick={downloadQR} style={{ padding:'10px', borderRadius:10, border:'none', background:'#6c5dd3', color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
            <Download size={14}/> Download
          </button>
        </div>

        <div style={{ marginTop:14, fontSize:11, color:'#63636e' }}>
          Police ya family ko share karo — scan karke case dekhenge
        </div>
      </div>
    </div>
  )
}

export default function Cases() {
  const [persons, setPersons]   = useState([])
  const [filter, setFilter]     = useState('all')
  const [search, setSearch]     = useState('')
  const [loading, setLoading]   = useState(true)
  const [qrPerson, setQrPerson] = useState(null)
  const nav = useNavigate()

  useEffect(() => {
    getAllPersons().then(r => { setPersons(r.data); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const toggle = async (p) => {
    const newStatus = p.status === 'missing' ? 'found' : 'missing'
    try {
      await updateStatus(p.id, newStatus)
      setPersons(prev => prev.map(x => x.id===p.id ? {...x, status:newStatus} : x))
      toast.success(`${p.name} marked as ${newStatus}`)
    } catch { toast.error('Update failed') }
  }

  const filtered = persons
    .filter(p => filter==='all' || p.status===filter)
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.last_seen_location||'').toLowerCase().includes(search.toLowerCase()))

  return (
    <div>
      {/* QR Modal */}
      {qrPerson && <QRModal person={qrPerson} onClose={() => setQrPerson(null)}/>}

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20, flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:800, marginBottom:4 }}>All Cases</h1>
          <p style={{ color:'#63636e', fontSize:13 }}>{persons.length} total records in database</p>
        </div>
        <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
          <button onClick={() => nav('/bulk')} style={{ padding:'8px 16px', borderRadius:10, border:'1px solid rgba(108,93,211,0.3)', background:'rgba(108,93,211,0.1)', color:'#6c5dd3', fontSize:13, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}>
            📂 Bulk Import
          </button>
          <div style={{ position:'relative' }}>
            <Search style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#63636e' }} size={14}/>
            <input value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="Search..."
              style={{ paddingLeft:32, padding:'8px 12px 8px 32px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, color:'#fff', fontSize:13, outline:'none', width:180 }}/>
          </div>
          {['all','missing','found'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding:'8px 16px', borderRadius:10, border:'none', cursor:'pointer', fontWeight:700, fontSize:12, textTransform:'uppercase',
              background: filter===f ? '#6c5dd3' : 'rgba(255,255,255,0.05)',
              color: filter===f ? '#fff' : '#a0a0ab' }}>
              {f} ({f==='all'?persons.length:persons.filter(p=>p.status===f).length})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign:'center', padding:48, color:'#63636e' }}>Loading cases...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:48, color:'#63636e' }}>No cases found</div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:16 }}>
          {filtered.map(p => {
            const isMissing = p.status === 'missing'
            const col       = isMissing ? '#ff4d4d' : '#22c55e'
            const isChild   = parseInt(p.age) < 18
            const isElderly = parseInt(p.age) > 60

            return (
              <div key={p.id} className="case-card" style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, padding:20, transition:'all .25s ease' }}>

                {/* Top row */}
                <div style={{ display:'flex', alignItems:'flex-start', gap:14, marginBottom:14 }}>
                  <div style={{ position:'relative', flexShrink:0 }}>
                    <img src={`${API_URL}/${p.photo_path}`} alt={p.name}
                      style={{ width:60, height:60, borderRadius:12, objectFit:'cover', border:`2px solid ${col}` }}
                      onError={e => {
                        e.target.style.display='none'
                        e.target.nextSibling.style.display='flex'
                      }}/>
                    <div style={{ width:60, height:60, borderRadius:12, background:'linear-gradient(135deg,#6c5dd3,#4da3ff)', display:'none', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:800, color:'#fff', border:`2px solid ${col}` }}>
                      {p.name[0]?.toUpperCase()}
                    </div>
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4, flexWrap:'wrap' }}>
                      <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:20,
                        background: isMissing?'rgba(255,77,77,0.15)':'rgba(34,197,94,0.15)',
                        color: col }}>
                        {p.status.toUpperCase()}
                      </span>
                      {isChild   && <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:20, background:'rgba(255,77,77,0.1)', color:'#ff4d4d' }}>🔴 CHILD</span>}
                      {isElderly && <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:20, background:'rgba(255,207,82,0.1)', color:'#ffcf52' }}>🟠 ELDERLY</span>}
                    </div>
                    <div style={{ fontWeight:800, fontSize:16, marginBottom:2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</div>
                    <div style={{ fontSize:12, color:'#a0a0ab' }}>Age {p.age} · {p.gender}</div>
                  </div>
                </div>

                {/* Location info */}
                <div style={{ marginBottom:12 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12, color:'#a0a0ab', marginBottom:4 }}>
                    <MapPin size={13} color={p.detected_location && p.detected_location !== p.last_seen_location ? '#ff4d4d' : '#6c5dd3'}/>
                    <span style={{ color: p.detected_location && p.detected_location !== p.last_seen_location ? '#ff4d4d' : '#a0a0ab' }}>
                      📋 {p.last_seen_location}
                    </span>
                  </div>
                  {p.detected_location && p.detected_location !== p.last_seen_location && (
                    <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12, color:'#22c55e', marginBottom:4 }}>
                      <MapPin size={13} color="#22c55e"/>
                      📍 Detected: {p.detected_location}
                    </div>
                  )}
                  <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:12, color:'#a0a0ab' }}>
                    <Calendar size={13} color="#6c5dd3"/> {p.last_seen_date}
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  <div style={{ display:'flex', gap:8 }}>
                    <button onClick={() => nav('/map', { state:{ from:p.last_seen_location, to:p.detected_location||p.last_seen_location, name:p.name } })}
                      style={{ flex:1, padding:'9px', borderRadius:10, border:'1px solid rgba(255,255,255,0.08)', background:'rgba(255,255,255,0.04)', color:'#fff', fontSize:12, fontWeight:600, cursor:'pointer' }}>
                      📍 View Map
                    </button>
                    <button onClick={() => toggle(p)}
                      style={{ flex:1, padding:'9px', borderRadius:10, border:'none',
                        background: isMissing?'rgba(34,197,94,0.1)':'rgba(255,77,77,0.1)',
                        color: isMissing?'#22c55e':'#ff4d4d',
                        fontSize:12, fontWeight:600, cursor:'pointer' }}>
                      {isMissing ? '✅ Mark Found' : '⚠️ Mark Missing'}
                    </button>
                  </div>

                  {/* QR Code button */}
                  <button onClick={() => setQrPerson(p)}
                    style={{ width:'100%', padding:'9px', borderRadius:10, border:'1px solid rgba(108,93,211,0.25)', background:'rgba(108,93,211,0.08)', color:'#6c5dd3', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
                    <QrCode size={14}/> Generate QR Code & Share
                  </button>

                  {/* Route button */}
                  {p.detected_location && p.detected_location !== p.last_seen_location && (
                    <button onClick={() => { nav('/map', { state:{ from:p.last_seen_location, to:p.detected_location, name:p.name } }); toast.success(`🗺️ Route: ${p.name}`) }}
                      style={{ width:'100%', padding:'9px', borderRadius:10, border:'none', background:'rgba(34,197,94,0.1)', color:'#22c55e', fontSize:12, fontWeight:700, cursor:'pointer' }}>
                      🗺️ View Route: {p.last_seen_location} → {p.detected_location}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}