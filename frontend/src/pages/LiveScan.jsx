import { useRef, useState, useCallback, useEffect } from 'react'
import Webcam from 'react-webcam'
import toast from 'react-hot-toast'
import { scanPhoto } from '../utils/api'
import { Camera, RefreshCw, Tv2, StopCircle, AlertTriangle, MapPin, Navigation, Shield, Bell, Route } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const INTERVAL = 5000

export default function LiveScan() {
  const navigate  = useNavigate()
  const webcamRef = useRef(null)
  const cctvRef   = useRef(null)

  const [phase, setPhase]         = useState('camera')
  const [imgSrc, setImgSrc]       = useState(null)
  const [results, setResults]     = useState(null)
  const [progress, setProgress]   = useState(0)
  const [logs, setLogs]           = useState([])
  const [camError, setCamError]   = useState(false)
  const [facingMode, setFacingMode] = useState('user')

  // CCTV
  const [cctvMode, setCctvMode]     = useState(false)
  const [scanCount, setScanCount]   = useState(0)
  const [alerts, setAlerts]         = useState([])
  const [cctvStatus, setCctvStatus] = useState('idle')
  const [lastScan, setLastScan]     = useState(null)

  // GPS
  const [gpsLocation, setGpsLocation] = useState(null)
  const [manualLoc, setManualLoc]     = useState('')
  const [gpsStatus, setGpsStatus]     = useState('idle')
  const [showManual, setShowManual]   = useState(false)

  useEffect(() => { getGPS() }, [])
  useEffect(() => () => { if (cctvRef.current) clearInterval(cctvRef.current) }, [])

  const getGPS = () => {
    if (!navigator.geolocation) { setGpsStatus('failed'); setShowManual(true); return }
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
          const d = await r.json()
          const city  = d.address?.city || d.address?.town || d.address?.village || d.address?.state || 'Unknown'
          const state = d.address?.state || ''
          setGpsLocation({ lat, lng, city:`${city}, ${state}` })
          setGpsStatus('success')
          toast.success(`📍 GPS: ${city}`)
        } catch {
          setGpsLocation({ lat, lng, city:`${lat.toFixed(4)}, ${lng.toFixed(4)}` })
          setGpsStatus('success')
        }
      },
      () => { setGpsStatus('failed'); setShowManual(true) },
      { timeout:8000 }
    )
  }

  const detectedAt  = () => gpsStatus==='success' && gpsLocation ? gpsLocation.city : manualLoc || 'Unknown Location'
  const coords      = () => gpsStatus==='success' && gpsLocation ? `${gpsLocation.lat.toFixed(5)}, ${gpsLocation.lng.toFixed(5)}` : null

  const b64toFile = (b64, name) => {
    const arr=b64.split(','), mime=arr[0].match(/:(.*?);/)[1], bstr=atob(arr[1])
    let n=bstr.length; const u8=new Uint8Array(n)
    while(n--) u8[n]=bstr.charCodeAt(n)
    return new File([u8], name, {type:mime})
  }

  const capture = useCallback(() => {
    const src = webcamRef.current?.getScreenshot()
    if (!src) { toast.error('Camera not ready'); return }
    setImgSrc(src); setPhase('captured')
  }, [])

  const retake = () => { setImgSrc(null); setPhase('camera'); setResults(null) }

  const startScan = async () => {
    setPhase('scanning'); setProgress(0); setLogs([])
    const LOGS=[
      {t:300,text:'Detecting faces...',ok:false},{t:700,text:'Face found ✓',ok:true},
      {t:1000,text:'Extracting embeddings...',ok:false},{t:1800,text:'Matching database...',ok:false},
      {t:2500,text:'Ranking results...',ok:true},
    ]
    const iv = setInterval(()=>setProgress(p=>p>=95?p:p+Math.random()*5),150)
    LOGS.forEach(({t,text,ok})=>setTimeout(()=>setLogs(l=>[...l,{text,ok}]),t))
    try {
      const fd=new FormData(); fd.append('photo',b64toFile(imgSrc,'capture.jpg'))
      const res=await scanPhoto(fd)
      clearInterval(iv); setProgress(100)
      setTimeout(()=>{setResults(res.data); setPhase('results')},600)
    } catch(e) {
      clearInterval(iv); toast.error('Scan failed'); setPhase('captured')
    }
  }

  const cctvFrame = useCallback(async () => {
    const src=webcamRef.current?.getScreenshot()
    if(!src) return
    setCctvStatus('scanning'); setLastScan(new Date().toLocaleTimeString())
    try {
      const fd=new FormData(); fd.append('photo',b64toFile(src,'cctv.jpg'))
      const res=await scanPhoto(fd)
      setScanCount(c=>c+1)
      const matches=res.data?.matches||[]
      if(matches.length>0) {
        setCctvStatus('match')
        const m=matches[0]
        const alert={
          id:Date.now(), name:m.name, confidence:m.confidence,
          reportedAt:m.last_seen_location, detectedAt:detectedAt(),
          coords:coords(), time:new Date().toLocaleTimeString(),
          date:new Date().toLocaleDateString(), photo:m.photo_path, personId:m.person_id,
        }
        setAlerts(prev=>[alert,...prev].slice(0,10))
        toast.success(`🚨 MATCH: ${m.name} in ${detectedAt()} (${m.confidence}%)`,{duration:6000})
        try {
          await fetch(`${API_URL}/api/alert/police`,{
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({ person_id:m.person_id, person_name:m.name,
              confidence:m.confidence, location:detectedAt(), coordinates:coords()||'', scan_id:res.data.scan_id||'' })
          })
        } catch{}
      } else { setCctvStatus('nomatch') }
    } catch { setCctvStatus('idle') }
  }, [gpsLocation, manualLoc, gpsStatus])

  const startCCTV = useCallback(() => {
    if(cctvRef.current) clearInterval(cctvRef.current)
    setCctvMode(true); setAlerts([]); setScanCount(0); setCctvStatus('scanning')
    toast.success('🎥 CCTV started — scanning every 5s')
    cctvFrame()
    cctvRef.current=setInterval(cctvFrame,INTERVAL)
  },[cctvFrame])

  const stopCCTV = useCallback(() => {
    if(cctvRef.current){clearInterval(cctvRef.current);cctvRef.current=null}
    setCctvMode(false); setCctvStatus('idle')
    toast('CCTV stopped',{icon:'⏹️'})
  },[])

  const statusColor={idle:'#63636e',scanning:'#6c5dd3',match:'#22c55e',nomatch:'#ffcf52'}
  const statusText={idle:'IDLE',scanning:'SCANNING...',match:'MATCH!',nomatch:'NO MATCH'}

  return (
    <div style={{ maxWidth:900, margin:"0 auto" }}>
      <div style={{ marginBottom:20 }}>
        <h1 style={{ fontSize:24, fontWeight:800, color:'#6c5dd3', letterSpacing:1, marginBottom:4 }}>LIVE CAMERA SCAN</h1>
        <p style={{ color:'#63636e', fontSize:12, fontFamily:'IBM Plex Mono,monospace' }}>// Single scan OR continuous CCTV auto-mode with GPS</p>
      </div>

      {/* GPS Bar */}
      <div style={{ background: gpsStatus==='success'?'rgba(34,197,94,0.05)':'rgba(108,93,211,0.05)', border:`1px solid ${gpsStatus==='success'?'rgba(34,197,94,0.2)':'rgba(108,93,211,0.2)'}`, borderRadius:12, padding:'10px 16px', marginBottom:16, display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
        <Navigation size={15} color={gpsStatus==='success'?'#22c55e':'#6c5dd3'}/>
        <div style={{ flex:1, fontSize:12 }}>
          {gpsStatus==='loading' && <span style={{ color:'#6c5dd3' }}>Getting GPS location...</span>}
          {gpsStatus==='success' && <span style={{ color:'#22c55e', fontWeight:600 }}>📍 {gpsLocation.city} &nbsp;|&nbsp; <span style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11 }}>{gpsLocation.lat.toFixed(5)}, {gpsLocation.lng.toFixed(5)}</span></span>}
          {gpsStatus==='failed'  && <span style={{ color:'#ffcf52' }}>⚠️ GPS failed</span>}
          {showManual && <input value={manualLoc} onChange={e=>setManualLoc(e.target.value)} placeholder="Enter location manually..." style={{ marginLeft:10, padding:'4px 10px', borderRadius:6, border:'1px solid rgba(255,255,255,0.1)', background:'rgba(255,255,255,0.05)', color:'#fff', fontSize:12, outline:'none', width:240 }}/>}
        </div>
        <button onClick={getGPS} style={{ padding:'4px 12px', borderRadius:6, border:'1px solid rgba(255,255,255,0.1)', background:'rgba(108,93,211,0.1)', color:'#6c5dd3', fontSize:11, cursor:'pointer', fontWeight:600 }}>🔄 GPS</button>
        <button onClick={()=>setShowManual(s=>!s)} style={{ padding:'4px 12px', borderRadius:6, border:'1px solid rgba(255,255,255,0.08)', background:'transparent', color:'#a0a0ab', fontSize:11, cursor:'pointer' }}>✏️ Manual</button>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:20 }}>
        {[['📷 Single Scan','camera'],['📹 CCTV Auto Mode','cctv']].map(([l,t])=>(
          <button key={t} onClick={()=>{if(cctvMode)stopCCTV();setPhase(t==='cctv'?'cctv':'camera');setResults(null);setImgSrc(null)}}
            style={{ padding:'8px 20px', borderRadius:20, border:'none', cursor:'pointer', fontWeight:700, fontSize:13, transition:'all .15s',
              background:(t==='cctv'?phase==='cctv':phase!=='cctv')?'#6c5dd3':'rgba(255,255,255,0.05)',
              color:(t==='cctv'?phase==='cctv':phase!=='cctv')?'#fff':'#a0a0ab' }}>
            {l}
          </button>
        ))}
      </div>

      {/* CCTV MODE */}
      {phase==='cctv' && (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
            {/* Camera */}
            <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, padding:16 }}>
              <div style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:10, color:'#6c5dd3', marginBottom:10, letterSpacing:2 }}>// CCTV FEED</div>
              <div style={{ position:'relative', borderRadius:12, overflow:'hidden', background:'#000' }}>
                <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg"
                  videoConstraints={{ facingMode, width:640, height:360 }}
                  onUserMediaError={()=>setCamError(true)}
                  style={{ width:'100%', display:'block' }}/>
                {[{top:8,left:8,borderTop:'2px solid #6c5dd3',borderLeft:'2px solid #6c5dd3'},
                  {top:8,right:8,borderTop:'2px solid #6c5dd3',borderRight:'2px solid #6c5dd3'},
                  {bottom:8,left:8,borderBottom:'2px solid #6c5dd3',borderLeft:'2px solid #6c5dd3'},
                  {bottom:8,right:8,borderBottom:'2px solid #6c5dd3',borderRight:'2px solid #6c5dd3'},
                ].map((s,i)=><div key={i} style={{ position:'absolute',width:20,height:20,...s }}/>)}
                <div style={{ position:'absolute',top:8,left:'50%',transform:'translateX(-50%)',background:'rgba(0,0,0,0.7)',padding:'3px 10px',borderRadius:20,display:'flex',alignItems:'center',gap:6 }}>
                  <div style={{ width:7,height:7,borderRadius:'50%',background:statusColor[cctvStatus],animation:cctvMode?'blink 1s infinite':'none' }}/>
                  <span style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:10,color:statusColor[cctvStatus],letterSpacing:1 }}>{statusText[cctvStatus]}</span>
                </div>
                <div style={{ position:'absolute',bottom:8,left:8,right:8,background:'rgba(0,0,0,0.7)',padding:'4px 8px',borderRadius:6,display:'flex',alignItems:'center',gap:6 }}>
                  <MapPin size={10} color="#6c5dd3"/>
                  <span style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:10,color:'#6c5dd3' }}>{detectedAt()}</span>
                </div>
                {cctvMode && <div style={{ position:'absolute',left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,#6c5dd3,transparent)',animation:'scanLine 2.5s ease-in-out infinite',top:'50%' }}/>}
              </div>
              <div style={{ display:'flex',gap:8,marginTop:12 }}>
                {!cctvMode
                  ? <button onClick={startCCTV} style={{ flex:1,padding:12,borderRadius:10,border:'none',background:'#22c55e',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8 }}><Tv2 size={16}/> Start CCTV Scan</button>
                  : <button onClick={stopCCTV}  style={{ flex:1,padding:12,borderRadius:10,border:'none',background:'#ff4d4d',color:'#fff',fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8 }}><StopCircle size={16}/> Stop Scanning</button>
                }
                <button onClick={()=>setFacingMode(f=>f==='user'?'environment':'user')} style={{ padding:'12px 14px',borderRadius:10,border:'1px solid rgba(255,255,255,0.08)',background:'transparent',cursor:'pointer',color:'#a0a0ab' }}><RefreshCw size={15}/></button>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
              <div style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:16,padding:16 }}>
                <div style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:10,color:'#6c5dd3',marginBottom:12,letterSpacing:2 }}>// SCAN STATS</div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  {[{label:'Total Scans',val:scanCount,color:'#6c5dd3'},{label:'Alerts',val:alerts.length,color:'#22c55e'},{label:'Interval',val:`${INTERVAL/1000}s`,color:'#a0a0ab'},{label:'Last Scan',val:lastScan||'—',color:'#a0a0ab'}].map(s=>(
                    <div key={s.label} style={{ background:'rgba(255,255,255,0.03)',border:'1px solid rgba(255,255,255,0.05)',borderRadius:10,padding:'10px 12px' }}>
                      <div style={{ fontSize:16,fontWeight:700,color:s.color }}>{s.val}</div>
                      <div style={{ fontSize:10,color:'#63636e',marginTop:2 }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ background:'rgba(108,93,211,0.05)',border:'1px solid rgba(108,93,211,0.2)',borderRadius:12,padding:14 }}>
                <div style={{ fontWeight:600,fontSize:13,color:'#6c5dd3',marginBottom:8 }}>📍 Detection Location</div>
                <div style={{ fontSize:13,fontWeight:700,color:'#fff',marginBottom:4 }}>{detectedAt()}</div>
                {coords() && <div style={{ fontSize:11,color:'#63636e',fontFamily:'IBM Plex Mono,monospace' }}>🌐 {coords()}</div>}
                <div style={{ fontSize:11,color:'#a0a0ab',marginTop:8,lineHeight:1.7 }}>🚨 Match mein yahi location show hogi<br/>📧 Police ko auto email jayegi</div>
              </div>
            </div>
          </div>

          {/* Alert Log */}
          <div style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:16,padding:16 }}>
            <div style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:10,color:'#6c5dd3',marginBottom:12,letterSpacing:2,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <span>// MATCH ALERTS LOG</span>
              {alerts.length>0 && <span style={{ color:'#22c55e',fontWeight:700 }}>{alerts.length} ALERTS</span>}
            </div>
            {alerts.length===0 ? (
              <div style={{ textAlign:'center',padding:'28px 0',color:'#63636e',fontSize:13 }}>{cctvMode?'👁️ Watching...':'Start CCTV to see alerts'}</div>
            ) : (
              <div style={{ display:'flex',flexDirection:'column',gap:10,maxHeight:360,overflowY:'auto' }}>
                {alerts.map(alert => {
                  const col=alert.confidence>=80?'#22c55e':alert.confidence>=55?'#ffcf52':'#ff4d4d'
                  return (
                    <div key={alert.id} style={{ background:'rgba(255,255,255,0.02)',border:`1px solid ${col}33`,borderRadius:12,padding:'12px 16px' }}>
                      <div style={{ display:'flex',alignItems:'center',gap:12,marginBottom:8 }}>
                        <div style={{ position:'relative',flexShrink:0 }}>
                          <img src={`${API_URL}/${alert.photo}`} alt={alert.name}
                            style={{ width:48,height:48,borderRadius:10,objectFit:'cover',border:`2px solid ${col}` }}
                            onError={e=>e.target.style.display='none'}/>
                          <div style={{ position:'absolute',top:-4,right:-4,width:16,height:16,borderRadius:'50%',background:'#ff4d4d',display:'flex',alignItems:'center',justifyContent:'center' }}>
                            <AlertTriangle size={8} color="#fff"/>
                          </div>
                        </div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:700,fontSize:14 }}>{alert.name}</div>
                          <div style={{ display:'flex',gap:6,marginTop:4,flexWrap:'wrap' }}>
                            <span style={{ fontSize:10,background:'rgba(255,77,77,0.1)',color:'#ff4d4d',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📋 {alert.reportedAt}</span>
                            <span style={{ fontSize:10,background:'rgba(34,197,94,0.1)',color:'#22c55e',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📍 {alert.detectedAt}</span>
                          </div>
                          {alert.coords && <div style={{ fontSize:10,color:'#63636e',fontFamily:'IBM Plex Mono,monospace',marginTop:4 }}>🌐 {alert.coords} · 🕐 {alert.time}</div>}
                        </div>
                        <div style={{ textAlign:'right',flexShrink:0 }}>
                          <div style={{ fontSize:22,fontWeight:800,color:col }}>{alert.confidence}%</div>
                          <div style={{ fontSize:9,color:'#63636e' }}>MATCH</div>
                        </div>
                      </div>
                      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginTop:4 }}>
                        <button onClick={async()=>{
                          try{
                            await fetch(`${API_URL}/api/alert/police`,{method:'POST',headers:{'Content-Type':'application/json'},
                              body:JSON.stringify({person_id:alert.personId,person_name:alert.name,confidence:alert.confidence,location:alert.detectedAt,coordinates:alert.coords||'',scan_id:''})});
                            toast.success('🚔 Police alerted!')
                          }catch{toast.error('Alert failed')}
                        }} style={{ padding:'8px',borderRadius:8,border:'none',background:'rgba(255,77,77,0.1)',color:'#ff4d4d',fontSize:10,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:4 }}>
                          <Shield size={12}/> Police
                        </button>
                        <button onClick={async()=>{
                          try{
                            await fetch(`${API_URL}/api/alert/family`,{method:'POST',headers:{'Content-Type':'application/json'},
                              body:JSON.stringify({person_id:alert.personId,person_name:alert.name,confidence:alert.confidence,location:alert.detectedAt,coordinates:alert.coords||'',recipient_email:'traceai443@gmail.com'})});
                            toast.success('📲 Family notified!')
                          }catch{toast.error('Alert failed')}
                        }} style={{ padding:'8px',borderRadius:8,border:'none',background:'rgba(77,163,255,0.1)',color:'#4da3ff',fontSize:10,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:4 }}>
                          <Bell size={12}/> Family
                        </button>
                        <button onClick={()=>{
                          navigate('/map',{state:{
                            from: alert.reportedAt,
                            to:   alert.detectedAt,
                            name: alert.name,
                            coords: alert.coords,
                          }});
                          toast.success('🗺️ Opening route on map...')
                        }} style={{ padding:'8px',borderRadius:8,border:'none',background:'rgba(108,93,211,0.15)',color:'#6c5dd3',fontSize:10,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:4 }}>
                          🗺️ View Route
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SINGLE SCAN */}
      {phase==='camera' && (
        <div style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:16,padding:24 }}>
          <div style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:11,color:'#6c5dd3',letterSpacing:3,marginBottom:16 }}>// LIVE CAMERA FEED</div>
          <div style={{ position:'relative',borderRadius:14,overflow:'hidden',background:'#000' }}>
            <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg"
              videoConstraints={{ facingMode, width:720, height:480 }}
              onUserMediaError={()=>setCamError(true)}
              style={{ width:'100%', display:'block', borderRadius:14 }}/>
            <div style={{ position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',background:'rgba(255,51,102,0.9)',padding:'4px 14px',borderRadius:20,display:'flex',alignItems:'center',gap:6 }}>
              <div style={{ width:7,height:7,borderRadius:'50%',background:'#fff',animation:'blink 1s infinite' }}/>
              <span style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:11,color:'#fff',letterSpacing:2 }}>LIVE</span>
            </div>
            <div style={{ position:'absolute',left:0,right:0,height:2,background:'linear-gradient(90deg,transparent,#6c5dd3,transparent)',animation:'scanLine 2.5s ease-in-out infinite',top:'50%' }}/>
          </div>
          <div style={{ display:'flex',gap:12,marginTop:16 }}>
            <button onClick={capture} disabled={camError} style={{ flex:1,padding:14,borderRadius:12,border:'none',background:'#6c5dd3',color:'#fff',fontWeight:700,fontSize:14,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:10,boxShadow:'0 4px 16px rgba(108,93,211,0.3)' }}>
              <Camera size={18}/> CAPTURE & SCAN
            </button>
            <button onClick={()=>setFacingMode(f=>f==='user'?'environment':'user')} style={{ padding:'14px 18px',borderRadius:12,border:'1px solid rgba(255,255,255,0.08)',background:'transparent',color:'#a0a0ab',cursor:'pointer' }}>
              <RefreshCw size={16}/>
            </button>
          </div>
        </div>
      )}

      {phase==='captured' && imgSrc && (
        <div style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:16,padding:24 }}>
          <div style={{ display:'flex',gap:20,alignItems:'flex-start' }}>
            <img src={imgSrc} style={{ width:200,height:150,objectFit:'cover',borderRadius:12,border:'2px solid #6c5dd3',flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700,fontSize:17,marginBottom:6 }}>Photo Captured!</div>
              <div style={{ fontSize:12,color:'#a0a0ab',marginBottom:4 }}>📍 Location: <b style={{ color:'#6c5dd3' }}>{detectedAt()}</b></div>
              {coords() && <div style={{ fontSize:11,color:'#63636e',fontFamily:'IBM Plex Mono,monospace',marginBottom:16 }}>🌐 {coords()}</div>}
              <div style={{ display:'flex',flexDirection:'column',gap:10,marginTop:16 }}>
                <button onClick={startScan} style={{ padding:13,borderRadius:12,border:'none',background:'#6c5dd3',color:'#fff',fontWeight:700,fontSize:14,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8 }}>START AI SCAN</button>
                <button onClick={retake} style={{ padding:11,borderRadius:12,border:'1px solid rgba(255,255,255,0.08)',background:'transparent',color:'#a0a0ab',fontWeight:600,fontSize:13,cursor:'pointer' }}>Retake</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {phase==='scanning' && (
        <div style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:16,padding:40,textAlign:'center' }}>
          <div style={{ position:'relative',width:80,height:80,margin:'0 auto 24px' }}>
            {[0,1,2].map(i=><div key={i} style={{ position:'absolute',inset:0,borderRadius:'50%',border:'2px solid rgba(108,93,211,0.3)',animation:`radar 2.5s ease-out infinite`,animationDelay:`${i*.6}s` }}/>)}
            <div style={{ position:'absolute',inset:'30%',background:'#6c5dd3',borderRadius:'50%',boxShadow:'0 0 16px rgba(108,93,211,0.6)' }}/>
          </div>
          <div style={{ fontWeight:700,fontSize:17,marginBottom:6 }}>Scanning Database...</div>
          <div style={{ color:'#a0a0ab',fontSize:12,marginBottom:20 }}>DeepFace Facenet512 analysis</div>
          <div style={{ background:'rgba(255,255,255,0.05)',borderRadius:4,height:4,marginBottom:8,overflow:'hidden',maxWidth:320,margin:'0 auto 8px' }}>
            <div style={{ height:'100%',background:'linear-gradient(90deg,#6c5dd3,#4da3ff)',width:`${progress}%`,transition:'width .3s',borderRadius:4 }}/>
          </div>
          <div style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:12,color:'#a0a0ab',marginBottom:16 }}>{Math.round(progress)}%</div>
          <div style={{ background:'#0d0d12',border:'1px solid rgba(255,255,255,0.05)',borderRadius:10,padding:14,textAlign:'left',maxWidth:320,margin:'0 auto',height:110,overflowY:'auto' }}>
            {logs.map((l,i)=><div key={i} style={{ fontFamily:'IBM Plex Mono,monospace',fontSize:11,color:l.ok?'#22c55e':'#63636e',marginBottom:3,display:'flex',gap:8 }}><span>{l.ok?'✓':'—'}</span><span>{l.text}</span></div>)}
          </div>
        </div>
      )}

      {phase==='results' && results && (
        <div>
          <div style={{ background:results.matches.length>0?'rgba(34,197,94,0.05)':'rgba(255,107,53,0.05)',border:`1px solid ${results.matches.length>0?'rgba(34,197,94,0.2)':'rgba(255,107,53,0.2)'}`,borderRadius:14,padding:'16px 22px',display:'flex',alignItems:'center',gap:14,marginBottom:16 }}>
            <div style={{ fontSize:28 }}>{results.matches.length>0?'✅':'🔎'}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700,fontSize:16,color:results.matches.length>0?'#22c55e':'#ff7135' }}>{results.matches.length>0?`${results.matches.length} Match Found`:'No Match Found'}</div>
              <div style={{ fontSize:12,color:'#a0a0ab' }}>Scanned {results.total_scanned} records · 📍 {detectedAt()}</div>
            </div>
            <button onClick={retake} style={{ padding:'7px 16px',borderRadius:10,border:'1px solid rgba(255,255,255,0.08)',background:'rgba(255,255,255,0.04)',color:'#fff',fontSize:12,cursor:'pointer',fontWeight:600 }}>Again</button>
          </div>
          {results.matches.map((m,i)=>{
            const col=m.confidence>=80?'#22c55e':m.confidence>=55?'#ffcf52':'#ff4d4d'
            return (
              <div key={m.person_id} style={{ background:'#111118',border:'1px solid rgba(255,255,255,0.06)',borderRadius:14,padding:'16px 20px',display:'flex',alignItems:'center',gap:16,marginBottom:10 }}>
                <img src={`${API_URL}/${m.photo_path}`} alt={m.name} style={{ width:64,height:64,borderRadius:12,objectFit:'cover',border:`2px solid ${col}`,flexShrink:0 }} onError={e=>e.target.style.display='none'}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700,fontSize:16,marginBottom:4 }}>#{i+1} — {m.name}</div>
                  <div style={{ display:'flex',gap:8,marginBottom:8,flexWrap:'wrap' }}>
                    <span style={{ fontSize:10,background:'rgba(255,77,77,0.1)',color:'#ff4d4d',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📋 {m.last_seen_location}</span>
                    <span style={{ fontSize:10,background:'rgba(34,197,94,0.1)',color:'#22c55e',padding:'2px 8px',borderRadius:20,fontWeight:600 }}>📍 {detectedAt()}</span>
                  </div>
                  <div style={{ background:'rgba(255,255,255,0.05)',height:4,borderRadius:2,overflow:'hidden' }}>
                    <div style={{ height:'100%',background:`linear-gradient(90deg,${col},${col}88)`,width:`${m.confidence}%`,borderRadius:2 }}/>
                  </div>
                </div>
                <div style={{ textAlign:'right',flexShrink:0 }}>
                  <div style={{ fontSize:26,fontWeight:800,color:col }}>{m.confidence}%</div>
                  <div style={{ fontSize:10,color:'#63636e' }}>MATCH</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <style>{`
        @keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes scanLine{0%{top:5%;opacity:0}10%{opacity:1}90%{opacity:1}100%{top:95%;opacity:0}}
        @keyframes radar{0%{transform:scale(1);opacity:.6}100%{transform:scale(2.5);opacity:0}}
      `}</style>
    </div>
  )
}