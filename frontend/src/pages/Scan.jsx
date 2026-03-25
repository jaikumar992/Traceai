import { useState, useCallback, useRef, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import Webcam from 'react-webcam'
import toast from 'react-hot-toast'
import { scanPhoto } from '../utils/api'
import { Upload, Search, Camera, RefreshCw, Shield, Bell, MapPin, FileText, X, Navigation } from 'lucide-react'

const LOGS = [
  { t:300,  text:'Initializing face detector...',        ok:false },
  { t:700,  text:'Face detected in query image ✓',       ok:true  },
  { t:1000, text:'Extracting Facenet512 embeddings...',  ok:false },
  { t:1400, text:'Loading database records...',          ok:false },
  { t:1800, text:'Running cosine similarity matching...', ok:false },
  { t:2300, text:'Applying confidence thresholds...',    ok:false },
  { t:2700, text:'Ranking results by confidence...',     ok:false },
  { t:3000, text:'Match report generated ✓',             ok:true  },
]

const API_URL       = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const DEFAULT_EMAIL = 'traceai443@gmail.com'

export default function Scan() {
  const webcamRef = useRef(null)
  const [photo, setPhoto]       = useState(null)
  const [preview, setPreview]   = useState(null)
  const [location, setLocation] = useState('')
  const [radius, setRadius]     = useState('50km')
  const [phase, setPhase]       = useState('idle')
  const [results, setResults]   = useState(null)
  const [progress, setProgress] = useState(0)
  const [logs, setLogs]         = useState([])
  const [camMode, setCamMode]   = useState(false)
  const [facingMode, setFacingMode] = useState('user')
  const [gpsLocation, setGpsLocation]   = useState(null)
  const [gpsStatus, setGpsStatus]       = useState('idle')
  const [detectedCity, setDetectedCity] = useState('')

  useEffect(() => { getGPS() }, [])

  const getGPS = () => {
    if (!navigator.geolocation) return
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
          const d = await r.json()
          const city  = d.address?.city || d.address?.town || d.address?.village || d.address?.state || 'Unknown'
          const state = d.address?.state || ''
          const full  = `${city}, ${state}`
          setGpsLocation({ lat, lng, city: full })
          setDetectedCity(full)
          setGpsStatus('success')
          if (!location) setLocation(full)
        } catch {
          setGpsLocation({ lat, lng, city: `${lat.toFixed(4)}, ${lng.toFixed(4)}` })
          setGpsStatus('success')
        }
      },
      () => setGpsStatus('failed'),
      { timeout: 8000 }
    )
  }

  const currentLocation = detectedCity || location || 'Unknown Location'
  const coords = gpsLocation ? `${gpsLocation.lat.toFixed(5)}, ${gpsLocation.lng.toFixed(5)}` : ''

  const onDrop = useCallback(files => {
    const f = files[0]; if (!f) return
    setPhoto(f); setPreview(URL.createObjectURL(f))
    setPhase('idle'); setResults(null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept:{'image/*':[]}, maxFiles:1 })

  const capturePhoto = useCallback(() => {
    const src = webcamRef.current?.getScreenshot()
    if (!src) { toast.error('Camera not ready'); return }
    fetch(src).then(r=>r.blob()).then(blob => {
      const f = new File([blob], 'capture.jpg', { type:'image/jpeg' })
      setPhoto(f); setPreview(src); setCamMode(false)
      toast.success('Photo captured!')
    })
  }, [])

  const startScan = async () => {
    if (!photo) { toast.error('Upload or capture a photo first'); return }
    setPhase('scanning'); setProgress(0); setLogs([])
    const iv = setInterval(() => setProgress(p => p >= 95 ? p : p + Math.random()*5), 150)
    LOGS.forEach(({ t, text, ok }) => setTimeout(() => setLogs(l => [...l, { text, ok }]), t))
    try {
      const fd = new FormData()
      fd.append('photo', photo)
      fd.append('location', currentLocation)
      fd.append('search_radius', radius)
      const res = await scanPhoto(fd)
      clearInterval(iv); setProgress(100)
      setTimeout(() => { setResults(res.data); setPhase('results') }, 600)
    } catch(e) {
      clearInterval(iv)
      toast.error(e.response?.data?.detail || 'Scan failed')
      setPhase('idle')
    }
  }

  const reset = () => { setPhase('idle'); setResults(null); setPhoto(null); setPreview(null); setCamMode(false) }

  const downloadPDF = async () => {
    if (!results?.matches?.length) { toast.error('No match to generate PDF'); return }
    const tid = toast.loading('Generating PDF...')
    try {
      const top = results.matches[0]
      const fd  = new FormData()
      fd.append('person_id', top.person_id)
      fd.append('scan_id', results.scan_id || '')
      fd.append('matches', JSON.stringify(results.matches))
      fd.append('total_scanned', results.total_scanned)
      fd.append('scan_time', results.scan_time)
      fd.append('location', currentLocation)
      fd.append('coordinates', coords)
      if (photo) fd.append('query_photo', photo)
      const res = await fetch(`${API_URL}/api/scan/pdf`, { method:'POST', body:fd })
      if (!res.ok) throw new Error('PDF failed')
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href = url; a.download = `TraceAI_Report_${new Date().toISOString().slice(0,10)}.pdf`
      a.click(); URL.revokeObjectURL(url)
      toast.success('PDF Downloaded!', { id: tid })
    } catch { toast.error('PDF generation failed', { id: tid }) }
  }

  const alertPolice = async () => {
    if (!results?.matches?.length) return
    const tid = toast.loading('Sending police alert...')
    try {
      const top = results.matches[0]
      await fetch(`${API_URL}/api/alert/police`, { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ person_id:top.person_id, person_name:top.name, confidence:top.confidence, location:currentLocation, coordinates:coords, scan_id:results.scan_id||'' }) })
      toast.success(`🚔 Police alerted! ${currentLocation}`, { id:tid, duration:5000 })
    } catch { toast.error('Police alert failed', { id:tid }) }
  }

  const alertFamily = async () => {
    if (!results?.matches?.length) return
    const tid = toast.loading('Notifying family...')
    try {
      const top = results.matches[0]
      await fetch(`${API_URL}/api/alert/family`, { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ person_id:top.person_id, person_name:top.name, confidence:top.confidence, location:currentLocation, coordinates:coords, recipient_email:DEFAULT_EMAIL }) })
      toast.success(`📲 Family notified at ${DEFAULT_EMAIL}`, { id:tid, duration:5000 })
    } catch { toast.error('Family notification failed', { id:tid }) }
  }

  const alertLocation = async () => {
    if (!results?.matches?.length) return
    const tid = toast.loading('Sending location alert...')
    try {
      const top = results.matches[0]
      await fetch(`${API_URL}/api/alert/location`, { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ person_id:top.person_id, location:currentLocation, coordinates:coords, recipient_email:DEFAULT_EMAIL }) })
      toast.success(`📍 Location alert sent! ${currentLocation}`, { id:tid, duration:5000 })
    } catch { toast.error('Location alert failed', { id:tid }) }
  }

  const inp = { background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'9px 12px', color:'#fff', fontSize:13, outline:'none', width:'100%', fontFamily:'Inter,sans-serif', boxSizing:'border-box' }

  return (
    <div style={{ maxWidth:860, margin:"0 auto" }}>
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:26, fontWeight:800, marginBottom:4 }}>AI Face Scan</h1>
        <p style={{ color:'#a0a0ab', fontSize:13 }}>Deploy facial recognition to search the missing persons database</p>
      </div>

      {/* GPS Bar */}
      <div style={{ background:gpsStatus==='success'?'rgba(34,197,94,0.05)':'rgba(108,93,211,0.05)', border:`1px solid ${gpsStatus==='success'?'rgba(34,197,94,0.2)':'rgba(108,93,211,0.2)'}`, borderRadius:12, padding:'10px 16px', marginBottom:20, display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
        <Navigation size={15} color={gpsStatus==='success'?'#22c55e':'#6c5dd3'}/>
        <div style={{ flex:1, fontSize:12 }}>
          {gpsStatus==='loading' && <span style={{ color:'#6c5dd3' }}>Getting GPS location...</span>}
          {gpsStatus==='success' && <span style={{ color:'#22c55e', fontWeight:600 }}>📍 Detected: <b>{gpsLocation.city}</b> &nbsp;|&nbsp; <span style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11, color:'#a0a0ab' }}>{gpsLocation.lat.toFixed(5)}, {gpsLocation.lng.toFixed(5)}</span></span>}
          {gpsStatus==='failed'  && <span style={{ color:'#ffcf52' }}>⚠️ GPS unavailable — enter manually below</span>}
          {gpsStatus==='idle'    && <span style={{ color:'#63636e' }}>Detecting location...</span>}
        </div>
        <button onClick={getGPS} style={{ padding:'4px 12px', borderRadius:6, border:'1px solid rgba(255,255,255,0.1)', background:'rgba(108,93,211,0.1)', color:'#6c5dd3', fontSize:11, cursor:'pointer', fontWeight:600 }}>🔄 Refresh</button>
      </div>

      {(phase==='idle' || phase==='camera') && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:20, padding:28 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24, paddingBottom:16, borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
            <span style={{ fontSize:12, fontWeight:700, color:'#6c5dd3', textTransform:'uppercase', letterSpacing:1 }}>Biometric Source</span>
            <div style={{ display:'flex', background:'rgba(255,255,255,0.05)', padding:4, borderRadius:10, gap:4 }}>
              {[['Upload','idle'],['Live Cam','camera']].map(([l,p]) => (
                <button key={p} onClick={() => setPhase(p)} style={{ padding:'6px 14px', borderRadius:8, border:'none', cursor:'pointer', fontSize:12, fontWeight:700, transition:'all .15s', background:phase===p?'#6c5dd3':'transparent', color:phase===p?'#fff':'#a0a0ab' }}>{l}</button>
              ))}
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 320px', gap:24, alignItems:'start' }}>
            <div>
              {phase !== 'camera' ? (
                <div {...getRootProps()} style={{ border:`2px dashed ${isDragActive?'#6c5dd3':'rgba(255,255,255,0.1)'}`, borderRadius:16, padding:48, textAlign:'center', cursor:'pointer', background:isDragActive?'rgba(108,93,211,0.05)':'rgba(255,255,255,0.02)', transition:'all .2s' }}>
                  <input {...getInputProps()} />
                  <div style={{ width:56, height:56, background:'rgba(108,93,211,0.1)', borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                    <Upload size={26} color="#6c5dd3"/>
                  </div>
                  <div style={{ fontWeight:600, fontSize:15, marginBottom:6 }}>Drop biometric data here</div>
                  <div style={{ fontSize:12, color:'#63636e' }}>Clear frontal face recommended</div>
                </div>
              ) : (
                <div>
                  <div style={{ borderRadius:16, overflow:'hidden', border:'2px solid rgba(255,255,255,0.08)', position:'relative' }}>
                    <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg" videoConstraints={{ facingMode, width:640, height:400 }} style={{ width:'100%', display:'block' }} />
                    <div style={{ position:'absolute', top:12, left:12, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(8px)', padding:'4px 12px', borderRadius:20, display:'flex', alignItems:'center', gap:6 }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:'#ff4d4d', animation:'blink 1s infinite' }}/>
                      <span style={{ fontSize:10, fontWeight:700, color:'#fff', letterSpacing:2 }}>LIVE</span>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:10, marginTop:12 }}>
                    <button onClick={capturePhoto} style={{ flex:1, background:'#6c5dd3', color:'#fff', border:'none', borderRadius:12, padding:12, fontSize:14, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                      <Camera size={16}/> Capture
                    </button>
                    <button onClick={() => setFacingMode(f => f==='user'?'environment':'user')} style={{ padding:'12px 16px', borderRadius:12, border:'1px solid rgba(255,255,255,0.08)', background:'transparent', color:'#a0a0ab', cursor:'pointer' }}>
                      <RefreshCw size={15}/>
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:14, padding:16 }}>
                <div style={{ fontSize:11, fontWeight:700, color:'#a0a0ab', textTransform:'uppercase', letterSpacing:1, marginBottom:14 }}>Search Config</div>
                <div style={{ marginBottom:12 }}>
                  <label style={{ fontSize:10, color:'#63636e', display:'block', marginBottom:6, fontWeight:700, textTransform:'uppercase' }}>Detected Location</label>
                  <input style={inp} placeholder="Auto-detected from GPS" value={location} onChange={e=>setLocation(e.target.value)}/>
                  {gpsStatus==='success' && <div style={{ fontSize:10, color:'#22c55e', marginTop:4 }}>✓ GPS: {gpsLocation.city}</div>}
                </div>
                <div>
                  <label style={{ fontSize:10, color:'#63636e', display:'block', marginBottom:6, fontWeight:700, textTransform:'uppercase' }}>Radius</label>
                  <select style={{...inp}} value={radius} onChange={e=>setRadius(e.target.value)}>
                    <option>10km</option><option>50km</option><option>100km</option><option>500km</option><option>All India</option>
                  </select>
                </div>
                <div style={{ marginTop:12, padding:'8px 10px', background:'rgba(108,93,211,0.08)', borderRadius:8, fontSize:11, color:'#a0a0ab' }}>
                  📧 Alerts → <span style={{ color:'#6c5dd3', fontWeight:600 }}>{DEFAULT_EMAIL}</span>
                </div>
              </div>
              {preview && (
                <div style={{ position:'relative', background:'rgba(255,255,255,0.04)', borderRadius:14, overflow:'hidden', border:'1px solid rgba(255,255,255,0.08)' }}>
                  <img src={preview} style={{ width:'100%', height:120, objectFit:'cover' }}/>
                  <button onClick={()=>{setPhoto(null);setPreview(null)}} style={{ position:'absolute', top:8, right:8, background:'rgba(0,0,0,0.6)', border:'none', borderRadius:8, padding:4, color:'#fff', cursor:'pointer' }}>
                    <X size={14}/>
                  </button>
                  <div style={{ padding:'8px 12px', fontSize:11, fontWeight:700, color:'#22c55e' }}>✓ Ready for scan</div>
                </div>
              )}
            </div>
          </div>
          <button onClick={startScan} disabled={!photo} style={{ width:'100%', background:'#6c5dd3', color:'#fff', border:'none', borderRadius:14, padding:16, fontSize:15, fontWeight:800, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginTop:24, boxShadow:'0 4px 20px rgba(108,93,211,0.3)', opacity:!photo?0.4:1 }}>
            <Search size={20}/> Execute Neural Scan
          </button>
        </div>
      )}

      {phase==='scanning' && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:20, padding:48, textAlign:'center' }}>
          <div style={{ position:'relative', width:96, height:96, margin:'0 auto 28px' }}>
            <div style={{ position:'absolute', inset:0, borderRadius:'50%', border:'3px solid rgba(108,93,211,0.2)' }}/>
            <div style={{ position:'absolute', inset:0, borderRadius:'50%', border:'3px solid transparent', borderTopColor:'#6c5dd3', animation:'spin 1s linear infinite' }}/>
            <div style={{ position:'absolute', inset:'30%', background:'#6c5dd3', borderRadius:'50%', boxShadow:'0 0 20px rgba(108,93,211,0.5)' }}/>
          </div>
          <div style={{ fontSize:20, fontWeight:800, marginBottom:6 }}>Analyzing Database...</div>
          <div style={{ color:'#a0a0ab', fontSize:13, marginBottom:24 }}>Running Facenet512 cosine similarity</div>
          <div style={{ background:'rgba(255,255,255,0.03)', borderRadius:8, height:4, marginBottom:8, overflow:'hidden', maxWidth:400, margin:'0 auto 8px' }}>
            <div style={{ height:'100%', background:'linear-gradient(90deg,#6c5dd3,#4da3ff)', width:`${progress}%`, transition:'width .3s', borderRadius:8 }}/>
          </div>
          <div style={{ fontSize:12, color:'#a0a0ab', marginBottom:20 }}>{Math.round(progress)}%</div>
          <div style={{ background:'#0d0d12', border:'1px solid rgba(255,255,255,0.05)', borderRadius:10, padding:16, textAlign:'left', maxWidth:400, margin:'0 auto', height:130, overflowY:'auto' }}>
            {logs.map((l,i) => <div key={i} style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11, color:l.ok?'#22c55e':'#63636e', marginBottom:4, display:'flex', gap:8 }}><span>{l.ok?'✓':'—'}</span><span>{l.text}</span></div>)}
          </div>
        </div>
      )}

      {phase==='results' && results && (
        <div>
          <div style={{ background:results.matches.length>0?'rgba(34,197,94,0.05)':'rgba(255,107,53,0.05)', border:`1px solid ${results.matches.length>0?'rgba(34,197,94,0.2)':'rgba(255,107,53,0.2)'}`, borderRadius:16, padding:'18px 24px', display:'flex', alignItems:'center', gap:16, marginBottom:20 }}>
            <div style={{ fontSize:32 }}>{results.matches.length>0?'✅':'🔎'}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700, fontSize:17, color:results.matches.length>0?'#22c55e':'#ff7135' }}>
                {results.matches.length>0?`${results.matches.length} Match${results.matches.length>1?'es':''} Found`:'No Matches Found'}
              </div>
              <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2 }}>
                Scanned {results.total_scanned} records · 📍 {currentLocation}
                {coords && <span style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11, color:'#63636e' }}> · 🌐 {coords}</span>}
              </div>
            </div>
            <button onClick={reset} style={{ padding:'8px 18px', borderRadius:10, border:'1px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.05)', color:'#fff', fontSize:13, cursor:'pointer', fontWeight:600 }}>Try Again</button>
          </div>

          {results.matches.map((m,i) => {
            const col = m.confidence>=80?'#22c55e':m.confidence>=55?'#ffcf52':'#ff4d4d'
            return (
              <div key={m.person_id} style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, padding:'18px 22px', display:'flex', alignItems:'center', gap:18, marginBottom:12 }}>
                <div style={{ position:'relative', flexShrink:0 }}>
                  <img src={`${API_URL}/${m.photo_path}`} alt={m.name} style={{ width:72, height:72, borderRadius:14, objectFit:'cover', border:`2px solid ${col}` }} onError={e=>e.target.style.display='none'}/>
                  <div style={{ position:'absolute', top:-8, left:-8, background:'#6c5dd3', color:'#fff', fontSize:9, fontWeight:700, padding:'2px 6px', borderRadius:6 }}>#{i+1}</div>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:17, marginBottom:6 }}>{m.name}</div>
                  <div style={{ display:'flex', gap:8, marginBottom:8, flexWrap:'wrap' }}>
                    <span style={{ fontSize:11, background:'rgba(255,77,77,0.1)', color:'#ff4d4d', padding:'2px 10px', borderRadius:20, fontWeight:600 }}>📋 Reported: {m.last_seen_location}</span>
                    <span style={{ fontSize:11, background:'rgba(34,197,94,0.1)', color:'#22c55e', padding:'2px 10px', borderRadius:20, fontWeight:600 }}>📍 Detected: {currentLocation}</span>
                  </div>
                  {coords && <div style={{ fontSize:11, color:'#63636e', fontFamily:'IBM Plex Mono,monospace', marginBottom:8 }}>🌐 {coords}</div>}
                  <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:4, height:4, overflow:'hidden' }}>
                    <div style={{ height:'100%', background:`linear-gradient(90deg,${col},${col}88)`, width:`${m.confidence}%`, borderRadius:4, boxShadow:`0 0 8px ${col}` }}/>
                  </div>
                </div>
                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div style={{ fontSize:28, fontWeight:900, color:col, fontStyle:'italic' }}>{m.confidence}%</div>
                  <div style={{ fontSize:10, color:'#63636e', textTransform:'uppercase', letterSpacing:1 }}>Confidence</div>
                </div>
              </div>
            )
          })}

          {results.matches.length > 0 && (
            <div style={{ background:'rgba(108,93,211,0.05)', border:'1px solid rgba(108,93,211,0.15)', borderRadius:16, padding:20, marginTop:8 }}>
              <div style={{ fontSize:11, fontWeight:700, color:'#a0a0ab', textTransform:'uppercase', letterSpacing:1, marginBottom:6 }}>Response Protocol</div>
              <div style={{ fontSize:11, color:'#63636e', marginBottom:14 }}>
                📍 <b style={{ color:'#22c55e' }}>{currentLocation}</b>
                {coords && <span style={{ fontFamily:'IBM Plex Mono,monospace', color:'#63636e' }}> · {coords}</span>}
                &nbsp;&nbsp;📧 <b style={{ color:'#6c5dd3' }}>{DEFAULT_EMAIL}</b>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
                {[
                  { icon:<Shield size={17}/>,   label:'Police',   color:'#ff4d4d', action: alertPolice   },
                  { icon:<Bell size={17}/>,     label:'Family',   color:'#4da3ff', action: alertFamily   },
                  { icon:<MapPin size={17}/>,   label:'Location', color:'#ffcf52', action: alertLocation },
                  { icon:<FileText size={17}/>, label:'PDF',      color:'#22c55e', action: downloadPDF   },
                  { icon:<span style={{fontSize:16}}>📱</span>, label:'WhatsApp', color:'#25d366', action: async()=>{
                    const top=results.matches[0]
                    const res=await fetch(`${API_URL}/api/alert/whatsapp`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({person_id:top.person_id,person_name:top.name,confidence:top.confidence,location:currentLocation,coordinates:coords})})
                    const data=await res.json()
                    if(data.whatsapp_url) window.open(data.whatsapp_url,'_blank')
                    toast.success('📱 WhatsApp opened!')
                  }},
                  { icon:<span style={{fontSize:16}}>✅</span>, label:'Mark Found', color:'#22c55e', action: async()=>{
                    const top=results.matches[0]
                    if(top.confidence>=85){
                      await fetch(`${API_URL}/api/auto-found/${top.person_id}?location=${encodeURIComponent(currentLocation)}&confidence=${top.confidence}`,{method:'POST'})
                      toast.success(`✅ ${top.name} marked as Found!`,{duration:5000})
                    } else { toast.error(`Confidence ${top.confidence}% too low — need 85%+`) }
                  }},
                ].map(b => (
                  <button key={b.label} onClick={b.action} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:8, padding:16, borderRadius:14, border:'1px solid rgba(255,255,255,0.06)', background:'rgba(255,255,255,0.03)', cursor:'pointer', color:b.color, transition:'all .15s' }}>
                    {b.icon}
                    <span style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:1 }}>{b.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
    </div>
  )
}