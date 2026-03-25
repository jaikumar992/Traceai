import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CheckCircle, Users, Activity, FilePlus, Search, TrendingUp, Clock, MapPin } from 'lucide-react'
import { getStats, getAllPersons } from '../utils/api'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// Simple bar chart component
const BarChart = ({ data, color }) => {
  const max = Math.max(...data.map(d => d.val), 1)
  return (
    <div style={{ display:'flex', alignItems:'flex-end', gap:6, height:60 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
          <div style={{ width:'100%', background:`${color}22`, borderRadius:4, display:'flex', alignItems:'flex-end', height:50 }}>
            <div style={{ width:'100%', background:color, borderRadius:4, height:`${(d.val/max)*100}%`, minHeight:4, transition:'height .5s ease' }}/>
          </div>
          <span style={{ fontSize:9, color:'#63636e', fontFamily:'IBM Plex Mono,monospace' }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

// Priority badge
const PriorityBadge = ({ age, status }) => {
  if (status === 'found') return null
  if (age < 18) return <span style={{ fontSize:9, fontWeight:700, background:'rgba(255,77,77,0.2)', color:'#ff4d4d', padding:'2px 6px', borderRadius:20, marginLeft:6 }}>🔴 CHILD</span>
  if (age > 60) return <span style={{ fontSize:9, fontWeight:700, background:'rgba(255,207,82,0.2)', color:'#ffcf52', padding:'2px 6px', borderRadius:20, marginLeft:6 }}>🟡 ELDERLY</span>
  return null
}

export default function Home() {
  const [stats, setStats]   = useState(null)
  const [recent, setRecent] = useState([])
  const [persons, setPersons] = useState([])
  const nav = useNavigate()

  useEffect(() => {
    getStats().then(r => setStats(r.data)).catch(() => {})
    getAllPersons().then(r => {
      setPersons(r.data)
      // Sort by priority: children first, then elderly, then others
      const sorted = [...r.data].sort((a, b) => {
        const priority = (p) => {
          if (p.status === 'found') return 3
          if (p.age < 18) return 0
          if (p.age > 60) return 1
          return 2
        }
        return priority(a) - priority(b)
      })
      setRecent(sorted.slice(0, 6))
    }).catch(() => {})
  }, [])

  const statCards = [
    { label:'Currently Missing', val: stats?.currently_missing ?? 0, color:'#ff4d4d', icon: AlertTriangle, trend:'+2 this week' },
    { label:'People Found',      val: stats?.found ?? 0,             color:'#22c55e', icon: CheckCircle,   trend:'↑ 3 this month' },
    { label:'Total Reported',    val: stats?.total_reported ?? 0,    color:'#6c5dd3', icon: Users,         trend:'All time' },
    { label:'Total AI Scans',    val: stats?.total_scans ?? 0,       color:'#a0a0ab', icon: Activity,      trend:'Automated' },
  ]

  // Priority stats
  const children  = persons.filter(p => p.status === 'missing' && p.age < 18).length
  const elderly   = persons.filter(p => p.status === 'missing' && p.age > 60).length
  const adults    = persons.filter(p => p.status === 'missing' && p.age >= 18 && p.age <= 60).length

  // Chart data — last 7 days mock + real total
  const chartData = [
    { label:'Mon', val: Math.floor((stats?.total_reported||0)*0.1) },
    { label:'Tue', val: Math.floor((stats?.total_reported||0)*0.15) },
    { label:'Wed', val: Math.floor((stats?.total_reported||0)*0.12) },
    { label:'Thu', val: Math.floor((stats?.total_reported||0)*0.18) },
    { label:'Fri', val: Math.floor((stats?.total_reported||0)*0.14) },
    { label:'Sat', val: Math.floor((stats?.total_reported||0)*0.16) },
    { label:'Sun', val: Math.floor((stats?.total_reported||0)*0.15) },
  ]

  return (
    <div>
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:26, fontWeight:800, marginBottom:4 }}>Dashboard</h1>
        <p style={{ color:'#a0a0ab', fontSize:13 }}>TraceAI — AI-powered missing person identification</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:20 }}>
        {statCards.map(s => (
          <div key={s.label} style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.05)', borderRadius:16, padding:20 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:`${s.color}20`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <s.icon size={17} color={s.color}/>
              </div>
              <span style={{ fontSize:9, fontWeight:700, color:'#63636e', background:'rgba(255,255,255,0.04)', padding:'2px 7px', borderRadius:6, letterSpacing:1 }}>LIVE</span>
            </div>
            <div style={{ fontSize:30, fontWeight:800, color:s.color, marginBottom:4 }}>{s.val}</div>
            <div style={{ fontSize:12, color:'#a0a0ab', marginBottom:4 }}>{s.label}</div>
            <div style={{ fontSize:10, color:'#63636e' }}>{s.trend}</div>
          </div>
        ))}
      </div>

      {/* Charts + Priority Row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:20 }}>

        {/* Weekly Chart */}
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.05)', borderRadius:16, padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16 }}>
            <TrendingUp size={15} color="#6c5dd3"/>
            <span style={{ fontSize:13, fontWeight:700, color:'#fff' }}>Weekly Reports</span>
          </div>
          <BarChart data={chartData} color="#6c5dd3"/>
        </div>

        {/* Priority Breakdown */}
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.05)', borderRadius:16, padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:16 }}>
            <AlertTriangle size={15} color="#ff4d4d"/>
            <span style={{ fontSize:13, fontWeight:700, color:'#fff' }}>Priority Breakdown</span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {[
              { label:'🔴 Children (under 18)', val:children, color:'#ff4d4d', total: stats?.currently_missing||1 },
              { label:'🟡 Elderly (above 60)',  val:elderly,  color:'#ffcf52', total: stats?.currently_missing||1 },
              { label:'🟢 Adults (18-60)',       val:adults,   color:'#22c55e', total: stats?.currently_missing||1 },
            ].map(item => (
              <div key={item.label}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                  <span style={{ fontSize:11, color:'#a0a0ab' }}>{item.label}</span>
                  <span style={{ fontSize:11, fontWeight:700, color:item.color }}>{item.val}</span>
                </div>
                <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:4, height:5, overflow:'hidden' }}>
                  <div style={{ height:'100%', background:item.color, width:`${Math.min(100,(item.val/item.total)*100)||0}%`, borderRadius:4, transition:'width .5s' }}/>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop:14, padding:'8px 12px', background:'rgba(255,77,77,0.06)', border:'1px solid rgba(255,77,77,0.15)', borderRadius:10 }}>
            <div style={{ fontSize:11, color:'#ff4d4d', fontWeight:700 }}>⚠️ High Priority Cases: {children + elderly}</div>
            <div style={{ fontSize:10, color:'#63636e', marginTop:2 }}>Children & elderly require immediate attention</div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:24 }}>
        <button onClick={() => nav('/report')} style={{ background:'#6c5dd3', color:'#fff', border:'none', borderRadius:14, padding:16, fontSize:15, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, boxShadow:'0 4px 20px rgba(108,93,211,0.3)' }}>
          <FilePlus size={20}/> Report Missing Person
        </button>
        <button onClick={() => nav('/scan')} style={{ background:'rgba(255,255,255,0.05)', color:'#fff', border:'1px solid rgba(255,255,255,0.1)', borderRadius:14, padding:16, fontSize:15, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10 }}>
          <Search size={20}/> Scan with AI
        </button>
      </div>

      {/* Recent Cases — Priority Sorted */}
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <h2 style={{ fontSize:17, fontWeight:700 }}>Recent Cases <span style={{ fontSize:12, color:'#63636e', fontWeight:400 }}>(Priority sorted)</span></h2>
          <button onClick={() => nav('/cases')} style={{ background:'none', border:'none', color:'#6c5dd3', cursor:'pointer', fontSize:13, fontWeight:600 }}>View all →</button>
        </div>
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.05)', borderRadius:16, overflow:'hidden' }}>
          {recent.length === 0 ? (
            <div style={{ padding:40, textAlign:'center', color:'#63636e' }}>No cases yet</div>
          ) : recent.map((p, i) => (
            <div key={p.id} onClick={() => nav('/cases')} style={{ display:'flex', alignItems:'center', gap:14, padding:'12px 20px', borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer', background: p.age<18&&p.status==='missing' ? 'rgba(255,77,77,0.03)' : p.age>60&&p.status==='missing' ? 'rgba(255,207,82,0.03)' : 'transparent' }}>
              {/* Priority rank */}
              <div style={{ width:24, height:24, borderRadius:'50%', background:'rgba(255,255,255,0.05)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#63636e', flexShrink:0 }}>
                {i+1}
              </div>
              <img src={`${API_URL}/${p.photo_path}`} alt={p.name}
                style={{ width:42, height:42, borderRadius:10, objectFit:'cover', border:`2px solid ${p.status==='missing'?'rgba(255,77,77,0.3)':'rgba(34,197,94,0.3)'}`, flexShrink:0 }}
                onError={e => e.target.style.display='none'}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:14, display:'flex', alignItems:'center' }}>
                  {p.name}
                  <PriorityBadge age={p.age} status={p.status}/>
                </div>
                <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2, display:'flex', gap:10 }}>
                  <span>Age {p.age}</span>
                  <span style={{ display:'flex', alignItems:'center', gap:3 }}><MapPin size={10}/>{p.last_seen_location}</span>
                </div>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                {p.detected_location && p.detected_location !== p.last_seen_location && (
                  <span style={{ fontSize:10, color:'#22c55e', background:'rgba(34,197,94,0.1)', padding:'2px 8px', borderRadius:20 }}>📍 Detected</span>
                )}
                <span style={{ fontSize:11, fontWeight:700, padding:'3px 10px', borderRadius:20,
                  background: p.status==='missing'?'rgba(255,77,77,0.1)':'rgba(34,197,94,0.1)',
                  color: p.status==='missing'?'#ff4d4d':'#22c55e',
                  border: `1px solid ${p.status==='missing'?'rgba(255,77,77,0.2)':'rgba(34,197,94,0.2)'}` }}>
                  {p.status.toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}