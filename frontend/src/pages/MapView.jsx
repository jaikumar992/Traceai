import { useEffect, useRef, useState } from 'react'
import { getAllPersons } from '../utils/api'

// ── Hardcoded coordinates for Indian cities (no Geocoding API needed) ──
const CITY_COORDS = {
  'jaipur': { lat: 26.9124, lng: 75.7873 },
  'rajasthan': { lat: 27.0238, lng: 74.2179 },
  'jaipur, rajasthan': { lat: 26.9124, lng: 75.7873 },
  'ajmer': { lat: 26.4499, lng: 74.6399 },
  'ajmer, rajasthan': { lat: 26.4499, lng: 74.6399 },
  'jodhpur': { lat: 26.2389, lng: 73.0243 },
  'jodhpur, rajasthan': { lat: 26.2389, lng: 73.0243 },
  'udaipur': { lat: 24.5854, lng: 73.7125 },
  'kota': { lat: 25.2138, lng: 75.8648 },
  'bikaner': { lat: 28.0229, lng: 73.3119 },
  'alwar': { lat: 27.5530, lng: 76.6346 },
  'bharatpur': { lat: 27.2152, lng: 77.5030 },
  'sikar': { lat: 27.6094, lng: 75.1398 },

  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'bengaluru': { lat: 12.9716, lng: 77.5946 },
  'bangalore, karnataka': { lat: 12.9716, lng: 77.5946 },
  'bengaluru, karnataka': { lat: 12.9716, lng: 77.5946 },
  'mysore': { lat: 12.2958, lng: 76.6394 },
  'hubli': { lat: 15.3647, lng: 75.1240 },
  'mangalore': { lat: 12.9141, lng: 74.8560 },

  'mumbai': { lat: 19.0760, lng: 72.8777 },
  'mumbai, maharashtra': { lat: 19.0760, lng: 72.8777 },
  'pune': { lat: 18.5204, lng: 73.8567 },
  'pune, maharashtra': { lat: 18.5204, lng: 73.8567 },
  'nagpur': { lat: 21.1458, lng: 79.0882 },
  'nashik': { lat: 19.9975, lng: 73.7898 },
  'aurangabad': { lat: 19.8762, lng: 75.3433 },

  'delhi': { lat: 28.6139, lng: 77.2090 },
  'new delhi': { lat: 28.6139, lng: 77.2090 },
  'new delhi, delhi': { lat: 28.6139, lng: 77.2090 },

  'hyderabad': { lat: 17.3850, lng: 78.4867 },
  'hyderabad, telangana': { lat: 17.3850, lng: 78.4867 },
  'warangal': { lat: 17.9784, lng: 79.5941 },

  'chennai': { lat: 13.0827, lng: 80.2707 },
  'chennai, tamil nadu': { lat: 13.0827, lng: 80.2707 },
  'coimbatore': { lat: 11.0168, lng: 76.9558 },
  'madurai': { lat: 9.9252, lng: 78.1198 },

  'kolkata': { lat: 22.5726, lng: 88.3639 },
  'kolkata, west bengal': { lat: 22.5726, lng: 88.3639 },

  'ahmedabad': { lat: 23.0225, lng: 72.5714 },
  'ahmedabad, gujarat': { lat: 23.0225, lng: 72.5714 },
  'surat': { lat: 21.1702, lng: 72.8311 },
  'vadodara': { lat: 22.3072, lng: 73.1812 },

  'lucknow': { lat: 26.8467, lng: 80.9462 },
  'lucknow, uttar pradesh': { lat: 26.8467, lng: 80.9462 },
  'kanpur': { lat: 26.4499, lng: 80.3319 },
  'agra': { lat: 27.1767, lng: 78.0081 },
  'varanasi': { lat: 25.3176, lng: 82.9739 },
  'allahabad': { lat: 25.4358, lng: 81.8463 },
  'prayagraj': { lat: 25.4358, lng: 81.8463 },
  'meerut': { lat: 28.9845, lng: 77.7064 },
  'ghaziabad': { lat: 28.6692, lng: 77.4538 },
  'noida': { lat: 28.5355, lng: 77.3910 },

  'patna': { lat: 25.5941, lng: 85.1376 },
  'patna, bihar': { lat: 25.5941, lng: 85.1376 },
  'gaya': { lat: 24.7914, lng: 85.0002 },

  'bhopal': { lat: 23.2599, lng: 77.4126 },
  'bhopal, madhya pradesh': { lat: 23.2599, lng: 77.4126 },
  'indore': { lat: 22.7196, lng: 75.8577 },
  'indore, madhya pradesh': { lat: 22.7196, lng: 75.8577 },
  'jabalpur': { lat: 23.1815, lng: 79.9864 },
  'gwalior': { lat: 26.2183, lng: 78.1828 },

  'chandigarh': { lat: 30.7333, lng: 76.7794 },
  'amritsar': { lat: 31.6340, lng: 74.8723 },
  'ludhiana': { lat: 30.9010, lng: 75.8573 },
  'jalandhar': { lat: 31.3260, lng: 75.5762 },

  'dehradun': { lat: 30.3165, lng: 78.0322 },
  'haridwar': { lat: 29.9457, lng: 78.1642 },

  'ranchi': { lat: 23.3441, lng: 85.3096 },
  'ranchi, jharkhand': { lat: 23.3441, lng: 85.3096 },
  'jamshedpur': { lat: 22.8046, lng: 86.2029 },

  'bhubaneswar': { lat: 20.2961, lng: 85.8245 },
  'cuttack': { lat: 20.4625, lng: 85.8830 },

  'guwahati': { lat: 26.1445, lng: 91.7362 },

  'thiruvananthapuram': { lat: 8.5241, lng: 76.9366 },
  'kochi': { lat: 9.9312, lng: 76.2673 },
  'kozhikode': { lat: 11.2588, lng: 75.7804 },

  'visakhapatnam': { lat: 17.6868, lng: 83.2185 },
  'vijayawada': { lat: 16.5062, lng: 80.6480 },

  'shimla': { lat: 31.1048, lng: 77.1734 },

  'jammu': { lat: 32.7266, lng: 74.8570 },
  'srinagar': { lat: 34.0837, lng: 74.7973 },
}

function getCoords(location) {
  if (!location) return null
  const key = location.toLowerCase().trim()
  if (CITY_COORDS[key]) return CITY_COORDS[key]
  // Try partial match
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (key.includes(city) || city.includes(key)) return coords
  }
  return null
}

export default function MapView() {
  const mapRef     = useRef(null)
  const mapObjRef  = useRef(null)
  const markersRef = useRef({})
  const [persons, setPersons]     = useState([])
  const [selected, setSelected]   = useState(null)
  const [filter, setFilter]       = useState('all')
  const [mapReady, setMapReady]   = useState(false)
  const [error, setError]         = useState(null)
  const [search, setSearch]       = useState('')

  const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

  useEffect(() => {
    getAllPersons().then(r => setPersons(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!API_KEY || API_KEY === 'your_google_maps_api_key_here') {
      setError('Google Maps API key not configured.'); return
    }
    if (window.google) { initMap(); return }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&language=en&region=IN`
    script.async = true
    script.onload = () => initMap()
    script.onerror = () => setError('Failed to load Google Maps.')
    document.head.appendChild(script)
  }, [API_KEY])

  const initMap = () => {
    if (!mapRef.current || !window.google) return
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat: 22.5, lng: 80.0 },
      zoom: 5,
      mapTypeControl: true,
      fullscreenControl: true,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#0a1220' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#04080f' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#7a9ab0' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#162236' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#050e1a' }] },
        { featureType: 'poi', stylers: [{ visibility: 'off' }] },
        { featureType: 'administrative.country', elementType: 'geometry.stroke', stylers: [{ color: '#1e3350' }] },
      ]
    })
    mapObjRef.current = map
    setMapReady(true)
  }

  const placeMarker = (person, coords) => {
    if (!mapObjRef.current || !window.google || markersRef.current[person.id]) return
    const isFound = person.status === 'found'
    const fillColor = isFound ? '#00ff9d' : '#ff6b35'
    const position = new window.google.maps.LatLng(coords.lat, coords.lng)

    const marker = new window.google.maps.Marker({
      position, map: mapObjRef.current, title: person.name,
      animation: window.google.maps.Animation.DROP,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 13, fillColor, fillOpacity: 1,
        strokeColor: '#ffffff', strokeWeight: 2.5,
      }
    })

    const info = new window.google.maps.InfoWindow({
      content: `
        <div style="background:#0d1828;color:#c8e8f8;padding:16px;border-radius:12px;
          font-family:'Rajdhani',sans-serif;min-width:230px;border:1px solid #1e3350;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            <div style="width:10px;height:10px;border-radius:50%;background:${fillColor};flex-shrink:0;box-shadow:0 0 8px ${fillColor};"></div>
            <strong style="font-size:17px;">${person.name}</strong>
          </div>
          <div style="color:#5a7a90;font-size:12px;margin-bottom:4px;">👤 Age ${person.age} · ${person.gender || ''}</div>
          <div style="font-size:13px;margin-bottom:4px;">📍 ${person.last_seen_location}</div>
          <div style="font-size:12px;margin-bottom:4px;color:#5a7a90;">📅 ${person.last_seen_date}</div>
          ${person.contact_phone ? `<div style="font-size:12px;margin-bottom:10px;color:#5a7a90;">📞 ${person.contact_phone}</div>` : '<div style="margin-bottom:10px"></div>'}
          <div style="display:inline-block;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;
            background:${isFound ? 'rgba(0,255,157,0.15)' : 'rgba(255,107,53,0.15)'};
            color:${isFound ? '#00ff9d' : '#ff6b35'};
            border:1px solid ${isFound ? 'rgba(0,255,157,0.4)' : 'rgba(255,107,53,0.4)'};">
            ${person.status.toUpperCase()}
          </div>
        </div>`
    })

    marker.addListener('click', () => {
      Object.values(markersRef.current).forEach(m => m.info.close())
      info.open(mapObjRef.current, marker)
      setSelected(person)
    })

    markersRef.current[person.id] = { marker, info, position }
  }

  // Pin all persons when ready
  useEffect(() => {
    if (!mapReady || !mapObjRef.current || !window.google) return
    const toShow = persons.filter(p => filter === 'all' || p.status === filter)
    // Remove hidden
    Object.keys(markersRef.current).forEach(id => {
      if (!toShow.find(p => p.id === id)) {
        markersRef.current[id].marker.setMap(null)
        delete markersRef.current[id]
      }
    })
    // Add new
    toShow.forEach(person => {
      if (markersRef.current[person.id]) return
      const coords = getCoords(person.last_seen_location)
      if (coords) placeMarker(person, coords)
    })
  }, [mapReady, persons, filter])

  // Click person → zoom + bounce
  const focusPerson = (person) => {
    setSelected(person)
    const coords = getCoords(person.last_seen_location)
    if (!coords || !mapObjRef.current || !window.google) return

    // Place marker if not yet placed
    if (!markersRef.current[person.id]) placeMarker(person, coords)

    setTimeout(() => {
      const entry = markersRef.current[person.id]
      if (!entry) return
      Object.values(markersRef.current).forEach(m => m.info.close())
      mapObjRef.current.panTo(entry.position)
      mapObjRef.current.setZoom(13)
      entry.info.open(mapObjRef.current, entry.marker)
      entry.marker.setAnimation(window.google.maps.Animation.BOUNCE)
      setTimeout(() => entry.marker.setAnimation(null), 2500)
    }, 100)
  }

  const filteredPersons = persons
    .filter(p => filter === 'all' || p.status === filter)
    .filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.last_seen_location.toLowerCase().includes(search.toLowerCase())
    )

  const hasCoordsFor = (p) => !!getCoords(p.last_seen_location)

  return (
    <div style={{ height: 'calc(100vh - 40px)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--title)', fontSize: 24, fontWeight: 900, color: 'var(--cyan)', letterSpacing: 3, marginBottom: 2 }}>MAP VIEW</h1>
          <p style={{ fontFamily: 'var(--mono)', color: 'var(--muted2)', fontSize: 11 }}>// Click a person → map zooms to their location</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['all','missing','found'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '7px 14px', borderRadius: 8, border: '1px solid',
              borderColor: filter === f ? 'var(--cyan)' : 'var(--border2)',
              background: filter === f ? 'rgba(0,212,255,0.1)' : 'var(--surface)',
              color: filter === f ? 'var(--cyan)' : 'var(--muted2)',
              fontFamily: 'var(--mono)', fontSize: 11, cursor: 'pointer',
              letterSpacing: 1, textTransform: 'uppercase', transition: 'all 0.2s',
            }}>
              {f} ({f === 'all' ? persons.length : persons.filter(p => p.status === f).length})
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', gap: 14, minHeight: 0 }}>
        {/* Sidebar */}
        <div style={{ width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column', background: 'var(--card)', border: '1px solid var(--border2)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
            <input
              style={{ width: '100%', background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 7, padding: '8px 11px', color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: 12, outline: 'none' }}
              placeholder="🔍 Search name or city..."
              value={search} onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredPersons.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--muted2)', fontFamily: 'var(--mono)', fontSize: 12 }}>No records found</div>
            ) : filteredPersons.map(p => {
              const hasCoords = hasCoordsFor(p)
              return (
                <div key={p.id} onClick={() => hasCoords && focusPerson(p)} style={{
                  padding: '11px 12px', borderBottom: '1px solid var(--border)',
                  cursor: hasCoords ? 'pointer' : 'default',
                  background: selected?.id === p.id ? 'rgba(0,212,255,0.1)' : 'transparent',
                  borderLeft: `3px solid ${selected?.id === p.id ? 'var(--cyan)' : 'transparent'}`,
                  transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 10,
                  opacity: hasCoords ? 1 : 0.6,
                }}>
                  <img
                    src={`${API_URL}/${p.photo_path}`} alt={p.name}
                    style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: `2px solid ${p.status === 'missing' ? 'var(--orange)' : 'var(--green)'}` }}
                    onError={e => { e.target.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%230d1828"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: selected?.id === p.id ? 'var(--cyan)' : 'var(--text)' }}>{p.name}</div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--muted2)', marginTop: 2 }}>📍 {p.last_seen_location}</div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, marginTop: 1, color: hasCoords ? 'var(--green)' : 'var(--orange)' }}>
                      {hasCoords ? '✅ Pinned on map' : '⚠️ Location not recognized'}
                    </div>
                  </div>
                  <div style={{ width: 9, height: 9, borderRadius: '50%', flexShrink: 0, background: p.status === 'missing' ? 'var(--orange)' : 'var(--green)', boxShadow: `0 0 7px ${p.status === 'missing' ? 'var(--orange)' : 'var(--green)'}` }} />
                </div>
              )
            })}
          </div>

          {selected && (
            <div style={{ padding: 14, borderTop: '1px solid var(--border2)', background: 'var(--surface)' }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--cyan)', letterSpacing: 2, marginBottom: 8 }}>// SELECTED PERSON</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <img src={`${API_URL}/${selected.photo_path}`} alt={selected.name}
                  style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', border: `2px solid ${selected.status === 'missing' ? 'var(--orange)' : 'var(--green)'}` }}
                  onError={e => { e.target.src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%230d1828"/><text x="50%" y="55%" text-anchor="middle" font-size="40">👤</text></svg>' }}
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{selected.name}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted2)' }}>Age {selected.age} · {selected.gender}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted2)' }}>📍 {selected.last_seen_location}</div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted2)' }}>📞 {selected.contact_phone}</div>
                </div>
              </div>
              <div style={{ display: 'inline-block', marginTop: 10, padding: '3px 12px', borderRadius: 20, fontSize: 11, fontWeight: 700, fontFamily: 'var(--mono)', background: selected.status === 'missing' ? 'rgba(255,107,53,0.15)' : 'rgba(0,255,157,0.1)', color: selected.status === 'missing' ? 'var(--orange)' : 'var(--green)', border: `1px solid ${selected.status === 'missing' ? 'rgba(255,107,53,0.3)' : 'rgba(0,255,157,0.2)'}` }}>
                {selected.status.toUpperCase()}
              </div>
            </div>
          )}
        </div>

        {/* Map */}
        <div style={{ flex: 1, position: 'relative', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border2)' }}>
          {error ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: 'var(--card)', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 40 }}>🗺️</div>
              <div style={{ fontFamily: 'var(--mono)', color: 'var(--orange)', fontSize: 13 }}>{error}</div>
            </div>
          ) : (
            <>
              <div ref={mapRef} style={{ width: '100%', height: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted2)', fontFamily: 'var(--mono)' }}>Loading map...</div>
              </div>
              <div style={{ position: 'absolute', bottom: 20, left: 16, background: 'rgba(7,13,24,0.93)', border: '1px solid var(--border2)', borderRadius: 10, padding: '12px 16px', fontFamily: 'var(--mono)', fontSize: 12, backdropFilter: 'blur(10px)' }}>
                <div style={{ color: 'var(--cyan)', letterSpacing: 2, marginBottom: 10, fontSize: 10 }}>// LEGEND</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 }}>
                  <div style={{ width: 13, height: 13, borderRadius: '50%', background: '#ff6b35', border: '2px solid white', boxShadow: '0 0 6px #ff6b35' }} />
                  <span>Missing</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 13, height: 13, borderRadius: '50%', background: '#00ff9d', border: '2px solid white', boxShadow: '0 0 6px #00ff9d' }} />
                  <span>Found</span>
                </div>
              </div>
              {!selected && (
                <div style={{ position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', background: 'rgba(7,13,24,0.9)', border: '1px solid var(--border2)', borderRadius: 8, padding: '8px 16px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--cyan)', backdropFilter: 'blur(6px)', whiteSpace: 'nowrap' }}>
                  👈 Click a person from the sidebar
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
