import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { reportMissingPerson } from '../utils/api'
import { Upload, CheckCircle, User, Phone, Image as ImageIcon, MapPin } from 'lucide-react'

const LOCATIONS = ["Jaipur, Rajasthan","Ajmer, Rajasthan","Delhi","Mumbai, Maharashtra",
  "Bangalore, Karnataka","Hyderabad, Telangana","Chennai, Tamil Nadu","Kolkata, West Bengal",
  "Ahmedabad, Gujarat","Pune, Maharashtra","Lucknow, Uttar Pradesh","Bhopal, Madhya Pradesh"]

const Section = ({ title, icon: Icon, children }) => (
  <div style={{ background:'#111118', border:'1px solid rgba(255,255,255,0.06)', borderRadius:20, padding:24, marginBottom:20 }}>
    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, paddingBottom:14, borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
      <div style={{ width:34, height:34, background:'rgba(108,93,211,0.1)', borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        <Icon size={16} color="#6c5dd3" />
      </div>
      <span style={{ fontSize:13, fontWeight:700, textTransform:'uppercase', letterSpacing:1, color:'rgba(255,255,255,0.8)' }}>{title}</span>
    </div>
    {children}
  </div>
)

const Label = ({ children, required }) => (
  <label style={{ display:'block', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:1, color:'#a0a0ab', marginBottom:6 }}>
    {children}{required && <span style={{ color:'#ff4d4d', marginLeft:4 }}>*</span>}
  </label>
)

const Input = (props) => (
  <input {...props} style={{ width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, padding:'10px 14px', color:'#fff', fontSize:14, outline:'none', fontFamily:'Inter,sans-serif', boxSizing:'border-box', ...props.style }} />
)

export default function Report() {
  const nav = useNavigate()
  const [photo, setPhoto]     = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name:'', age:'', gender:'Male', last_seen_location:'',
    last_seen_date: new Date().toISOString().slice(0,16),
    contact_name:'', contact_phone:'', contact_email:'', description:'',
  })

  const onDrop = useCallback(files => {
    const f = files[0]; if (!f) return
    setPhoto(f); setPreview(URL.createObjectURL(f))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept:{'image/*':[]}, maxFiles:1 })
  const set = (k,v) => setForm(p => ({...p,[k]:v}))

  const submit = async () => {
    if (!photo) { toast.error('Please upload a photo'); return }
    if (!form.name || !form.age || !form.last_seen_location || !form.contact_phone) {
      toast.error('Please fill all required fields'); return
    }
    setLoading(true)
    const tid = toast.loading('Registering in AI database...')
    try {
      const fd = new FormData()
      fd.append('photo', photo)
      Object.entries(form).forEach(([k,v]) => fd.append(k, v))
      await reportMissingPerson(fd)
      toast.success('Report registered!', { id: tid })
      nav('/cases')
    } catch(e) {
      toast.error(e.response?.data?.detail || 'Submission failed', { id: tid })
    } finally { setLoading(false) }
  }

  return (
    <div style={{ maxWidth:680, margin:"0 auto" }}>
      <datalist id="locs">{LOCATIONS.map(l => <option key={l} value={l}/>)}</datalist>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:26, fontWeight:800, marginBottom:4 }}>Report Missing Person</h1>
        <p style={{ color:'#a0a0ab', fontSize:13, fontFamily:'IBM Plex Mono,monospace' }}>// Register details into TraceAI AI database</p>
      </div>

      <Section title="Photo Upload" icon={ImageIcon}>
        <div {...getRootProps()} style={{ border:`2px dashed ${isDragActive ? '#6c5dd3' : 'rgba(255,255,255,0.1)'}`, borderRadius:16, padding: preview ? 16 : 40, textAlign:'center', cursor:'pointer', background: isDragActive ? 'rgba(108,93,211,0.05)' : 'rgba(255,255,255,0.02)', transition:'all .2s' }}>
          <input {...getInputProps()} />
          {preview ? (
            <div style={{ display:'flex', alignItems:'center', gap:16, textAlign:'left' }}>
              <img src={preview} style={{ width:72, height:72, borderRadius:12, objectFit:'cover', border:'2px solid #6c5dd3', flexShrink:0 }} />
              <div>
                <div style={{ color:'#22c55e', fontWeight:700, marginBottom:4, display:'flex', alignItems:'center', gap:6 }}><CheckCircle size={14}/> Photo Ready</div>
                <div style={{ fontSize:11, color:'#6c5dd3' }}>Click to change</div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ width:52, height:52, background:'rgba(108,93,211,0.1)', borderRadius:14, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' }}>
                <Upload size={24} color="#6c5dd3" />
              </div>
              <div style={{ fontWeight:600, fontSize:15, marginBottom:6 }}>Drop photo here or click to browse</div>
              <div style={{ fontSize:12, color:'#63636e' }}>JPG, PNG, WEBP · Clear face required</div>
            </>
          )}
        </div>
      </Section>

      <Section title="Person Details" icon={User}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div><Label required>Full Name</Label><Input placeholder="e.g. Rahul Sharma" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
          <div><Label required>Age</Label><Input type="number" placeholder="e.g. 28" value={form.age} onChange={e=>set('age',e.target.value)}/></div>
          <div>
            <Label>Gender</Label>
            <select value={form.gender} onChange={e=>set('gender',e.target.value)} style={{ width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, padding:'10px 14px', color:'#fff', fontSize:14, outline:'none', fontFamily:'Inter,sans-serif' }}>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <div>
            <Label required>Last Seen Location</Label>
            <div style={{ position:'relative' }}>
              <MapPin style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#63636e' }} size={14}/>
              <Input placeholder="City, State" value={form.last_seen_location} onChange={e=>set('last_seen_location',e.target.value)} list="locs" style={{ paddingLeft:34 }}/>
            </div>
          </div>
          <div style={{ gridColumn:'1/-1' }}>
            <Label>Missing Since</Label>
            <Input type="datetime-local" value={form.last_seen_date} onChange={e=>set('last_seen_date',e.target.value)}/>
          </div>
        </div>
      </Section>

      <Section title="Contact Information" icon={Phone}>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div><Label required>Contact Name</Label><Input placeholder="Guardian name" value={form.contact_name} onChange={e=>set('contact_name',e.target.value)}/></div>
          <div><Label required>Phone Number</Label><Input placeholder="+91 98765 43210" value={form.contact_phone} onChange={e=>set('contact_phone',e.target.value)}/></div>
          <div style={{ gridColumn:'1/-1' }}>
            <Label>Email <span style={{ color:'#63636e', fontWeight:400 }}>(Alerts sent here)</span></Label>
            <Input type="email" placeholder="family@gmail.com" value={form.contact_email} onChange={e=>set('contact_email',e.target.value)}/>
          </div>
        </div>
      </Section>

      <Section title="Additional Details" icon={User}>
        <textarea value={form.description} onChange={e=>set('description',e.target.value)}
          placeholder="Clothing, marks, last known activity..."
          style={{ width:'100%', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, padding:'10px 14px', color:'#fff', fontSize:14, outline:'none', fontFamily:'Inter,sans-serif', minHeight:80, resize:'vertical', boxSizing:'border-box' }}/>
      </Section>

      <button onClick={submit} disabled={loading} style={{ width:'100%', background:'#6c5dd3', color:'#fff', border:'none', borderRadius:14, padding:18, fontSize:15, fontWeight:800, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:10, boxShadow:'0 4px 20px rgba(108,93,211,0.3)', opacity: loading ? 0.7 : 1 }}>
        {loading ? <><div style={{ width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin .8s linear infinite' }}/> Registering...</> : <><CheckCircle size={18}/> Submit to AI Database</>}
      </button>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}