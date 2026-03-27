import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MapPin, Calendar, Phone, Mail, User, ArrowLeft, AlertTriangle, CheckCircle } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function CaseDetail() {
  const { id } = useParams()
  const nav    = useNavigate()
  const [person, setPerson] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/persons/${id}`)
      .then(r => r.json())
      .then(d => { setPerson(d); setLoading(false) })
      .catch(() => { setError('Case not found'); setLoading(false) })
  }, [id])

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#0d0d12', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
      <div style={{ width:48, height:48, border:'3px solid rgba(108,93,211,0.2)', borderTopColor:'#6c5dd3', borderRadius:'50%', animation:'spin 1s linear infinite' }}/>
      <div style={{ color:'#a0a0ab', fontSize:14, fontFamily:'Inter,sans-serif' }}>Loading case...</div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )

  if (error || !person) return (
    <div style={{ minHeight:'100vh', background:'#0d0d12', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16, fontFamily:'Inter,sans-serif' }}>
      <div style={{ fontSize:48 }}>🔍</div>
      <div style={{ color:'#ff4d4d', fontSize:18, fontWeight:700 }}>Case Not Found</div>
      <div style={{ color:'#63636e', fontSize:13 }}>This case may have been removed or the link is invalid</div>
      <div style={{ color:'#a0a0ab', fontSize:12, fontFamily:'IBM Plex Mono,monospace' }}>ID: {id}</div>
    </div>
  )

  const isMissing = person.status === 'missing'
  const isChild   = parseInt(person.age) < 18
  const isElderly = parseInt(person.age) > 60
  const col       = isMissing ? '#ff4d4d' : '#22c55e'

  return (
    <div style={{ minHeight:'100vh', background:'#0d0d12', fontFamily:'Inter,sans-serif', color:'#fff' }}>
      {/* Header */}
      <div style={{ background:'#111118', borderBottom:'1px solid rgba(255,255,255,0.06)', padding:'14px 20px', display:'flex', alignItems:'center', gap:12 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <div style={{ width:32, height:32, background:'#6c5dd3', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, fontWeight:800, color:'#fff' }}>T</div>
          <div>
            <div style={{ fontWeight:800, fontSize:15, color:'#fff' }}>TraceAI</div>
            <div style={{ fontSize:10, color:'#a0a0ab', textTransform:'uppercase', letterSpacing:1 }}>Missing Finder</div>
          </div>
        </div>
        <div style={{ marginLeft:'auto', fontSize:11, color:'#63636e' }}>Case #{id.slice(0,8).toUpperCase()}</div>
      </div>

      <div style={{ maxWidth:600, margin:'0 auto', padding:'24px 16px' }}>

        {/* Status Banner */}
        <div style={{ background: isMissing?'rgba(255,77,77,0.08)':'rgba(34,197,94,0.08)', border:`1px solid ${isMissing?'rgba(255,77,77,0.3)':'rgba(34,197,94,0.3)'}`, borderRadius:16, padding:'16px 20px', marginBottom:20, display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ fontSize:36 }}>{isMissing ? '🚨' : '✅'}</div>
          <div>
            <div style={{ fontWeight:800, fontSize:20, color:col }}>
              {isMissing ? 'MISSING PERSON' : 'PERSON FOUND'}
            </div>
            <div style={{ fontSize:13, color:'#a0a0ab', marginTop:2 }}>
              {isMissing ? 'This person is currently missing. Please contact authorities if seen.' : 'This case has been resolved.'}
            </div>
          </div>
        </div>

        {/* Person Card */}
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.08)', borderRadius:20, overflow:'hidden', marginBottom:16 }}>
          {/* Photo */}
          <div style={{ position:'relative', height:240, background:'linear-gradient(135deg,#1a1a2e,#111118)' }}>
            <img src={`${API_URL}/${person.photo_path}`} alt={person.name}
              style={{ width:'100%', height:'100%', objectFit:'cover', objectPosition:'top' }}
              onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex' }}/>
            <div style={{ width:'100%', height:'100%', display:'none', alignItems:'center', justifyContent:'center', fontSize:72, fontWeight:800, color:'#6c5dd3', background:'rgba(108,93,211,0.05)' }}>
              {person.name[0]?.toUpperCase()}
            </div>
            {/* Priority badge */}
            {(isChild || isElderly) && (
              <div style={{ position:'absolute', top:12, right:12, background:isChild?'#ff4d4d':'#ffcf52', color:'#fff', fontSize:11, fontWeight:700, padding:'4px 12px', borderRadius:20 }}>
                {isChild ? '🔴 MINOR' : '🟠 ELDERLY'}
              </div>
            )}
            <div style={{ position:'absolute', bottom:0, left:0, right:0, background:'linear-gradient(transparent,rgba(0,0,0,0.8))', padding:'40px 20px 16px' }}>
              <div style={{ fontSize:28, fontWeight:800 }}>{person.name}</div>
              <div style={{ fontSize:14, color:'rgba(255,255,255,0.7)', marginTop:2 }}>Age {person.age} · {person.gender}</div>
            </div>
          </div>

          {/* Details */}
          <div style={{ padding:20 }}>
            {/* Location */}
            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#6c5dd3', textTransform:'uppercase', letterSpacing:1, marginBottom:10 }}>Last Known Location</div>
              <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background:'rgba(255,77,77,0.05)', border:'1px solid rgba(255,77,77,0.2)', borderRadius:12 }}>
                <MapPin size={16} color="#ff4d4d"/>
                <div>
                  <div style={{ fontWeight:600, fontSize:14 }}>{person.last_seen_location}</div>
                  <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2 }}>Reported location</div>
                </div>
              </div>
              {person.detected_location && person.detected_location !== person.last_seen_location && (
                <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background:'rgba(34,197,94,0.05)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:12, marginTop:8 }}>
                  <MapPin size={16} color="#22c55e"/>
                  <div>
                    <div style={{ fontWeight:600, fontSize:14 }}>{person.detected_location}</div>
                    <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2 }}>AI detected location</div>
                  </div>
                </div>
              )}
            </div>

            {/* Date */}
            <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 14px', background:'rgba(255,255,255,0.03)', borderRadius:12, marginBottom:16 }}>
              <Calendar size={16} color="#6c5dd3"/>
              <div>
                <div style={{ fontWeight:600, fontSize:14 }}>Missing Since</div>
                <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2 }}>{person.last_seen_date}</div>
              </div>
            </div>

            {/* Description */}
            {person.description && (
              <div style={{ padding:'12px 14px', background:'rgba(255,255,255,0.03)', borderRadius:12, marginBottom:16 }}>
                <div style={{ fontSize:11, fontWeight:700, color:'#a0a0ab', textTransform:'uppercase', letterSpacing:1, marginBottom:6 }}>Description</div>
                <div style={{ fontSize:13, color:'#d0d0d8', lineHeight:1.6 }}>{person.description}</div>
              </div>
            )}
          </div>
        </div>

        {/* Contact Card */}
        {(person.contact_name || person.contact_phone) && (
          <div style={{ background:'#111118', border:'1px solid rgba(108,93,211,0.2)', borderRadius:16, padding:20, marginBottom:16 }}>
            <div style={{ fontSize:11, fontWeight:700, color:'#6c5dd3', textTransform:'uppercase', letterSpacing:1, marginBottom:14 }}>Contact Information</div>
            {person.contact_name && (
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <User size={15} color="#a0a0ab"/>
                <span style={{ fontSize:13, color:'#d0d0d8' }}>{person.contact_name}</span>
              </div>
            )}
            {person.contact_phone && (
              <a href={`tel:${person.contact_phone}`} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10, textDecoration:'none' }}>
                <Phone size={15} color="#22c55e"/>
                <span style={{ fontSize:13, color:'#22c55e', fontWeight:600 }}>{person.contact_phone}</span>
              </a>
            )}
            {person.contact_email && (
              <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                <Mail size={15} color="#a0a0ab"/>
                <span style={{ fontSize:13, color:'#a0a0ab' }}>{person.contact_email}</span>
              </div>
            )}
            {/* Call button */}
            {person.contact_phone && (
              <a href={`tel:${person.contact_phone}`} style={{ display:'block', marginTop:14, padding:'12px', borderRadius:12, background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.3)', color:'#22c55e', fontWeight:700, fontSize:14, textAlign:'center', textDecoration:'none' }}>
                📞 Call Family Now
              </a>
            )}
          </div>
        )}

        {/* Emergency */}
        <div style={{ background:'rgba(255,77,77,0.05)', border:'1px solid rgba(255,77,77,0.2)', borderRadius:16, padding:20, marginBottom:16, textAlign:'center' }}>
          <div style={{ fontWeight:700, fontSize:15, color:'#ff4d4d', marginBottom:8 }}>⚠️ If you have seen this person</div>
          <div style={{ fontSize:13, color:'#a0a0ab', marginBottom:14 }}>Please contact police immediately</div>
          <a href="tel:112" style={{ display:'inline-block', padding:'12px 32px', borderRadius:12, background:'#ff4d4d', color:'#fff', fontWeight:800, fontSize:16, textDecoration:'none', letterSpacing:1 }}>
            📞 Call 112
          </a>
        </div>

        {/* Footer */}
        <div style={{ textAlign:'center', padding:'16px 0', borderTop:'1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ fontSize:12, color:'#63636e' }}>Powered by <span style={{ color:'#6c5dd3', fontWeight:700 }}>TraceAI</span> — Missing Person Finder</div>
          <div style={{ fontSize:11, color:'#3a3a45', marginTop:4 }}>Case ID: {id}</div>
        </div>
      </div>
    </div>
  )
}