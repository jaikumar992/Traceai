import { useState, useCallback, useRef } from 'react'
import { useDropzone } from 'react-dropzone'
import Webcam from 'react-webcam'
import toast from 'react-hot-toast'
import { scanPhoto } from '../utils/api'
import { Upload, Search, Camera, CameraOff, RefreshCw, Shield, Bell, MapPin, FileText } from 'lucide-react'
import { downloadScanPDF } from '../utils/pdfDownload'

const LOGS = [
  { t: 300,  text: 'Initializing face detector...',        ok: false },
  { t: 700,  text: 'Face detected in query image ✓',       ok: true  },
  { t: 1000, text: 'Extracting Facenet512 embeddings...',  ok: false },
  { t: 1400, text: 'Loading database records...',          ok: false },
  { t: 1800, text: 'Running cosine similarity matching...', ok: false },
  { t: 2300, text: 'Applying confidence thresholds...',    ok: false },
  { t: 2700, text: 'Ranking results by confidence...',     ok: false },
  { t: 3000, text: 'Match report generated ✓',             ok: true  },
]

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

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
  const [facingMode, setFacingMode] = useState('user')

  const onDrop = useCallback(files => {
    const f = files[0]; if (!f) return
    setPhoto(f); setPreview(URL.createObjectURL(f))
    setPhase('idle'); setResults(null)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] }, maxFiles: 1 })

  const capturePhoto = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot()
    if (!imageSrc) { toast.error('Camera not ready'); return }
    fetch(imageSrc).then(r => r.blob()).then(blob => {
      const file = new File([blob], 'webcam-capture.jpg', { type: 'image/jpeg' })
      setPhoto(file); setPreview(imageSrc)
      setPhase('idle'); toast.success('Photo captured!')
    })
  }, [webcamRef])

  const startScan = async () => {
    if (!photo) { toast.error('Please upload or capture a photo first'); return }
    setPhase('scanning'); setProgress(0); setLogs([])
    const interval = setInterval(() => {
      setProgress(p => { if (p >= 95) { clearInterval(interval); return p } return p + Math.random() * 5 })
    }, 150)
    LOGS.forEach(({ t, text, ok }) => setTimeout(() => setLogs(l => [...l, { text, ok }]), t))
    try {
      const fd = new FormData()
      fd.append('photo', photo)
      fd.append('search_radius', radius)
      fd.append('location', location)
      const res = await scanPhoto(fd)
      clearInterval(interval); setProgress(100)
      setTimeout(() => { setResults(res.data); setPhase('results') }, 600)
    } catch (e) {
      clearInterval(interval)
      toast.error(e.response?.data?.detail || 'Scan failed')
      setPhase('idle')
    }
  }

  const getTopMatch = () => results?.matches?.[0] || null

  const handlePoliceAlert = async () => {
    const match = getTopMatch()
    if (!match) { toast.error('No match found — scan first'); return }
    const toastId = toast.loading('Sending police alert...')
    try {
      const fd = new FormData()
      fd.append('person_id', match.person_id)
      fd.append('match_confidence', match.confidence)
      fd.append('location', location || match.last_seen_location || '')
      const res = await fetch(`${API_URL}/api/alert/police`, { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success) toast.success('Police alert sent!', { id: toastId })
      else toast.error('Alert failed — check email config', { id: toastId })
    } catch { toast.error('Police alert failed', { id: toastId }) }
  }

  const handleFamilyNotify = async () => {
    const match = getTopMatch()
    if (!match) { toast.error('No match found — scan first'); return }
    const toastId = toast.loading('Notifying family...')
    try {
      const fd = new FormData()
      fd.append('person_id', match.person_id)
      fd.append('match_confidence', match.confidence)
      fd.append('location', location || match.last_seen_location || '')
      const res = await fetch(`${API_URL}/api/alert/family`, { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success) toast.success('Family notified!', { id: toastId })
      else toast.error('Notification failed — check contact email', { id: toastId })
    } catch { toast.error('Family notify failed', { id: toastId }) }
  }

  const handleLocationAlert = async () => {
    const match = getTopMatch()
    if (!match) { toast.error('No match found — scan first'); return }
    const toastId = toast.loading('Sending location alert...')
    try {
      let lat = null, lng = null
      try {
        const pos = await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 })
        )
        lat = pos.coords.latitude; lng = pos.coords.longitude
      } catch {}
      const fd = new FormData()
      fd.append('person_id', match.person_id)
      fd.append('match_confidence', match.confidence)
      fd.append('location', location || match.last_seen_location || '')
      if (lat) fd.append('latitude', lat)
      if (lng) fd.append('longitude', lng)
      const res = await fetch(`${API_URL}/api/alert/location`, { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success) toast.success('Location alert sent!', { id: toastId })
      else toast.error('Location alert failed', { id: toastId })
    } catch { toast.error('Location alert failed', { id: toastId }) }
  }

  const handleDownloadPDF = async () => {
    if (!results || !results.matches?.length) { toast.error('No match found — cannot generate report'); return }
    const toastId = toast.loading('Generating PDF report...')
    try {
      await downloadScanPDF(results, results.matches[0].person_id, photo)
      toast.success('Report downloaded!', { id: toastId })
    } catch { toast.error('PDF generation failed', { id: toastId }) }
  }

  const reset = () => { setPhase('idle'); setResults(null); setPhoto(null); setPreview(null) }

  const Label = ({ children }) => (
    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text3)', display: 'block', marginBottom: 6 }}>{children}</label>
  )

  return (
    <div className="animate-fade-up" style={{ maxWidth: 760 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.5px', marginBottom: 4 }}>AI Face Scan</h1>
        <p style={{ fontSize: 14, color: 'var(--text3)' }}>Upload a photo or use live camera to search the missing persons database</p>
      </div>

      {/* Input phase */}
      {(phase === 'idle' || phase === 'camera') && (
        <div className="card animate-fade-up" style={{ padding: 24, marginBottom: 20 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
            📷 Photo Input
          </div>

          {/* Mode tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            {[
              { mode: 'idle',   icon: <Upload size={14} />,  label: 'Upload Photo' },
              { mode: 'camera', icon: <Camera size={14} />,  label: 'Live Camera'  },
            ].map(({ mode, icon, label }) => (
              <button key={mode} onClick={() => setPhase(mode)} style={{
                flex: 1, padding: '9px', borderRadius: 8, border: '1px solid',
                borderColor: phase === mode ? 'var(--blue)' : 'var(--border2)',
                background: phase === mode ? 'var(--blue-bg)' : 'var(--bg)',
                color: phase === mode ? 'var(--blue)' : 'var(--text3)',
                fontFamily: 'var(--font)', fontWeight: 500, fontSize: 13, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                transition: 'all .15s',
              }}>{icon}{label}</button>
            ))}
          </div>

          {/* Upload dropzone */}
          {phase === 'idle' && (
            <div {...getRootProps()} style={{
              border: `2px dashed ${isDragActive ? 'var(--blue)' : 'var(--border2)'}`,
              borderRadius: 10, padding: preview ? 16 : 36, textAlign: 'center',
              cursor: 'pointer', background: isDragActive ? 'var(--blue-bg)' : 'var(--bg)',
              transition: 'all .2s',
            }}>
              <input {...getInputProps()} />
              {preview ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <img src={preview} alt="preview" style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--blue)' }} />
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, color: 'var(--green2)', marginBottom: 3 }}>✓ Photo ready</div>
                    <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 4 }}>{photo?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--blue)' }}>Click to change</div>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ width: 48, height: 48, background: 'var(--blue-bg)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                    <Upload size={22} color="var(--blue)" />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6, color: 'var(--text)' }}>Drop photo here or click to browse</div>
                  <div style={{ fontSize: 13, color: 'var(--text3)' }}>Clear frontal face photo works best</div>
                </>
              )}
            </div>
          )}

          {/* Webcam */}
          {phase === 'camera' && (
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg"
                    videoConstraints={{ facingMode }} style={{ width: '100%', display: 'block', maxHeight: 260, objectFit: 'cover' }}
                    onUserMediaError={() => toast.error('Camera access denied!')} />
                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(0,0,0,.6)', padding: '3px 10px', borderRadius: 20 }}>
                    <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--red)', animation: 'blink 1s infinite' }} />
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'white' }}>LIVE</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button onClick={capturePhoto} className="btn-primary" style={{ flex: 1, padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Camera size={15} /> Capture
                  </button>
                  <button onClick={() => setFacingMode(f => f === 'user' ? 'environment' : 'user')} className="btn-secondary" style={{ padding: '10px 14px' }}><RefreshCw size={15} /></button>
                  <button onClick={() => { setPhase('idle'); setPreview(null); setPhoto(null) }} className="btn-secondary" style={{ padding: '10px 14px' }}><CameraOff size={15} /></button>
                </div>
              </div>
              {preview && (
                <div style={{ width: 140, flexShrink: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text3)', marginBottom: 8 }}>CAPTURED</div>
                  <img src={preview} alt="captured" style={{ width: '100%', borderRadius: 8, border: '2px solid var(--green2)' }} />
                  <div style={{ fontSize: 12, color: 'var(--green2)', marginTop: 6, textAlign: 'center', fontWeight: 500 }}>✓ Ready to scan</div>
                  <button onClick={() => { setPreview(null); setPhoto(null) }} className="btn-secondary" style={{ width: '100%', marginTop: 6, padding: '6px', fontSize: 12 }}>Retake</button>
                </div>
              )}
            </div>
          )}

          {/* Location + Radius */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 18 }}>
            <div><Label>Last Known Location</Label><input className="input-field" placeholder="e.g. Mumbai" value={location} onChange={e => setLocation(e.target.value)} /></div>
            <div>
              <Label>Search Radius</Label>
              <select className="input-field" value={radius} onChange={e => setRadius(e.target.value)}>
                <option>10km</option><option>50km</option><option>100km</option><option>500km</option><option>All India</option>
              </select>
            </div>
          </div>

          <button className="btn-primary" style={{ width: '100%', marginTop: 18, padding: 14, fontSize: 15, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
            onClick={startScan} disabled={!photo}>
            <Search size={17} /> Start AI Scan
          </button>
        </div>
      )}

      {/* Scanning phase */}
      {phase === 'scanning' && (
        <div className="card animate-fade-in" style={{ padding: 48, textAlign: 'center', marginBottom: 20 }}>
          <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 28px' }}>
            {[0,1,2].map(i => (
              <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '2px solid var(--blue)', opacity: .3, animation: `radar 2.5s ease-out infinite`, animationDelay: `${i * 0.7}s` }} />
            ))}
            <div style={{ position: 'absolute', inset: '28%', background: 'var(--blue)', borderRadius: '50%' }} />
          </div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>Scanning Database...</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 24 }}>Running DeepFace Facenet512 analysis</div>

          <div style={{ background: 'var(--border)', borderRadius: 4, height: 6, marginBottom: 8, overflow: 'hidden' }}>
            <div style={{ height: '100%', background: 'var(--blue)', width: `${progress}%`, transition: 'width .3s ease', borderRadius: 4 }} />
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text3)', textAlign: 'right', marginBottom: 20 }}>{Math.round(progress)}%</div>

          <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, textAlign: 'left', height: 110, overflowY: 'auto' }}>
            {logs.map((l, i) => (
              <div key={i} style={{ fontFamily: 'var(--mono)', fontSize: 12, color: l.ok ? 'var(--green2)' : 'var(--text3)', marginBottom: 3 }}>
                {l.ok ? '✓' : '›'} {l.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results phase */}
      {phase === 'results' && results && (
        <div className="animate-fade-up">
          {/* Result header */}
          <div style={{
            background: results.matches.length > 0 ? 'var(--green-bg)' : 'var(--orange-bg)',
            border: `1px solid ${results.matches.length > 0 ? 'rgba(52,168,83,.3)' : 'rgba(227,116,0,.3)'}`,
            borderRadius: 12, padding: '16px 20px',
            display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20,
          }}>
            <div style={{ fontSize: 28 }}>{results.matches.length > 0 ? '✅' : '🔎'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: results.matches.length > 0 ? 'var(--green)' : 'var(--orange)', marginBottom: 2 }}>
                {results.matches.length > 0 ? `${results.matches.length} Match${results.matches.length > 1 ? 'es' : ''} Found` : 'No Matches Found'}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>
                Scanned {results.total_scanned} records in {results.scan_time}s
              </div>
            </div>
            <button className="btn-secondary" style={{ padding: '8px 16px', fontSize: 13 }} onClick={reset}>New Scan</button>
          </div>

          {/* Match cards */}
          {results.matches.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              {results.matches.map((m, i) => {
                const confColor = m.confidence >= 80 ? 'var(--green2)' : m.confidence >= 55 ? 'var(--orange)' : 'var(--red)'
                const confBg    = m.confidence >= 80 ? 'var(--green-bg)' : m.confidence >= 55 ? 'var(--orange-bg)' : 'var(--red-bg)'
                return (
                  <div key={m.person_id} className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
                    <img src={`${API_URL}/${m.photo_path}`} alt={m.name}
                      style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--border)', flexShrink: 0 }}
                      onError={e => { e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f3f4"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text)', marginBottom: 4 }}>Match #{i + 1} — {m.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>📍 {m.last_seen_location} · Age {m.age}</div>
                      <div style={{ background: 'var(--border)', height: 4, borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: confColor, width: `${m.confidence}%`, borderRadius: 4, transition: 'width .6s ease' }} />
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', flexShrink: 0, background: confBg, padding: '10px 16px', borderRadius: 10 }}>
                      <div style={{ fontFamily: 'var(--font)', fontSize: 28, fontWeight: 800, color: confColor, letterSpacing: '-1px' }}>{m.confidence}%</div>
                      <div style={{ fontSize: 11, color: confColor, fontWeight: 600 }}>MATCH</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Action buttons */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>TAKE ACTION</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
              {[
                { icon: <Shield size={16} />,   label: 'Alert Police',    action: handlePoliceAlert,   color: 'var(--red)'    },
                { icon: <Bell size={16} />,     label: 'Notify Family',   action: handleFamilyNotify,  color: 'var(--blue)'   },
                { icon: <MapPin size={16} />,   label: 'Location Alert',  action: handleLocationAlert, color: 'var(--orange)' },
                { icon: <FileText size={16} />, label: 'Download Report', action: handleDownloadPDF,   color: 'var(--green2)' },
              ].map(b => (
                <button key={b.label} onClick={b.action} style={{
                  padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)',
                  background: 'var(--bg)', color: 'var(--text2)', fontFamily: 'var(--font)',
                  fontWeight: 500, fontSize: 14, cursor: 'pointer', transition: 'all .15s',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--card2)'; e.currentTarget.style.color = b.color; e.currentTarget.style.borderColor = b.color; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--bg)'; e.currentTarget.style.color = 'var(--text2)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
                >
                  <span style={{ color: b.color }}>{b.icon}</span> {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}