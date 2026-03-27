import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { Upload, FileText, Download, X, CheckCircle, AlertCircle } from 'lucide-react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const SAMPLE_CSV = `name,age,gender,last_seen_location,last_seen_date,contact_name,contact_phone,contact_email,description,photo_url
Rahul Sharma,25,Male,Delhi,2026-03-01,Priya Sharma,9876543210,priya@gmail.com,Blue shirt near India Gate,https://i.pravatar.cc/200?img=1
Anjali Singh,16,Female,Mumbai Maharashtra,2026-03-05,Ramesh Singh,9876543211,ramesh@gmail.com,School uniform blue white,https://i.pravatar.cc/200?img=5
Mohan Kumar,68,Male,Jaipur Rajasthan,2026-03-10,Sunita Kumar,9876543212,sunita@gmail.com,White kurta diabetic patient,https://i.pravatar.cc/200?img=12
Priya Verma,14,Female,Chennai Tamil Nadu,2026-03-12,Arun Verma,9876543213,arun@gmail.com,Red dress long hair near school,https://i.pravatar.cc/200?img=9
Suresh Patel,45,Male,Ahmedabad Gujarat,2026-03-15,Meena Patel,9876543214,meena@gmail.com,Grey shirt jeans,https://i.pravatar.cc/200?img=15
Kavya Nair,22,Female,Bangalore Karnataka,2026-03-18,Vijay Nair,9876543215,vijay@gmail.com,Green kurta metro station,https://i.pravatar.cc/200?img=20`

const parseCSV = (text) => {
  const lines   = text.trim().split('\n')
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g,''))
  return lines.slice(1).map((line, i) => {
    const vals = line.split(',').map(v => v.trim().replace(/"/g,''))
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
  return errs
}

const urlToFile = async (url, filename) => {
  try {
    const proxyUrl = `${API_URL}/api/proxy-image?url=${encodeURIComponent(url)}`
    const res  = await fetch(proxyUrl)
    if (!res.ok) throw new Error('Proxy failed')
    const blob = await res.blob()
    return new File([blob], `${filename}.jpg`, { type: blob.type || 'image/jpeg' })
  } catch { return null }
}

const generateAvatar = async (name) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 200
  const ctx    = canvas.getContext('2d')
  const colors = ['#6c5dd3','#4da3ff','#22c55e','#ff4d4d','#ffcf52']
  ctx.fillStyle = colors[name.charCodeAt(0) % colors.length]
  ctx.fillRect(0,0,200,200)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 80px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText((name[0]||'?').toUpperCase(), 100, 100)
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9))
  return new File([blob], `${name}_avatar.jpg`, { type:'image/jpeg' })
}

export default function BulkImport() {
  const [file, setFile]         = useState(null)
  const [preview, setPreview]   = useState([])
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults]   = useState(null)

  const onDrop = useCallback(files => {
    const f = files[0]; if (!f) return
    if (!f.name.endsWith('.csv')) { toast.error('Only CSV files!'); return }
    setFile(f); setResults(null)
    const reader = new FileReader()
    reader.onload = e => {
      const rows = parseCSV(e.target.result).map(row => ({
        ...row, _errors: validateRow(row), _valid: validateRow(row).length === 0
      }))
      setPreview(rows)
      toast.success(`${rows.length} rows detected`)
    }
    reader.readAsText(f)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept:{'text/csv':['.csv']}, maxFiles:1 })

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type:'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'traceai_sample.csv'
    a.click(); URL.revokeObjectURL(url)
    toast.success('Sample CSV downloaded!')
  }

  const importAll = async () => {
    const validRows = preview.filter(r => r._valid)
    if (!validRows.length) { toast.error('No valid rows!'); return }
    setImporting(true); setProgress(0)
    const success = [], failed = []

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i]
      setProgress(Math.round(((i+1)/validRows.length)*100))
      try {
        const fd = new FormData()
        fd.append('name',               row.name)
        fd.append('age',                row.age)
        fd.append('gender',             row.gender || 'Unknown')
        fd.append('last_seen_location', row.last_seen_location)
        fd.append('last_seen_date',     row.last_seen_date || new Date().toISOString().slice(0,10))
        fd.append('contact_name',       row.contact_name || '')
        fd.append('contact_phone',      row.contact_phone || '0000000000')
        fd.append('contact_email',      row.contact_email || '')
        fd.append('description',        row.description || '')

        let photoFile = null
        if (row.photo_url) photoFile = await urlToFile(row.photo_url, row.name)
        if (!photoFile)    photoFile = await generateAvatar(row.name)
        fd.append('photo', photoFile)

        const res = await fetch(`${API_URL}/api/report`, { method:'POST', body:fd })
        if (res.ok) success.push({ name:row.name, hasPhoto: !!row.photo_url })
        else { const e = await res.json(); failed.push({ name:row.name, error:e.detail||'Server error' }) }
      } catch(e) { failed.push({ name:row.name, error:e.message }) }
    }

    setImporting(false); setResults({ success, failed })
    toast.success(`✅ ${success.length} imported!`)
  }

  const validCount = preview.filter(r => r._valid).length
  const photoCount = preview.filter(r => r._valid && r.photo_url).length

  return (
    <div style={{ maxWidth:900, margin:'0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:26, fontWeight:800, marginBottom:4 }}>Bulk Import</h1>
        <p style={{ color:'#a0a0ab', fontSize:13, fontFamily:'IBM Plex Mono,monospace' }}>// Import multiple missing persons from CSV with photos</p>
      </div>

      {/* Info + Download */}
      <div style={{ background:'#111118', border:'1px solid rgba(108,93,211,0.2)', borderRadius:16, padding:20, marginBottom:24 }}>
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16, flexWrap:'wrap' }}>
          <div style={{ flex:1 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
              <FileText size={18} color="#6c5dd3"/>
              <span style={{ fontWeight:700, fontSize:15 }}>CSV Format with Photo URL</span>
            </div>
            <div style={{ fontFamily:'IBM Plex Mono,monospace', fontSize:11, color:'#6c5dd3', background:'rgba(0,0,0,0.3)', padding:'10px 14px', borderRadius:8, marginBottom:10, overflowX:'auto', whiteSpace:'nowrap' }}>
              name, age, gender, last_seen_location, last_seen_date, contact_name, contact_phone, contact_email, description, <span style={{ color:'#22c55e', fontWeight:700 }}>photo_url</span>
            </div>
            <div style={{ fontSize:12, color:'#a0a0ab', lineHeight:1.8 }}>
              📸 <b style={{ color:'#22c55e' }}>photo_url</b> — Direct image URL (jpg/png). If empty, auto avatar generated.<br/>
              💡 Use Google Drive, Imgur, or any public image URL
            </div>
          </div>
          <button onClick={downloadSample} style={{ padding:'12px 20px', borderRadius:12, border:'none', background:'#6c5dd3', color:'#fff', fontSize:13, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:8, flexShrink:0, boxShadow:'0 4px 16px rgba(108,93,211,0.3)' }}>
            <Download size={16}/> Download Sample CSV
          </button>
        </div>
      </div>

      {/* Dropzone */}
      {!file && (
        <div {...getRootProps()} style={{ border:`2px dashed ${isDragActive?'#6c5dd3':'rgba(255,255,255,0.1)'}`, borderRadius:16, padding:60, textAlign:'center', cursor:'pointer', background:isDragActive?'rgba(108,93,211,0.05)':'rgba(255,255,255,0.02)', transition:'all .2s', marginBottom:24 }}>
          <input {...getInputProps()}/>
          <div style={{ width:64, height:64, background:'rgba(108,93,211,0.1)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
            <Upload size={30} color="#6c5dd3"/>
          </div>
          <div style={{ fontWeight:700, fontSize:17, marginBottom:8 }}>Drop CSV file here or click to browse</div>
          <div style={{ fontSize:13, color:'#63636e' }}>Only .csv files · Supports photo_url column</div>
        </div>
      )}

      {/* Preview Table */}
      {preview.length > 0 && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, overflow:'hidden', marginBottom:20 }}>
          {/* Stats bar */}
          <div style={{ padding:'14px 20px', borderBottom:'1px solid rgba(255,255,255,0.06)', display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' }}>
            <span style={{ fontWeight:700, fontSize:14 }}>{preview.length} rows detected</span>
            <span style={{ fontSize:11, background:'rgba(34,197,94,0.1)', color:'#22c55e', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>✅ {validCount} valid</span>
            {preview.filter(r=>!r._valid).length > 0 && <span style={{ fontSize:11, background:'rgba(255,77,77,0.1)', color:'#ff4d4d', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>❌ {preview.filter(r=>!r._valid).length} invalid</span>}
            <span style={{ fontSize:11, background:'rgba(108,93,211,0.1)', color:'#6c5dd3', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>📸 {photoCount} with photo</span>
            <span style={{ fontSize:11, background:'rgba(255,207,82,0.1)', color:'#ffcf52', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>🎨 {validCount-photoCount} avatar</span>
            <button onClick={() => { setFile(null); setPreview([]); setResults(null) }}
              style={{ marginLeft:'auto', padding:'4px 10px', borderRadius:8, border:'1px solid rgba(255,255,255,0.1)', background:'transparent', color:'#a0a0ab', fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}>
              <X size={12}/> Clear
            </button>
          </div>

          {/* Table */}
          <div style={{ overflowX:'auto', maxHeight:320, overflowY:'auto' }}>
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
                    <td style={{ padding:'10px 14px', fontWeight:600 }}>{row.name}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab' }}>{row.age}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab', maxWidth:140, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{row.last_seen_location}</td>
                    <td style={{ padding:'10px 14px', color:'#a0a0ab' }}>{row.contact_phone || '—'}</td>
                    <td style={{ padding:'10px 14px' }}>
                      {row.photo_url
                        ? <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                            <img src={row.photo_url} alt="" style={{ width:28, height:28, borderRadius:6, objectFit:'cover', border:'1px solid rgba(108,93,211,0.3)' }} onError={e=>e.target.style.display='none'}/>
                            <span style={{ fontSize:10, color:'#6c5dd3', fontWeight:600 }}>URL ✓</span>
                          </div>
                        : <span style={{ fontSize:10, color:'#ffcf52' }}>🎨 Avatar</span>}
                    </td>
                    <td style={{ padding:'10px 14px' }}>
                      {row._valid
                        ? <span style={{ color:'#22c55e', fontSize:11, fontWeight:600, display:'flex', alignItems:'center', gap:4 }}><CheckCircle size={12}/> Ready</span>
                        : <span style={{ color:'#ff4d4d', fontSize:11, fontWeight:600, display:'flex', alignItems:'center', gap:4 }} title={row._errors.join(', ')}><AlertCircle size={12}/> {row._errors[0]}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Progress */}
          {importing && (
            <div style={{ padding:'12px 20px', background:'rgba(0,0,0,0.2)' }}>
              <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:4, height:6, overflow:'hidden', marginBottom:6 }}>
                <div style={{ height:'100%', background:'linear-gradient(90deg,#6c5dd3,#22c55e)', width:`${progress}%`, transition:'width .3s', borderRadius:4 }}/>
              </div>
              <div style={{ fontSize:11, color:'#a0a0ab' }}>Importing... {progress}%</div>
            </div>
          )}

          {/* Import Button */}
          <div style={{ padding:'16px 20px', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
            <button onClick={importAll} disabled={importing||validCount===0}
              style={{ width:'100%', background:'#6c5dd3', color:'#fff', border:'none', borderRadius:12, padding:16, fontSize:15, fontWeight:800, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, opacity:importing||validCount===0?0.5:1, boxShadow:'0 4px 20px rgba(108,93,211,0.3)' }}>
              {importing
                ? <><div style={{ width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin .8s linear infinite' }}/> Importing {validCount} persons... {progress}%</>
                : <><Upload size={18}/> Import {validCount} Records ({photoCount} with photo · {validCount-photoCount} avatar)</>}
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {results && (
        <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:16, padding:24 }}>
          <div style={{ fontWeight:800, fontSize:18, marginBottom:16 }}>Import Complete! 🎉</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:16 }}>
            <div style={{ background:'rgba(34,197,94,0.08)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:12, padding:20, textAlign:'center' }}>
              <div style={{ fontSize:40, fontWeight:800, color:'#22c55e' }}>{results.success.length}</div>
              <div style={{ fontSize:13, color:'#a0a0ab', marginTop:4 }}>Successfully Imported</div>
            </div>
            <div style={{ background:results.failed.length>0?'rgba(255,77,77,0.08)':'rgba(34,197,94,0.08)', border:`1px solid ${results.failed.length>0?'rgba(255,77,77,0.2)':'rgba(34,197,94,0.2)'}`, borderRadius:12, padding:20, textAlign:'center' }}>
              <div style={{ fontSize:40, fontWeight:800, color:results.failed.length>0?'#ff4d4d':'#22c55e' }}>{results.failed.length}</div>
              <div style={{ fontSize:13, color:'#a0a0ab', marginTop:4 }}>{results.failed.length>0?'Failed':'All Success!'}</div>
            </div>
          </div>
          {results.success.length > 0 && (
            <div style={{ marginBottom:12, display:'flex', flexWrap:'wrap', gap:6 }}>
              {results.success.map((s,i) => (
                <span key={i} style={{ fontSize:11, background:'rgba(34,197,94,0.1)', color:'#22c55e', padding:'3px 10px', borderRadius:20 }}>
                  {s.name} {s.hasPhoto?'📸':'🎨'}
                </span>
              ))}
            </div>
          )}
          <button onClick={() => window.location.href='/cases'}
            style={{ width:'100%', padding:14, borderRadius:12, border:'none', background:'rgba(108,93,211,0.15)', color:'#6c5dd3', fontSize:14, fontWeight:700, cursor:'pointer' }}>
            📂 View All Cases →
          </button>
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}