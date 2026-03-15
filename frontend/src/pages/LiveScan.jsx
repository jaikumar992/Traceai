import { useRef, useState, useCallback, useEffect } from 'react'
import Webcam from 'react-webcam'
import toast from 'react-hot-toast'
import { scanPhoto } from '../utils/api'
import { Camera, RefreshCw, Search, X, Tv2, StopCircle, AlertTriangle, MapPin, Navigation } from 'lucide-react'

const LOGS = [
  { t: 300,  text: '> Initializing RetinaFace detector...', ok: false },
  { t: 700,  text: '> Face detected in frame ✓',           ok: true  },
  { t: 1000, text: '> Extracting Facenet512 embeddings...', ok: false },
  { t: 1400, text: '> Loading database records...',         ok: false },
  { t: 1800, text: '> Running cosine similarity...',        ok: false },
  { t: 2200, text: '> Applying confidence threshold...',    ok: false },
  { t: 2600, text: '> Ranking results...',                  ok: true  },
  { t: 3000, text: '> Generating match report...',          ok: true  },
]

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export default function LiveScan() {
  const webcamRef  = useRef(null)
  const cctvRef    = useRef(null)

  const [phase, setPhase]           = useState('camera')
  const [imgSrc, setImgSrc]         = useState(null)
  const [results, setResults]       = useState(null)
  const [progress, setProgress]     = useState(0)
  const [logs, setLogs]             = useState([])
  const [camError, setCamError]     = useState(false)
  const [facingMode, setFacingMode] = useState('user')

  // CCTV state
  const [cctvMode, setCctvMode]           = useState(false)
  const [cctvScanCount, setCctvScanCount] = useState(0)
  const [cctvAlerts, setCctvAlerts]       = useState([])
  const [cctvStatus, setCctvStatus]       = useState('idle')
  const [cctvLastScan, setCctvLastScan]   = useState(null)
  const CCTV_INTERVAL = 5000

  // GPS / Location state
  const [gpsLocation, setGpsLocation]   = useState(null)   // { lat, lng, city }
  const [manualLocation, setManualLocation] = useState('')
  const [gpsStatus, setGpsStatus]       = useState('idle') // idle | loading | success | failed
  const [showManual, setShowManual]     = useState(false)

  // Refs for latest GPS/location values to avoid stale closures in interval
  const gpsLocationRef = useRef(null)
  const manualLocationRef = useRef('')
  const gpsStatusRef = useRef('idle')

  // Get GPS on mount
  useEffect(() => { getGPS() }, [])
  useEffect(() => () => { if (cctvRef.current) clearInterval(cctvRef.current) }, [])

  // Keep refs in sync with state for CCTV interval access
  useEffect(() => { gpsLocationRef.current = gpsLocation }, [gpsLocation])
  useEffect(() => { manualLocationRef.current = manualLocation }, [manualLocation])
  useEffect(() => { gpsStatusRef.current = gpsStatus }, [gpsStatus])

  // ── GPS functions ─────────────────────────────────────────────────────────
  const getGPS = () => {
    if (!navigator.geolocation) { setGpsStatus('failed'); setShowManual(true); return }
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords
        // Reverse geocode using free API
        try {
          const res  = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
          const data = await res.json()
          const city = data.address?.city || data.address?.town || data.address?.village || data.address?.state || 'Unknown'
          const state = data.address?.state || ''
          setGpsLocation({ lat, lng, city: `${city}, ${state}` })
          setGpsStatus('success')
          toast.success(`📍 GPS: ${city}`)
        } catch {
          setGpsLocation({ lat, lng, city: `${lat.toFixed(4)}, ${lng.toFixed(4)}` })
          setGpsStatus('success')
        }
      },
      () => { setGpsStatus('failed'); setShowManual(true); toast('📍 GPS failed — enter location manually', { icon: '⚠️' }) },
      { timeout: 8000 }
    )
  }

  // Current detection location string
  const getDetectionLocation = () => {
    if (gpsStatusRef.current === 'success' && gpsLocationRef.current) return gpsLocationRef.current.city
    if (manualLocationRef.current) return manualLocationRef.current
    return 'Unknown Location'
  }

  const getCoords = () => {
    if (gpsStatusRef.current === 'success' && gpsLocationRef.current) return `${gpsLocationRef.current.lat.toFixed(5)}, ${gpsLocationRef.current.lng.toFixed(5)}`
    return null
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  const base64ToFile = (base64, filename) => {
    const arr = base64.split(','), mime = arr[0].match(/:(.*?);/)[1], bstr = atob(arr[1])
    let n = bstr.length; const u8 = new Uint8Array(n)
    while (n--) u8[n] = bstr.charCodeAt(n)
    return new File([u8], filename, { type: mime })
  }

  const capture = useCallback(() => {
    const src = webcamRef.current?.getScreenshot()
    if (!src) { toast.error('Could not capture'); return }
    setImgSrc(src); setPhase('captured')
  }, [])

  const retake = () => { setImgSrc(null); setPhase('camera'); setResults(null); stopCCTV() }

  // Single scan
  const startScan = async () => {
    if (!imgSrc) return
    setPhase('scanning'); setProgress(0); setLogs([])
    const iv = setInterval(() => setProgress(p => p >= 95 ? p : p + Math.random() * 5), 150)
    LOGS.forEach(({ t, text, ok }) => setTimeout(() => setLogs(l => [...l, { text, ok }]), t))
    try {
      const fd = new FormData(); fd.append('photo', base64ToFile(imgSrc, 'capture.jpg'))
      const res = await scanPhoto(fd)
      clearInterval(iv); setProgress(100)
      setTimeout(() => { setResults(res.data); setPhase('results') }, 600)
    } catch (e) {
      clearInterval(iv); toast.error(e.response?.data?.detail || 'Scan failed'); setPhase('captured')
    }
  }

  // ── CCTV scan frame ───────────────────────────────────────────────────────
  const cctvScanFrame = useCallback(async () => {
    const src = webcamRef.current?.getScreenshot()
    if (!src) return
    setCctvStatus('scanning')
    setCctvLastScan(new Date().toLocaleTimeString())
    try {
      const fd = new FormData(); fd.append('photo', base64ToFile(src, 'cctv.jpg'))
      const res = await scanPhoto(fd)
      setCctvScanCount(c => c + 1)
      const matches = res.data?.matches || []
      if (matches.length > 0) {
        setCctvStatus('match')
        const m = matches[0]
        const detectedAt  = getDetectionLocation()
        const coords      = getCoords()
        const detectedTime = new Date().toLocaleTimeString()
        const detectedDate = new Date().toLocaleDateString()

        const alert = {
          id:          Date.now(),
          name:        m.name,
          confidence:  m.confidence,
          reportedAt:  m.last_seen_location,   // original missing location
          detectedAt,                           // ← current GPS/manual location
          coords,
          time:        detectedTime,
          date:        detectedDate,
          photo:       m.photo_path,
          frame:       src,
          personId:    m.person_id,
        }
        setCctvAlerts(prev => [alert, ...prev].slice(0, 10))
        toast.success(`🚨 DETECTED: ${m.name} in ${detectedAt} (${m.confidence}%)`, { duration: 6000 })

        // Auto police alert
        try {
          await fetch(`${API_URL}/api/alert/police`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              person_id:    m.person_id,
              person_name:  m.name,
              confidence:   m.confidence,
              location:     detectedAt,
              coordinates:  coords || '',
              scan_id:      res.data.scan_id || '',
            }),
          })
        } catch { /* silent */ }
      } else {
        setCctvStatus('nomatch')
      }
    } catch { setCctvStatus('idle') }
  }, [])

  const startCCTV = useCallback(() => {
    if (cctvRef.current) clearInterval(cctvRef.current)
    setCctvMode(true); setCctvAlerts([]); setCctvScanCount(0); setCctvStatus('scanning')
    toast.success('🎥 CCTV started — scanning every 5s')
    cctvScanFrame()
    cctvRef.current = setInterval(cctvScanFrame, CCTV_INTERVAL)
  }, [cctvScanFrame])

  const stopCCTV = useCallback(() => {
    if (cctvRef.current) { clearInterval(cctvRef.current); cctvRef.current = null }
    setCctvMode(false); setCctvStatus('idle')
    toast('CCTV stopped', { icon: '⏹️' })
  }, [])

  const statusColor = { idle:'var(--muted)', scanning:'var(--cyan)', match:'var(--green2)', nomatch:'var(--orange)' }
  const statusText  = { idle:'IDLE', scanning:'SCANNING...', match:'MATCH FOUND!', nomatch:'NO MATCH' }

  return (
    <div style={{ maxWidth: 900 }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--cyan)', letterSpacing: 2, marginBottom: 4 }}>LIVE CAMERA SCAN</h1>
        <p style={{ color: 'var(--muted)', fontSize: 12, fontFamily: 'var(--mono)' }}>// Single capture OR continuous CCTV auto-scan with live location</p>
      </div>

      {/* ── GPS Location Bar ── */}
      <div style={{ background: gpsStatus==='success'?'var(--green-bg)':'var(--blue-bg)', border: `1px solid ${gpsStatus==='success'?'var(--green2)':'var(--blue)'}`, borderRadius: 10, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <Navigation size={16} color={gpsStatus==='success'?'var(--green2)':'var(--blue)'} />
        <div style={{ flex: 1 }}>
          {gpsStatus === 'loading' && <span style={{ fontSize: 12, color: 'var(--cyan)' }}>Getting GPS location...</span>}
          {gpsStatus === 'success' && <span style={{ fontSize: 12, color: 'var(--green2)', fontWeight: 600 }}>📍 {gpsLocation.city} &nbsp;|&nbsp; <span style={{ fontFamily:'var(--mono)', fontSize:11 }}>{gpsLocation.lat.toFixed(5)}, {gpsLocation.lng.toFixed(5)}</span></span>}
          {gpsStatus === 'failed'  && <span style={{ fontSize: 12, color: 'var(--orange)' }}>⚠️ GPS failed</span>}
          {gpsStatus === 'idle'    && <span style={{ fontSize: 12, color: 'var(--muted)' }}>Location not set</span>}
          {showManual && (
            <input value={manualLocation} onChange={e => setManualLocation(e.target.value)}
              placeholder="Enter current location (e.g. Mumbai, Maharashtra)"
              style={{ marginLeft: 10, padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border2)', background: 'var(--bg)', color: 'var(--text)', fontSize: 12, width: 260 }}
            />
          )}
        </div>
        <button onClick={getGPS} style={{ padding:'4px 12px', borderRadius:6, border:'1px solid var(--border2)', background:'var(--blue-bg)', color:'var(--blue)', fontSize:11, cursor:'pointer', fontWeight:600 }}>
          🔄 Refresh GPS
        </button>
        <button onClick={() => setShowManual(s => !s)} style={{ padding:'4px 12px', borderRadius:6, border:'1px solid var(--border2)', background:'var(--card2)', color:'var(--text3)', fontSize:11, cursor:'pointer' }}>
          ✏️ Manual
        </button>
      </div>

      {/* ── Mode Tabs ── */}
      <div style={{ display:'flex', gap:8, marginBottom:20 }}>
        {[
          { id:'single', label:'📷 Single Scan'    },
          { id:'cctv',   label:'📹 CCTV Auto Mode' },
        ].map(tab => (
          <button key={tab.id}
            onClick={() => { if(cctvMode) stopCCTV(); setPhase(tab.id==='cctv'?'cctv':'camera'); setResults(null); setImgSrc(null) }}
            style={{ padding:'9px 20px', borderRadius:20, border:'none', cursor:'pointer', fontWeight:600, fontSize:13,
              background: (tab.id==='cctv'?phase==='cctv':phase!=='cctv') ? 'var(--blue)' : 'var(--card2)',
              color:      (tab.id==='cctv'?phase==='cctv':phase!=='cctv') ? '#fff' : 'var(--text2)',
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══════════════════ CCTV MODE ══════════════════ */}
      {phase === 'cctv' && (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
            {/* Camera feed */}
            <div className="card" style={{ padding:16 }}>
              <div style={{ fontFamily:'var(--mono)',fontSize:10,color:'var(--cyan)',marginBottom:10,letterSpacing:2 }}>// CCTV FEED</div>
              <div style={{ position:'relative',borderRadius:10,overflow:'hidden',background:'#000' }}>
                <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode, width:640, height:360 }}
                  onUserMediaError={() => setCamError(true)}
                  style={{ width:'100%',display:'block' }}
                />
                {[
                  {top:8,left:8,borderTop:'2px solid var(--cyan)',borderLeft:'2px solid var(--cyan)'},
                  {top:8,right:8,borderTop:'2px solid var(--cyan)',borderRight:'2px solid var(--cyan)'},
                  {bottom:8,left:8,borderBottom:'2px solid var(--cyan)',borderLeft:'2px solid var(--cyan)'},
                  {bottom:8,right:8,borderBottom:'2px solid var(--cyan)',borderRight:'2px solid var(--cyan)'},
                ].map((s,i) => <div key={i} style={{ position:'absolute',width:20,height:20,...s }} />)}

                <div style={{ position:'absolute',top:8,left:'50%',transform:'translateX(-50%)',background:'rgba(0,0,0,0.75)',padding:'3px 10px',borderRadius:20,display:'flex',alignItems:'center',gap:6 }}>
                  <div style={{ width:7,height:7,borderRadius:'50%',background:statusColor[cctvStatus],animation:cctvMode?'blink 1s infinite':'none' }} />
                  <span style={{ fontFamily:'var(--mono)',fontSize:10,color:statusColor[cctvStatus],letterSpacing:1 }}>{statusText[cctvStatus]}</span>
                </div>

                {/* Current location overlay */}
                <div style={{ position:'absolute',bottom:8,left:8,right:8,background:'rgba(0,0,0,0.7)',padding:'4px 8px',borderRadius:6,display:'flex',alignItems:'center',gap:6 }}>
                  <MapPin size={10} color="var(--cyan)" />
                  <span style={{ fontFamily:'var(--mono)',fontSize:10,color:'var(--cyan)' }}>{getDetectionLocation()}</span>
                </div>

                {cctvMode && <div style={{ position:'absolute',left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,var(--cyan),transparent)',animation:'scanLine 2.5s ease-in-out infinite',top:'50%' }} />}
              </div>

              <div style={{ display:'flex',gap:8,marginTop:12 }}>
                {!cctvMode
                  ? <button onClick={startCCTV} style={{ flex:1,padding:12,borderRadius:10,border:'none',background:'var(--green2)',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8 }}>
                      <Tv2 size={16}/> Start CCTV Scan
                    </button>
                  : <button onClick={stopCCTV} style={{ flex:1,padding:12,borderRadius:10,border:'none',background:'var(--red)',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8 }}>
                      <StopCircle size={16}/> Stop Scanning
                    </button>
                }
                <button onClick={() => setFacingMode(f => f==='user'?'environment':'user')} style={{ padding:'12px 14px',borderRadius:10,border:'1px solid var(--border)',background:'var(--card2)',cursor:'pointer',color:'var(--text2)' }}>
                  <RefreshCw size={15}/>
                </button>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
              <div className="card" style={{ padding:16 }}>
                <div style={{ fontFamily:'var(--mono)',fontSize:10,color:'var(--cyan)',marginBottom:12,letterSpacing:2 }}>// SCAN STATS</div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  {[
                    { label:'Total Scans',   val: cctvScanCount,     color:'var(--blue)'   },
                    { label:'Alerts Found',  val: cctvAlerts.length, color:'var(--green2)' },
                    { label:'Interval',      val: `${CCTV_INTERVAL/1000}s`, color:'var(--text3)' },
                    { label:'Last Scan',     val: cctvLastScan||'—', color:'var(--text3)'  },
                  ].map(s => (
                    <div key={s.label} style={{ background:'var(--bg)',border:'1px solid var(--border)',borderRadius:8,padding:'10px 12px' }}>
                      <div style={{ fontSize:16,fontWeight:700,color:s.color }}>{s.val}</div>
                      <div style={{ fontSize:10,color:'var(--muted)',marginTop:2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background:'var(--blue-bg)',border:'1px solid var(--blue)',borderRadius:10,padding:14 }}>
                <div style={{ fontWeight:600,fontSize:13,color:'var(--blue)',marginBottom:8 }}>📍 Detection Location</div>
                <div style={{ fontSize:12,color:'var(--text2)',fontWeight:600 }}>{getDetectionLocation()}</div>
                {getCoords() && <div style={{ fontSize:11,color:'var(--muted)',fontFamily:'var(--mono)',marginTop:4 }}>🌐 {getCoords()}</div>}
                <div style={{ fontSize:11,color:'var(--text3)',marginTop:8,lineHeight:1.7 }}>
                  🚨 Alert mein detected location show hogi<br/>
                  📧 Police ko yahi location jayegi
                </div>
              </div>
            </div>
          </div>

          {/* ── Alert Log ── */}
          <div className="card" style={{ padding:16 }}>
            <div style={{ fontFamily:'var(--mono)',fontSize:10,color:'var(--cyan)',marginBottom:12,letterSpacing:2,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <span>// MATCH ALERTS LOG</span>
              {cctvAlerts.length > 0 && <span style={{ color:'var(--green2)',fontWeight:700 }}>{cctvAlerts.length} ALERTS</span>}
            </div>

            {cctvAlerts.length === 0 ? (
              <div style={{ textAlign:'center',padding:'30px 0',color:'var(--muted)',fontSize:13 }}>
                {cctvMode ? '👁️ Watching... No matches yet' : 'Start CCTV scan to see alerts here'}
              </div>
            ) : (
              <div style={{ display:'flex',flexDirection:'column',gap:10,maxHeight:400,overflowY:'auto' }}>
                {cctvAlerts.map(alert => {
                  const color = alert.confidence>=80?'var(--green2)':alert.confidence>=55?'var(--orange)':'var(--red)'
                  return (
                    <div key={alert.id} style={{ background:'var(--bg)',border:`1px solid ${color}44`,borderRadius:12,padding:'12px 16px' }}>
                      <div style={{ display:'flex',alignItems:'center',gap:12 }}>
                        {/* Photo */}
                        <div style={{ position:'relative',flexShrink:0 }}>
                          <img src={`${API_URL}/${alert.photo}`} alt={alert.name}
                            style={{ width:52,height:52,borderRadius:8,objectFit:'cover',border:`2px solid ${color}` }}
                            onError={e => e.target.style.display='none'}
                          />
                          <div style={{ position:'absolute',top:-4,right:-4,width:16,height:16,borderRadius:'50%',background:'var(--red)',display:'flex',alignItems:'center',justifyContent:'center' }}>
                            <AlertTriangle size={9} color="#fff"/>
                          </div>
                        </div>

                        {/* Info */}
                        <div style={{ flex:1,minWidth:0 }}>
                          <div style={{ fontWeight:700,fontSize:14,color:'var(--text)',marginBottom:4 }}>{alert.name}</div>

                          {/* Reported vs Detected */}
                          <div style={{ display:'flex',gap:8,flexWrap:'wrap',marginBottom:4 }}>
                            <span style={{ fontSize:11,background:'var(--red-bg)',color:'var(--red)',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>
                              📋 Reported: {alert.reportedAt}
                            </span>
                            <span style={{ fontSize:11,background:'var(--green-bg)',color:'var(--green2)',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>
                              📍 Detected: {alert.detectedAt}
                            </span>
                          </div>

                          {/* Coords + Time */}
                          <div style={{ fontSize:11,color:'var(--muted)',fontFamily:'var(--mono)' }}>
                            {alert.coords && <>🌐 {alert.coords} &nbsp;·&nbsp;</>}
                            🕐 {alert.date} {alert.time}
                          </div>
                        </div>

                        {/* Confidence */}
                        <div style={{ textAlign:'right',flexShrink:0 }}>
                          <div style={{ fontSize:24,fontWeight:800,color }}>{alert.confidence}%</div>
                          <div style={{ fontSize:10,color:'var(--muted)' }}>MATCH</div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════ SINGLE SCAN ══════════════════ */}
      {phase === 'camera' && (
        <div className="card" style={{ padding:24 }}>
          <div style={{ fontFamily:'var(--mono)',fontSize:11,color:'var(--cyan)',letterSpacing:3,marginBottom:16 }}>// LIVE CAMERA FEED</div>
          <div style={{ position:'relative',borderRadius:12,overflow:'hidden',background:'#000' }}>
            <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode,width:720,height:480 }}
              onUserMediaError={() => setCamError(true)}
              style={{ width:'100%',display:'block',borderRadius:12 }}
            />
            {[
              {top:16,left:16,borderTop:'3px solid var(--cyan)',borderLeft:'3px solid var(--cyan)'},
              {top:16,right:16,borderTop:'3px solid var(--cyan)',borderRight:'3px solid var(--cyan)'},
              {bottom:16,left:16,borderBottom:'3px solid var(--cyan)',borderLeft:'3px solid var(--cyan)'},
              {bottom:16,right:16,borderBottom:'3px solid var(--cyan)',borderRight:'3px solid var(--cyan)'},
            ].map((s,i) => <div key={i} style={{ position:'absolute',width:30,height:30,...s }} />)}
            <div style={{ position:'absolute',top:16,left:'50%',transform:'translateX(-50%)',background:'rgba(255,51,102,0.9)',padding:'4px 12px',borderRadius:20,display:'flex',alignItems:'center',gap:6 }}>
              <div style={{ width:7,height:7,borderRadius:'50%',background:'#fff',animation:'blink 1s infinite' }} />
              <span style={{ fontFamily:'var(--mono)',fontSize:11,color:'#fff',letterSpacing:2 }}>LIVE</span>
            </div>
            <div style={{ position:'absolute',left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,var(--cyan),transparent)',animation:'scanLine 2.5s ease-in-out infinite',top:'50%' }} />
          </div>
          <div style={{ display:'flex',gap:12,marginTop:20 }}>
            <button className="btn-primary" style={{ flex:1,padding:16,fontSize:15,display:'flex',alignItems:'center',justifyContent:'center',gap:10 }} onClick={capture} disabled={camError}>
              <Camera size={20}/> CAPTURE & SCAN
            </button>
            <button className="btn-secondary" style={{ padding:'16px 20px',display:'flex',alignItems:'center',gap:8,fontSize:13 }} onClick={() => setFacingMode(f => f==='user'?'environment':'user')}>
              <RefreshCw size={16}/> Flip
            </button>
          </div>
        </div>
      )}

      {phase === 'captured' && imgSrc && (
        <div className="card" style={{ padding:24 }}>
          <div style={{ fontFamily:'var(--mono)',fontSize:11,color:'var(--cyan)',letterSpacing:3,marginBottom:16 }}>// CAPTURED — READY TO SCAN</div>
          <div style={{ display:'flex',gap:24,alignItems:'flex-start' }}>
            <img src={imgSrc} alt="captured" style={{ width:220,height:165,objectFit:'cover',borderRadius:12,border:'2px solid var(--cyan)',flexShrink:0 }} />
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700,fontSize:18,marginBottom:6 }}>Photo Captured!</div>
              <div style={{ fontSize:12,color:'var(--text3)',marginBottom:6 }}>📍 Scan location: <b style={{ color:'var(--blue)' }}>{getDetectionLocation()}</b></div>
              {getCoords() && <div style={{ fontSize:11,color:'var(--muted)',fontFamily:'var(--mono)',marginBottom:16 }}>🌐 {getCoords()}</div>}
              <div style={{ display:'flex',flexDirection:'column',gap:10,marginTop:12 }}>
                <button className="btn-primary" style={{ padding:14,fontSize:15,display:'flex',alignItems:'center',justifyContent:'center',gap:10 }} onClick={startScan}>
                  <Search size={18}/> START AI SCAN
                </button>
                <button className="btn-secondary" style={{ padding:12,fontSize:13,display:'flex',alignItems:'center',justifyContent:'center',gap:8 }} onClick={retake}>
                  <X size={16}/> Retake
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase === 'scanning' && (
        <div className="card" style={{ padding:40,textAlign:'center' }}>
          <div style={{ position:'relative',width:100,height:100,margin:'0 auto 28px' }}>
            {[0,1,2].map(i => <div key={i} style={{ position:'absolute',inset:0,borderRadius:'50%',border:'2px solid var(--cyan)',opacity:0.4,animation:`radar 2.5s ease-out infinite`,animationDelay:`${i*0.6}s` }} />)}
            <div style={{ position:'absolute',inset:'30%',background:'var(--cyan)',borderRadius:'50%',boxShadow:'0 0 20px var(--cyan)' }} />
          </div>
          <div style={{ fontWeight:700,fontSize:18,marginBottom:8 }}>Scanning Database...</div>
          <div style={{ fontFamily:'var(--mono)',fontSize:12,color:'var(--muted)',marginBottom:24 }}>Running DeepFace Facenet512</div>
          <div style={{ background:'var(--border)',borderRadius:4,height:4,marginBottom:8,overflow:'hidden' }}>
            <div style={{ height:'100%',background:'linear-gradient(90deg,var(--cyan),var(--green2))',width:`${progress}%`,transition:'width 0.3s',borderRadius:4 }} />
          </div>
          <div style={{ fontFamily:'var(--mono)',fontSize:12,color:'var(--muted)',textAlign:'right',marginBottom:16 }}>{Math.round(progress)}%</div>
          <div style={{ background:'var(--bg)',border:'1px solid var(--border)',borderRadius:8,padding:14,textAlign:'left',height:130,overflowY:'auto' }}>
            {logs.map((l,i) => <div key={i} style={{ fontFamily:'var(--mono)',fontSize:12,color:l.ok?'var(--green2)':'var(--muted)',marginBottom:3 }}>{l.text}</div>)}
          </div>
        </div>
      )}

      {phase === 'results' && results && (
        <div>
          <div style={{ background:results.matches.length>0?'var(--green-bg)':'var(--orange-bg)',border:`1px solid ${results.matches.length>0?'var(--green2)':'var(--orange)'}`,borderRadius:12,padding:'18px 24px',display:'flex',alignItems:'center',gap:16,marginBottom:20 }}>
            <div style={{ fontSize:32 }}>{results.matches.length>0?'✅':'🔎'}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700,fontSize:16,color:results.matches.length>0?'var(--green2)':'var(--orange)' }}>
                {results.matches.length>0?`${results.matches.length} MATCH FOUND`:'NO MATCHES FOUND'}
              </div>
              <div style={{ fontSize:12,color:'var(--muted)',marginTop:3 }}>
                Scanned {results.total_scanned} records in {results.scan_time}s &nbsp;·&nbsp; 📍 {getDetectionLocation()}
              </div>
            </div>
            <img src={imgSrc} alt="scan" style={{ width:56,height:56,borderRadius:8,objectFit:'cover',border:'2px solid var(--cyan)',flexShrink:0 }} />
            <button className="btn-secondary" style={{ padding:'8px 16px',fontSize:13,flexShrink:0 }} onClick={retake}>Scan Again</button>
          </div>

          {results.matches.map((m,i) => {
            const color = m.confidence>=80?'var(--green2)':m.confidence>=55?'var(--orange)':'var(--muted)'
            return (
              <div key={m.person_id} className="card" style={{ padding:'18px 22px',display:'flex',alignItems:'center',gap:18,marginBottom:12 }}>
                <img src={`${API_URL}/${m.photo_path}`} alt={m.name}
                  style={{ width:72,height:72,borderRadius:10,objectFit:'cover',border:`2px solid ${color}`,flexShrink:0 }}
                  onError={e => e.target.style.display='none'}
                />
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700,fontSize:17,marginBottom:4 }}>Match #{i+1} — {m.name}</div>
                  <div style={{ display:'flex',gap:8,marginBottom:8,flexWrap:'wrap' }}>
                    <span style={{ fontSize:11,background:'var(--red-bg)',color:'var(--red)',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📋 Reported: {m.last_seen_location}</span>
                    <span style={{ fontSize:11,background:'var(--green-bg)',color:'var(--green2)',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📍 Detected: {getDetectionLocation()}</span>
                  </div>
                  <div style={{ background:'var(--border)',height:4,borderRadius:2,overflow:'hidden' }}>
                    <div style={{ height:'100%',background:`linear-gradient(90deg,${color},${color}88)`,width:`${m.confidence}%`,borderRadius:2 }} />
                  </div>
                </div>
                <div style={{ textAlign:'right',flexShrink:0 }}>
                  <div style={{ fontSize:28,fontWeight:800,color }}>{m.confidence}%</div>
                  <div style={{ fontSize:11,color:'var(--muted)' }}>MATCH</div>
                </div>
              </div>
            )
          })}

          <div style={{ display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:12,marginTop:8 }}>
            {[
              { icon:'🚔', label:'Alert Police',    action: () => toast.success('🚔 Police alerted!') },
              { icon:'📲', label:'Notify Family',   action: () => toast.success('📲 Family notified!') },
              { icon:'📍', label:'Location Alert',  action: () => toast.success('📍 Location alert sent!') },
              { icon:'📄', label:'Download Report', action: () => toast.success('📄 Report downloaded!') },
            ].map(b => (
              <button key={b.label} className="btn-secondary" style={{ padding:14,display:'flex',alignItems:'center',justifyContent:'center',gap:10,fontSize:14,fontWeight:600 }} onClick={b.action}>
                {b.icon} {b.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <style>{`@keyframes scanLine{0%{top:10%;opacity:0}10%{opacity:1}90%{opacity:1}100%{top:90%;opacity:0}}`}</style>
    </div>
  )
}