import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { reportMissingPerson } from '../utils/api'
import { Upload, CheckCircle } from 'lucide-react'

const Section = ({ title, children }) => (
  <div className="card" style={{ padding: 24, marginBottom: 20 }}>
    <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 20, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
      {title}
    </div>
    {children}
  </div>
)

const Label = ({ children, required }) => (
  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text3)', display: 'block', marginBottom: 6 }}>
    {children}{required && <span style={{ color: 'var(--red)', marginLeft: 3 }}>*</span>}
  </label>
)

export default function Report() {
  const nav = useNavigate()
  const [photo, setPhoto]     = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  
  const [form, setForm] = useState({
    name: '', 
    age: '', 
    gender: '', 
    last_seen_location: '',
    last_seen_date: new Date().toLocaleString('sv-SE').replace(' ', 'T').slice(0, 16),
    contact_name: '', 
    contact_phone: '', 
    contact_email: 'traceai443@gmail.com', // Default Email Set
    description: '',
  })

  const onDrop = useCallback(files => {
    const f = files[0]; if (!f) return
    setPhoto(f); setPreview(URL.createObjectURL(f))
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/*': [] }, maxFiles: 1
  })

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const submit = async () => {
    if (!photo) { toast.error('Please upload a photo'); return }
    if (!form.name || !form.age || !form.last_seen_location || !form.contact_phone) {
      toast.error('Please fill all required fields'); return
    }
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('photo', photo)
      Object.entries(form).forEach(([k, v]) => fd.append(k, v))
      await reportMissingPerson(fd)
      toast.success('Missing person reported successfully!')
      nav('/cases')
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to submit')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.5px', marginBottom: 4 }}>
          Report Missing Person
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text3)' }}>
          Fill in details to register in the AI matching database
        </p>
      </div>

      <Section title="📷 Photo Upload">
        <div {...getRootProps()} style={{
          border: `2px dashed ${isDragActive ? 'var(--blue)' : 'var(--border2)'}`,
          borderRadius: 10, padding: preview ? 16 : 36,
          textAlign: 'center', cursor: 'pointer',
          background: isDragActive ? 'var(--blue-bg)' : 'var(--bg)',
          transition: 'all .2s',
        }}>
          <input {...getInputProps()} />
          {preview ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <img src={preview} alt="preview" style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--blue)' }} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 600, marginBottom: 3, color: 'var(--green2)' }}>✓ Photo uploaded</div>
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
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>JPG, PNG, WEBP · Clear face photo required for AI matching</div>
            </>
          )}
        </div>
      </Section>

      <Section title="👤 Person Details">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div><Label required>Full Name</Label><input className="input-field" placeholder="e.g. Rahul Sharma" value={form.name} onChange={e => set('name', e.target.value)} /></div>
          <div><Label required>Age</Label><input className="input-field" type="number" placeholder="e.g. 28" value={form.age} onChange={e => set('age', e.target.value)} /></div>
          <div>
            <Label>Gender</Label>
            <select className="input-field" value={form.gender} onChange={e => set('gender', e.target.value)}>
              <option value="">Select gender</option>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          
          <div>
            <Label required>Last Seen Location</Label>
            <input 
              className="input-field" 
              placeholder="Type City or State..." 
              value={form.last_seen_location} 
              onChange={e => set('last_seen_location', e.target.value)} 
              list="india-locations" 
            />
            <datalist id="india-locations">
              <option value="Chandigarh, Punjab" /><option value="Ludhiana, Punjab" /><option value="Amritsar, Punjab" /><option value="Jalandhar, Punjab" /><option value="Patiala, Punjab" />
              <option value="New Delhi, Delhi" /><option value="Gurugram, Haryana" /><option value="Faridabad, Haryana" /><option value="Panipat, Haryana" />
              <option value="Srinagar, J&K" /><option value="Jammu, J&K" /><option value="Shimla, Himachal" /><option value="Dehradun, Uttarakhand" />
              <option value="Jaipur, Rajasthan" /><option value="Jodhpur, Rajasthan" /><option value="Udaipur, Rajasthan" /><option value="Ajmer, Rajasthan" /><option value="Bikaner, Rajasthan" /><option value="Kota, Rajasthan" />
              <option value="Lucknow, UP" /><option value="Kanpur, UP" /><option value="Noida, UP" /><option value="Agra, UP" /><option value="Varanasi, UP" />
              <option value="Patna, Bihar" /><option value="Gaya, Bihar" /><option value="Mumbai, Maharashtra" /><option value="Pune, Maharashtra" /><option value="Nagpur, Maharashtra" />
              <option value="Ahmedabad, Gujarat" /><option value="Surat, Gujarat" /><option value="Vadodara, Gujarat" /><option value="Indore, MP" /><option value="Bhopal, MP" />
              <option value="Bengaluru, Karnataka" /><option value="Hyderabad, Telangana" /><option value="Chennai, Tamil Nadu" /><option value="Kochi, Kerala" /><option value="Kolkata, West Bengal" />
              <option value="Guwahati, Assam" /><option value="Bhubaneswar, Odisha" /><option value="Ranchi, Jharkhand" /><option value="Raipur, Chhattisgarh" />
            </datalist>
          </div>

          <div style={{ gridColumn: '1/-1' }}>
            <Label required>Missing Since (Day, Date & Time)</Label>
            <input className="input-field" type="datetime-local" value={form.last_seen_date} onChange={e => set('last_seen_date', e.target.value)} />
          </div>
        </div>
      </Section>

      <Section title="📞 Contact Information">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <Label required>Contact Name</Label>
            <input 
              className="input-field" 
              placeholder="e.g. Sudhir Kumar" 
              value={form.contact_name} 
              onChange={e => set('contact_name', e.target.value)} 
              list="relation-list"
            />
            <datalist id="relation-list">
              <option value="Father" /><option value="Mother" /><option value="Brother" /><option value="Sister" /><option value="Guardian" /><option value="Friend" />
            </datalist>
          </div>
          <div><Label required>Contact Phone</Label><input className="input-field" placeholder="+91 98765 43210" value={form.contact_phone} onChange={e => set('contact_phone', e.target.value)} /></div>
          <div style={{ gridColumn: '1/-1' }}>
            <Label>Contact Email</Label>
            <input className="input-field" type="email" value={form.contact_email} onChange={e => set('contact_email', e.target.value)} />
          </div>
        </div>
      </Section>

      <Section title="📝 Additional Details">
        <textarea className="input-field" style={{ minHeight: 90, resize: 'vertical' }}
          placeholder="Clothing description, identifying marks, last known activity..."
          value={form.description} onChange={e => set('description', e.target.value)} />
      </Section>

      <button className="btn-primary" style={{ width: '100%', padding: 16, fontSize: 15, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
        onClick={submit} disabled={loading}>
        {loading
          ? <><div style={{ width: 18, height: 18, border: '2px solid rgba(255,255,255,.4)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin .8s linear infinite' }} /> Submitting...</>
          : <><CheckCircle size={18} /> Submit Report</>
        }
      </button>
    </div>
  )
}