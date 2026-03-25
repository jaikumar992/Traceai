import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { Upload, FileText, CheckCircle, AlertTriangle, Download, X, Image } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const SAMPLE_CSV = `name,age,gender,last_seen_location,last_seen_date,contact_name,contact_phone,contact_email,description,photo_url
Rahul Sharma,25,Male,Delhi,2026-03-01,Priya Sharma,9876543210,priya@gmail.com,Blue shirt,https://randomuser.me/api/portraits/men/1.jpg
Anjali Singh,16,Female,Mumbai,2026-03-05,Ramesh Singh,9876543211,ramesh@gmail.com,School uniform blue,https://randomuser.me/api/portraits/women/2.jpg
Mohan Kumar,68,Male,Jaipur Rajasthan,2026-03-10,Sunita Kumar,9876543212,sunita@gmail.com,Diabetic needs medication,https://randomuser.me/api/portraits/men/3.jpg`

const parseCSV = (text) => {
  const lines   = text.trim().split('\n')
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  return lines.slice(1).map((line, i) => {
    const vals = line.split(',').map(v => v.trim())
    const obj  = {}
    headers.forEach((h, idx) => obj[h] = vals[idx] || '')
    obj._row = i + 2
    return obj
  }).filter(r => r.name)
}

const validateRow = (row) => {
  const errs = []
  if (!row.name)                  errs.push('Name required')
  if (!row.age || isNaN(row.age)) errs.push('Valid age required')
  if (!row.last_seen_location)    errs.push('Location required')
  if (!row.contact_phone)         errs.push('Phone required')
  return errs
}

// Fetch image from URL and convert to File
const urlToFile = async (url, filename) => {
  try {
    const res  = await fetch(url)
    const blob = await res.blob()
    const ext  = blob.type.includes('png') ? 'png' : 'jpg'
    return new File([blob], `${filename}.${ext}`, { type: blob.type })
  } catch {
    return null
  }
}

// Generate placeholder avatar with initials
const generateAvatar = async (name) => {
  const canvas  = document.createElement('canvas')
  canvas.width  = 200; canvas.height = 200
  const ctx     = canvas.getContext('2d')
  // Background gradient
  const grad    = ctx.createLinearGradient(0, 0, 200, 200)
  grad.addColorStop(0, '#6c5dd3')
  grad.addColorStop(1, '#4da3ff')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 200, 200)
  // Initial letter
  ctx.fillStyle = '#ffffff'
  ctx.font      = 'bold 80px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(name[0]?.toUpperCase() || '?', 100, 100)
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9))
  return new File([blob], `${name}_avatar.jpg`, { type: 'image/jpeg' })
}

export default function BulkImport() {
  const [file, setFile]           = useState(null)
  const [preview, setPreview]     = useState([])
  const [importing, setImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [results, setResults]     = useState(null)

  const onDrop = useCallback(files => {
    const f = files[0]
    if (!f) return
    if (!f.name.endsWith('.csv')) { toast.error('Only CSV files allowed'); return }
    setFile(f); setResults(null)
    const reader = new FileReader()
    reader.onload = (e) => {
      const rows = parseCSV(e.target.result).map(row => ({
        ...row,
        _errors: validateRow(row),
        _valid:  validateRow(row).length === 0,
        _hasPhoto: !!row.photo_url,
      }))
      setPreview(rows)
    }
    reader.readAsText(f)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'] }, maxFiles: 1
  })

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'traceai_bulk_sample.csv'
    a.click(); URL.revokeObjectURL(url)
    toast.success('Sample CSV downloaded!')
  }

  const importAll = async () => {
    const validRows = preview.filter(r => r._valid)
    if (!validRows.length) { toast.error('No valid rows to import'); return }
    setImporting(true); setImportProgress(0)
    const success = [], failed = []

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i]
      setImportProgress(Math.round(((i+1) / validRows.length) * 100))
      try {
        const fd = new FormData()
        fd.append('name',               row.name)
        fd.append('age',                row.age)
        fd.append('gender',             row.gender || 'Unknown')
        fd.append('last_seen_location', row.last_seen_location)
        fd.append('last_seen_date',     row.last_seen_date || new Date().toISOString().slice(0,10))
        fd.append('contact_name',       row.contact_name || '')
        fd.append('contact_phone',      row.contact_phone)
        fd.append('contact_email',      row.contact_email || '')
        fd.append('description',        row.description || '')

        // Try photo URL first, fallback to avatar
        let photoFile = null
        if (row.photo_url) {
          photoFile = await urlToFile(row.photo_url, row.name)
        }
        if (!photoFile) {
          photoFile = await generateAvatar(row.name)
        }
        fd.append('photo', photoFile)

        const res = await fetch(`${API_URL}/api/report`, { method:'POST', body:fd })
        if (res.ok) {
          success.push({ name:row.name, hasPhoto: !!row.photo_url && !!photoFile })
        } else {
          const err = await res.json()
          failed.push({ name:row.name, error: err.detail || 'Server error' })
        }
      } catch(e) {
        failed.push({ name:row.name, error: e.message })
      }
    }

    setImporting(false)
    setResults({ success, failed })
    toast.success(`✅ ${success.length} imported!`)
  }

  const validCount   = preview.filter(r => r._valid).length
  const invalidCount = preview.filter(r => !r._valid).length
  const photoCount   = preview.filter(r => r._valid && r.photo_url).length

  return (
    <div style={{ maxWidth:900, margin:'0 auto' }}>
      <div style={{ marginBottom:24 }}>
        <h1 style={{ fontSize:26, fontWeight:800, marginBottom:4 }}>Bulk Import</h1>
        <p style={{ color:'#a0a0ab', fontSize:13, fontFamily:'IBM Plex Mono,monospace' }}>// Import multiple missing persons from CSV with photos</p>
      </div>

      {/* Info Banner */}
      <div style={{ background:'rgba(108,93,211,0.05)', border:'1px solid rgba(108,93,211,0.2)', borderRadius:14, padding:'16px 20px', marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'flex-start', gap:14 }}>
          <FileText size={20} color="#6c5dd3" style={{ flexShrink:0, marginTop:2 }}/>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:700, fontSize:13, color:'#fff', marginBottom:6 }}>CSV Format with Photo URL</div>
            <div style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11, color:'#6c5dd3', background:'rgba(0,0,0,0.3)', padding:'8px 12px', borderRadius:8, marginBottom:8, overflowX:'auto', whiteSpace:'nowrap' }}>
              name, age, gender, last_seen_location, last_seen_date, contact_name, contact_phone, contact_email, description, <span style={{ color:'#22c55e', fontWeight:700 }}>photo_url</span>
            </div>
            <div style={{ fontSize:12, color:'#a0a0ab' }}>
              📸 <b style={{ color:'#22c55e' }}>photo_url</b> — Direct image URL (jpg/png). If empty, auto avatar generated.<br/>
              💡 Use Google Drive, Imgur, or any public image URL
            </div>
          </div>
          <button onClick={downloadSample} style={{ padding:'8px 16px', borderRadius:10, border:'none', background:'#6c5dd3', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
            <Download size={14}/> Sample CSV
          </button>
        </div>
      </div>

      {/* Dropzone */}
      {!file && (
        <div {...getRootProps()} style={{ border:`2px dashed ${isDragActive?'#6c5dd3':'rgba(255,255,255,0.1)'}`, borderRadius:16, padding:52, textAlign:'center', cursor:'pointer', background:isDragActive?'rgba(108,93,211,0.05)':'rgba(255,255,255,0.02)', transition:'all .2s', marginBottom:20 }}>
          <input {...getInputProps()} />
          <div style={{ width:60, height:60, background:'rgba(108,93,211,0.1)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
            <Upload size={28} color="#6c5dd3"/>
          </div>
          <div style={{ fontWeight:700, fontSize:16, marginBottom:6 }}>Drop CSV file here or click to browse</div>
          <div style={{ fontSize:12, color:'#63636e' }}>Only .csv files · Supports photo_url column</div>
        </div>
      )}

      {/* Preview */}
      {preview.length > 0 && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, overflow:'hidden', marginBottom:20 }}>
          {/* Stats Bar */}
          <div style={{ padding:'14px 20px', borderBottom:'1px solid rgba(255,255,255,0.06)', display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
            <span style={{ fontWeight:700, fontSize:14, marginRight:4 }}>{preview.length} rows found</span>
            <span style={{ fontSize:11, background:'rgba(34,197,94,0.1)', color:'#22c55e', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>✅ {validCount} valid</span>
            {invalidCount > 0 && <span style={{ fontSize:11, background:'rgba(255,77,77,0.1)', color:'#ff4d4d', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>❌ {invalidCount} invalid</span>}
            <span style={{ fontSize:11, background:'rgba(108,93,211,0.1)', color:'#6c5dd3', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>📸 {photoCount} with photo URL</span>
            <span style={{ fontSize:11, background:'rgba(255,207,82,0.1)', color:'#ffcf52', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>🎨 {validCount - photoCount} auto avatar</span>
            <button onClick={() => { setFile(null); setPreview([]); setResults(null) }}
              style={{ marginLeft:'auto', padding:'4px 10px', borderRadius:8, border:'1px solid rgba(255,255,255,0.1)', background:'transparent', color:'#a0a0ab', fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
              <X size={12}/> Clear
            </button>
          </div>

          {/* Table */}
          <div style={{ overflowX:'auto', maxHeight:340, overflowY:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
              <thead>
                <tr style={{ background:'rgba(255,255,255,0.03)', position:'sticky', top:0 }}>
                  {['#','Name','Age','Location','Phone','Photo','Status'].map(h => (
                    <th key={h} style={{ padding:'10px 14px', textAlign:'left', color:'#a0a0ab', fontWeight:600, fontSize:11, textTransform:'uppercase', letterSpacing:1, borderBottom:'1px solid rgba(255,255,255,0.05)', whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i} style={{ borderBottom:'1px solid rgba(255,255,255,0.04)', background:row._valid?'transparent':'rgba(255,77,77,0.03)' }}>
                    <td style={{ padding:'10px 14px', color:'#63636e' }}>{row._row}</td>
                    <td style={{ padding:'10px 14px', fontWeight:600, color:'#fff' }}>{row.name}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab' }}>{row.age}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab', maxWidth:140, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{row.last_seen_location}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab' }}>{row.contact_phone}</td>
                    <td style={{ padding:'10px 14px' }}>
                      {row.photo_url
                        ? <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                            <img src={row.photo_url} alt="" style={{ width:28, height:28, borderRadius:6, objectFit:'cover', border:'1px solid rgba(108,93,211,0.3)' }} onError={e=>e.target.style.display='none'}/>
                            <span style={{ fontSize:10, color:'#6c5dd3', fontWeight:600 }}>URL ✓</span>
                          </div>
                        : <span style={{ fontSize:10, color:'#ffcf52' }}>🎨 Avatar</span>
                      }
                    </td>
                    <td style={{ padding:'10px 14px' }}>
                      {row._valid
                        ? <span style={{ color:'#22c55e', fontSize:11, fontWeight:600 }}>✅ Ready</span>
                        : <span style={{ color:'#ff4d4d', fontSize:11, fontWeight:600 }} title={row._errors.join(', ')}>❌ {row._errors[0]}</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Progress bar while importing */}
          {importing && (
            <div style={{ padding:'0 20px 0', background:'rgba(0,0,0,0.2)' }}>
              <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:4, height:4, overflow:'hidden', margin:'12px 0 4px' }}>
                <div style={{ height:'100%', background:'linear-gradient(90deg,#6c5dd3,#22c55e)', width:`${importProgress}%`, transition:'width .3s', borderRadius:4 }}/>
              </div>
              <div style={{ fontSize:11, color:'#a0a0ab', marginBottom:12 }}>Importing... {importProgress}%</div>
            </div>
          )}

          {/* Import Button */}
          <div style={{ padding:'14px 20px', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
            <button onClick={importAll} disabled={importing || validCount === 0}
              style={{ width:'100%', background:'#6c5dd3', color:'#fff', border:'none', borderRadius:12, padding:14, fontSize:14, fontWeight:800, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, opacity:importing||validCount===0?0.5:1, boxShadow:'0 4px 20px rgba(108,93,211,0.3)' }}>
              {importing
                ? <><div style={{ width:16, height:16, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin .8s linear infinite' }}/> Importing... {importProgress}%</>
                : <><Upload size={18}/> Import {validCount} Records ({photoCount} with photo, {validCount-photoCount} avatar)</>
              }
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, padding:20 }}>
          <div style={{ fontWeight:700, fontSize:15, marginBottom:16 }}>✅ Import Complete!</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 }}>
            <div style={{ background:'rgba(34,197,94,0.08)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:12, padding:16, textAlign:'center' }}>
              <div style={{ fontSize:36, fontWeight:800, color:'#22c55e' }}>{results.success.length}</div>
              <div style={{ fontSize:13, color:'#a0a0ab' }}>Successfully Imported</div>
              <div style={{ fontSize:11, color:'#63636e', marginTop:4 }}>
                {results.success.filter(s=>s.hasPhoto).length} with photo · {results.success.filter(s=>!s.hasPhoto).length} with avatar
              </div>
            </div>
            <div style={{ background:results.failed.length>0?'rgba(255,77,77,0.08)':'rgba(34,197,94,0.08)', border:`1px solid ${results.failed.length>0?'rgba(255,77,77,0.2)':'rgba(34,197,94,0.2)'}`, borderRadius:12, padding:16, textAlign:'center' }}>
              <div style={{ fontSize:36, fontWeight:800, color:results.failed.length>0?'#ff4d4d':'#22c55e' }}>{results.failed.length}</div>
              <div style={{ fontSize:13, color:'#a0a0ab' }}>{results.failed.length>0?'Failed':'All Successful!'}</div>
            </div>
          </div>

          {/* Imported list */}
          {results.success.length > 0 && (
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:12, color:'#22c55e', fontWeight:700, marginBottom:8 }}>✅ Imported persons:</div>
              <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                {results.success.map((s,i) => (
                  <span key={i} style={{ fontSize:11, background:'rgba(34,197,94,0.1)', color:'#22c55e', padding:'3px 10px', borderRadius:20 }}>
                    {s.name} {s.hasPhoto ? '📸' : '🎨'}
                  </span>
                ))}
              </div>
            </div>
          )}

          {results.failed.length > 0 && (
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:12, color:'#ff4d4d', fontWeight:700, marginBottom:8 }}>❌ Failed:</div>
              {results.failed.map((f,i) => <div key={i} style={{ fontSize:12, color:'#a0a0ab', marginBottom:4 }}>• {f.name}: {f.error}</div>)}
            </div>
          )}

          <button onClick={() => window.location.href='/cases'}
            style={{ width:'100%', padding:12, borderRadius:10, border:'none', background:'rgba(108,93,211,0.15)', color:'#6c5dd3', fontSize:13, fontWeight:700, cursor:'pointer' }}>
            📂 View All Cases →
          </button>
        </div>
      )}

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}