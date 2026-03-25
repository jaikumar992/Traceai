import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getAllPersons } from '../utils/api'

const CITY_COORDS = {
  'jaipur':           { lat:26.9124, lng:75.7873 },
  'jaipur, rajasthan':{ lat:26.9124, lng:75.7873 },
  'ajmer':            { lat:26.4499, lng:74.6399 },
  'ajmer, rajasthan': { lat:26.4499, lng:74.6399 },
  'ajmer,rajasthan':  { lat:26.4499, lng:74.6399 },
  'jodhpur':          { lat:26.2389, lng:73.0243 },
  'udaipur':          { lat:24.5854, lng:73.7125 },
  'kota':             { lat:25.2138, lng:75.8648 },
  'bikaner':          { lat:28.0229, lng:73.3119 },
  'kukas':            { lat:27.0298, lng:75.8937 },
  'kukas, rajasthan': { lat:27.0298, lng:75.8937 },
  'delhi':            { lat:28.6139, lng:77.2090 },
  'new delhi':        { lat:28.6139, lng:77.2090 },
  'mumbai':           { lat:19.0760, lng:72.8777 },
  'mumbai, maharashtra':{ lat:19.0760, lng:72.8777 },
  'pune':             { lat:18.5204, lng:73.8567 },
  'nagpur':           { lat:21.1458, lng:79.0882 },
  'bangalore':        { lat:12.9716, lng:77.5946 },
  'bengaluru':        { lat:12.9716, lng:77.5946 },
  'bangalore, karnataka': { lat:12.9716, lng:77.5946 },
  'hyderabad':        { lat:17.3850, lng:78.4867 },
  'chennai':          { lat:13.0827, lng:80.2707 },
  'chennai, tamil nadu': { lat:13.0827, lng:80.2707 },
  'kolkata':          { lat:22.5726, lng:88.3639 },
  'ahmedabad':        { lat:23.0225, lng:72.5714 },
  'surat':            { lat:21.1702, lng:72.8311 },
  'lucknow':          { lat:26.8467, lng:80.9462 },
  'kanpur':           { lat:26.4499, lng:80.3319 },
  'agra':             { lat:27.1767, lng:78.0081 },
  'varanasi':         { lat:25.3176, lng:82.9739 },
  'patna':            { lat:25.5941, lng:85.1376 },
  'bhopal':           { lat:23.2599, lng:77.4126 },
  'indore':           { lat:22.7196, lng:75.8577 },
  'chandigarh':       { lat:30.7333, lng:76.7794 },
  'amritsar':         { lat:31.6340, lng:74.8723 },
  'dehradun':         { lat:30.3165, lng:78.0322 },
  'ranchi':           { lat:23.3441, lng:85.3096 },
  'bhubaneswar':      { lat:20.2961, lng:85.8245 },
  'guwahati':         { lat:26.1445, lng:91.7362 },
  'kochi':            { lat:9.9312,  lng:76.2673 },
  'thiruvananthapuram':{ lat:8.5241, lng:76.9366 },
  'visakhapatnam':    { lat:17.6868, lng:83.2185 },
  'vijayawada':       { lat:16.5062, lng:80.6480 },
  'srinagar':         { lat:34.0837, lng:74.7973 },
  'jammu':            { lat:32.7266, lng:74.8570 },
  'shimla':           { lat:31.1048, lng:77.1734 },
  'noida':            { lat:28.5355, lng:77.3910 },
  'ghaziabad':        { lat:28.6692, lng:77.4538 },
}

function getCoords(location) {
  if (!location) return null
  const key = location.toLowerCase().trim().replace(/\s+/g,' ')
  if (CITY_COORDS[key]) return CITY_COORDS[key]
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    if (key.includes(city) || city.includes(key)) return coords
  }
  return null
}

function jitter(c, i) {
  const off=0.018, ang=(i*137.5)*(Math.PI/180)
  return { lat: c.lat+Math.cos(ang)*off*i, lng: c.lng+Math.sin(ang)*off*i }
}

const API_URL  = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || ''

export default function MapView() {
  const mapRef      = useRef(null)
  const mapObj      = useRef(null)
  const markers     = useRef({})
  const infoWin     = useRef(null)
  const routeLines  = useRef([])   // store all drawn route lines

  const [persons, setPersons]       = useState([])
  const [selected, setSelected]     = useState(null)
  const [filter, setFilter]         = useState('all')
  const [search, setSearch]         = useState('')
  const [ready, setReady]           = useState(false)
  const [error, setError]           = useState(null)
  const [activeRoute, setActiveRoute] = useState(null) // { name, from, to, dist }

  const { state } = useLocation()

  useEffect(() => { getAllPersons().then(r => setPersons(r.data)).catch(() => {}) }, [])

  // Load Google Maps
  useEffect(() => {
    if (!MAPS_KEY || MAPS_KEY === 'YOUR_GOOGLE_MAPS_API_KEY_HERE') {
      setError('Add VITE_GOOGLE_MAPS_KEY in frontend/.env'); return
    }
    if (window.google) { initMap(); return }
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&language=en&region=IN`
    script.async = true
    script.onload  = () => initMap()
    script.onerror = () => setError('Google Maps failed to load')
    document.head.appendChild(script)
  }, [])

  const initMap = () => {
    if (!mapRef.current || mapObj.current) return
    const map = new window.google.maps.Map(mapRef.current, {
      center: { lat:22.5, lng:80 }, zoom:5,
      mapTypeControl:true, fullscreenControl:true,
      styles:[
        { elementType:'geometry',           stylers:[{color:'#0d0d12'}] },
        { elementType:'labels.text.stroke', stylers:[{color:'#0d0d12'}] },
        { elementType:'labels.text.fill',   stylers:[{color:'#6c5dd3'}] },
        { featureType:'road', elementType:'geometry', stylers:[{color:'#1a1a2e'}] },
        { featureType:'water', elementType:'geometry', stylers:[{color:'#050e1a'}] },
        { featureType:'poi', stylers:[{visibility:'off'}] },
        { featureType:'administrative.country', elementType:'geometry.stroke', stylers:[{color:'#6c5dd330'}] },
      ]
    })
    mapObj.current = map
    infoWin.current = new window.google.maps.InfoWindow()
    setReady(true)
  }

  // ── Draw route line from reported → detected location ──────────────────
  const drawRoute = (fromLocation, toLocation, personName, map) => {
    if (!map || !window.google) return

    const from = getCoords(fromLocation)
    const to   = getCoords(toLocation)
    if (!from || !to) return

    // Clear previous routes
    routeLines.current.forEach(r => r.setMap(null))
    routeLines.current = []

    // Dashed animated route line
    const lineSymbol = {
      path: 'M 0,-1 0,1',
      strokeOpacity: 1,
      scale: 4,
    }

    const routeLine = new window.google.maps.Polyline({
      path: [{ lat:from.lat, lng:from.lng }, { lat:to.lat, lng:to.lng }],
      geodesic: true,
      strokeColor: '#6c5dd3',
      strokeOpacity: 0,
      strokeWeight: 3,
      icons: [{
        icon: lineSymbol,
        offset: '0',
        repeat: '20px',
      }],
      map,
    })
    routeLines.current.push(routeLine)

    // Solid background line (faint)
    const bgLine = new window.google.maps.Polyline({
      path: [{ lat:from.lat, lng:from.lng }, { lat:to.lat, lng:to.lng }],
      geodesic: true,
      strokeColor: '#6c5dd3',
      strokeOpacity: 0.15,
      strokeWeight: 6,
      map,
    })
    routeLines.current.push(bgLine)

    // START marker — red pin (reported/missing location)
    const startMarker = new window.google.maps.Marker({
      position: { lat:from.lat, lng:from.lng },
      map,
      title: `Reported: ${fromLocation}`,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 14, fillColor: '#ff4d4d', fillOpacity: 1,
        strokeColor: '#fff', strokeWeight: 3,
      },
      zIndex: 10,
    })
    startMarker.bindPopup = () => {}
    startMarker.addListener('click', () => {
      infoWin.current.setContent(`
        <div style="background:#1a1a2e;color:#fff;padding:14px;border-radius:12px;font-family:Inter,sans-serif;border:1px solid rgba(255,77,77,0.3);min-width:180px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <div style="width:10px;height:10px;border-radius:50%;background:#ff4d4d;flex-shrink:0"></div>
            <b style="font-size:13px">START — Reported Location</b>
          </div>
          <p style="margin:0;color:#a0a0ab;font-size:12px">📋 ${fromLocation}</p>
          <p style="margin:6px 0 0;color:#ff4d4d;font-size:11px;font-weight:700">Missing from here</p>
        </div>`)
      infoWin.current.open(map, startMarker)
    })
    routeLines.current.push(startMarker)

    // END marker — green pin (detected location)
    const endMarker = new window.google.maps.Marker({
      position: { lat:to.lat, lng:to.lng },
      map,
      title: `Detected: ${toLocation}`,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 16, fillColor: '#22c55e', fillOpacity: 1,
        strokeColor: '#fff', strokeWeight: 3,
      },
      animation: window.google.maps.Animation.BOUNCE,
      zIndex: 20,
    })
    endMarker.addListener('click', () => {
      infoWin.current.setContent(`
        <div style="background:#1a1a2e;color:#fff;padding:14px;border-radius:12px;font-family:Inter,sans-serif;border:1px solid rgba(34,197,94,0.3);min-width:180px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
            <div style="width:10px;height:10px;border-radius:50%;background:#22c55e;flex-shrink:0"></div>
            <b style="font-size:13px">END — Detected Here!</b>
          </div>
          <p style="margin:0;color:#a0a0ab;font-size:12px">📍 ${toLocation}</p>
          <p style="margin:6px 0 0;color:#22c55e;font-size:11px;font-weight:700">Person found at this location</p>
        </div>`)
      infoWin.current.open(map, endMarker)
    })
    // Stop bounce after 3 seconds
    setTimeout(() => endMarker.setAnimation(null), 3000)
    routeLines.current.push(endMarker)

    // Calculate approximate distance
    const R = 6371
    const dLat = (to.lat - from.lat) * Math.PI/180
    const dLng = (to.lng - from.lng) * Math.PI/180
    const a = Math.sin(dLat/2)**2 + Math.cos(from.lat*Math.PI/180)*Math.cos(to.lat*Math.PI/180)*Math.sin(dLng/2)**2
    const dist = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)))

    setActiveRoute({ name:personName, from:fromLocation, to:toLocation, dist })

    // Fit map to show both points
    const bounds = new window.google.maps.LatLngBounds()
    bounds.extend({ lat:from.lat, lng:from.lng })
    bounds.extend({ lat:to.lat, lng:to.lng })
    map.fitBounds(bounds, 80)
  }

  // Handle route state from LiveScan/Cases
  useEffect(() => {
    if (!ready || !mapObj.current) return
    // From navigation state (LiveScan/Cases)
    if (state?.from) {
      const to = state.to || state.detectedAt || ''
      if (to && to !== state.from) drawRoute(state.from, to, state.name || 'Person', mapObj.current)
    }
  }, [ready, state])

  // Auto-draw routes for found persons with different detected location
  useEffect(() => {
    if (!ready || !mapObj.current || !persons.length) return
    const foundWithRoute = persons.filter(p =>
      p.status === 'found' &&
      p.detected_location &&
      p.detected_location !== p.last_seen_location &&
      getCoords(p.last_seen_location) &&
      getCoords(p.detected_location)
    )
    // Draw route for most recently found person automatically
    if (foundWithRoute.length > 0 && !activeRoute && !state?.from) {
      const latest = foundWithRoute[foundWithRoute.length - 1]
      drawRoute(latest.last_seen_location, latest.detected_location, latest.name, mapObj.current)
    }
  }, [ready, persons])

  // Place markers
  useEffect(() => {
    if (!ready || !mapObj.current) return
    const map = mapObj.current
    const toShow = persons.filter(p => filter==='all' || p.status===filter)
    const cityIdx = {}

    // Hide ALL markers when route is active
    if (activeRoute) {
      Object.values(markers.current).forEach(m => m.setMap(null))
      return
    }

    Object.keys(markers.current).forEach(id => {
      if (!toShow.find(p=>String(p.id)===id)) {
        markers.current[id].setMap(null); delete markers.current[id]
      } else {
        // Re-show markers when route is cleared
        markers.current[id].setMap(map)
      }
    })

    toShow.forEach((p, idx) => {
      if (markers.current[String(p.id)]) return
      const base = getCoords(p.last_seen_location)
      if (!base) return
      const key = `${base.lat},${base.lng}`
      const ci  = cityIdx[key]||0; cityIdx[key]=ci+1
      const c   = ci===0?base:jitter(base,ci)
      const miss= p.status==='missing'
      const col = miss?'#ff4d4d':'#22c55e'

      const marker = new window.google.maps.Marker({
        position: { lat:c.lat, lng:c.lng },
        map,
        title: p.name,
        animation: window.google.maps.Animation.DROP,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale:14, fillColor:col, fillOpacity:1,
          strokeColor:'#fff', strokeWeight:2.5,
        }
      })

      marker.addListener('click', () => {
        infoWin.current.setContent(`
          <div style="background:#1a1a2e;color:#fff;padding:16px;border-radius:14px;min-width:220px;font-family:Inter,sans-serif;border:1px solid rgba(108,93,211,0.3)">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
              <div style="width:10px;height:10px;border-radius:50%;background:${col};box-shadow:0 0 8px ${col}"></div>
              <strong style="font-size:16px">${p.name}</strong>
            </div>
            <div style="font-size:12px;color:#a0a0ab;margin-bottom:4px">Age ${p.age} · ${p.gender||''}</div>
            <div style="font-size:13px;margin-bottom:4px">📍 ${p.last_seen_location}</div>
            <div style="font-size:12px;color:#a0a0ab;margin-bottom:10px">📅 ${p.last_seen_date||''}</div>
            <span style="padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;
              background:${miss?'rgba(255,77,77,0.15)':'rgba(34,197,94,0.15)'};
              color:${col};border:1px solid ${col}44">
              ${p.status.toUpperCase()}
            </span>
          </div>`)
        infoWin.current.open(map, marker)
        setSelected(p)
      })
      markers.current[String(p.id)] = marker
    })
  }, [ready, persons, filter])

  const focusPerson = (p) => {
    setSelected(p)
    const c = getCoords(p.last_seen_location)
    if (!c || !mapObj.current) return
    mapObj.current.panTo({ lat:c.lat, lng:c.lng })
    mapObj.current.setZoom(12)
    setTimeout(() => {
      const m = markers.current[String(p.id)]
      if (m) { infoWin.current.close(); infoWin.current.open(mapObj.current, m) }
    }, 400)
  }

  const clearRoute = () => {
    routeLines.current.forEach(r => r.setMap(null))
    routeLines.current = []
    setActiveRoute(null)
    // Re-show all markers after clearing route
    if (mapObj.current) {
      Object.values(markers.current).forEach(m => m.setMap(mapObj.current))
    }
  }

  const filtered = persons
    .filter(p => filter==='all' || p.status===filter)
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.last_seen_location||'').toLowerCase().includes(search.toLowerCase()))

  return (
    <div style={{ height:'calc(100vh - 130px)', display:'flex', flexDirection:'column' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:10 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:800, marginBottom:2 }}>Map View</h1>
          <p style={{ fontSize:12, color:'#63636e' }}>Click person → zoom to location · Found persons show route line</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {['all','missing','found'].map(f=>(
            <button key={f} onClick={()=>setFilter(f)} style={{ padding:'6px 16px', borderRadius:20, border:'none', cursor:'pointer', fontWeight:700, fontSize:12, textTransform:'uppercase', letterSpacing:1, transition:'all .15s', background:filter===f?'#6c5dd3':'rgba(255,255,255,0.05)', color:filter===f?'#fff':'#a0a0ab' }}>
              {f} ({f==='all'?persons.length:persons.filter(p=>p.status===f).length})
            </button>
          ))}
        </div>
      </div>

      {/* Active Route Banner */}
      {activeRoute && (
        <div style={{ background:'rgba(108,93,211,0.1)', border:'1px solid rgba(108,93,211,0.3)', borderRadius:12, padding:'10px 16px', marginBottom:12, display:'flex', alignItems:'center', gap:12, flexWrap:'wrap' }}>
          <div style={{ flex:1 }}>
            <span style={{ fontSize:13, fontWeight:700, color:'#6c5dd3' }}>🗺️ Route: {activeRoute.name}</span>
            <div style={{ fontSize:12, color:'#a0a0ab', marginTop:2, display:'flex', gap:12, flexWrap:'wrap' }}>
              <span style={{ color:'#ff4d4d' }}>🔴 Start: {activeRoute.from}</span>
              <span style={{ color:'#a0a0ab' }}>→</span>
              <span style={{ color:'#22c55e' }}>🟢 End: {activeRoute.to}</span>
              <span style={{ color:'#ffcf52' }}>📏 ~{activeRoute.dist} km</span>
            </div>
          </div>
          <button onClick={clearRoute} style={{ padding:'5px 12px', borderRadius:8, border:'1px solid rgba(255,255,255,0.1)', background:'rgba(255,77,77,0.1)', color:'#ff4d4d', fontSize:12, cursor:'pointer', fontWeight:600 }}>
            ✕ Clear Route
          </button>
        </div>
      )}

      <div style={{ flex:1, display:'flex', gap:14, minHeight:0 }}>
        {/* Sidebar */}
        <div style={{ width:240, flexShrink:0, display:'flex', flexDirection:'column', background:'#111118', border:'1px solid rgba(255,255,255,0.05)', borderRadius:16, overflow:'hidden' }}>
          <div style={{ padding:'10px 12px', borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
            <input style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'7px 10px', color:'#fff', fontSize:12, outline:'none', boxSizing:'border-box' }}
              placeholder="🔍 Search..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <div style={{ flex:1, overflowY:'auto' }}>
            {filtered.map(p => {
              const has = !!getCoords(p.last_seen_location)
              const col = p.status==='missing'?'#ff4d4d':'#22c55e'
              const isFound = p.status === 'found'
              return (
                <div key={p.id} style={{ padding:'10px 12px', borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:has?'pointer':'default', opacity:has?1:0.4, background:selected?.id===p.id?'rgba(108,93,211,0.12)':'transparent', borderLeft:`3px solid ${selected?.id===p.id?'#6c5dd3':'transparent'}`, display:'flex', alignItems:'center', gap:10 }}>
                  <img src={`${API_URL}/${p.photo_path}`} alt={p.name} style={{ width:38, height:38, borderRadius:8, objectFit:'cover', flexShrink:0, border:`2px solid ${col}` }} onError={e=>e.target.style.display='none'}/>
                  <div style={{ flex:1, minWidth:0 }} onClick={()=>has&&focusPerson(p)}>
                    <div style={{ fontWeight:700, fontSize:13, color:selected?.id===p.id?'#6c5dd3':'#fff', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</div>
                    <div style={{ fontSize:11, color:'#63636e', marginTop:2 }}>📍 {p.last_seen_location}</div>
                    {p.detected_location && p.detected_location !== p.last_seen_location && (
                      <div style={{ fontSize:10, color:'#22c55e', marginTop:1 }}>🟢 Found: {p.detected_location}</div>
                    )}
                    <div style={{ fontSize:10, color:has?col:'#ff4d4d', marginTop:1 }}>{has?'✅ On map':'⚠️ Not found'}</div>
                  </div>
                  {/* Show route button when detected_location is different from reported */}
                  {has && p.detected_location && p.detected_location !== p.last_seen_location && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (mapObj.current) drawRoute(p.last_seen_location, p.detected_location, p.name, mapObj.current)
                      }}
                      title={`Route: ${p.last_seen_location} → ${p.detected_location}`}
                      style={{ padding:'4px 8px', borderRadius:6, border:'none', background:'rgba(108,93,211,0.2)', color:'#6c5dd3', fontSize:10, cursor:'pointer', fontWeight:700, flexShrink:0, whiteSpace:'nowrap' }}>
                      🗺️ Route
                    </button>
                  )}
                  <div style={{ width:8, height:8, borderRadius:'50%', background:col, flexShrink:0 }}/>
                </div>
              )
            })}
          </div>
        </div>

        {/* Map */}
        <div style={{ flex:1, borderRadius:16, overflow:'hidden', border:'1px solid rgba(255,255,255,0.05)', position:'relative' }}>
          {error ? (
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100%', background:'#111118', flexDirection:'column', gap:16, padding:32, textAlign:'center' }}>
              <div style={{ fontSize:48 }}>🗺️</div>
              <div style={{ color:'#ff4d4d', fontSize:13, fontFamily:'IBM Plex Mono,monospace' }}>{error}</div>
              <div style={{ color:'#a0a0ab', fontSize:12 }}>
                1. Go to <a href="https://console.cloud.google.com" target="_blank" style={{ color:'#6c5dd3' }}>Google Cloud Console</a><br/>
                2. Enable Maps JavaScript API<br/>
                3. Create API Key → add to frontend/.env
              </div>
            </div>
          ) : (
            <>
              <div ref={mapRef} style={{ width:'100%', height:'100%' }}/>

              {/* Route Legend */}
              {activeRoute && (
                <div style={{ position:'absolute', top:16, left:'50%', transform:'translateX(-50%)', zIndex:1000, background:'rgba(17,17,24,0.95)', border:'1px solid rgba(108,93,211,0.3)', borderRadius:12, padding:'10px 18px', display:'flex', alignItems:'center', gap:12, backdropFilter:'blur(10px)', whiteSpace:'nowrap' }}>
                  <span style={{ fontSize:11, color:'#ff4d4d', fontWeight:700 }}>🔴 {activeRoute.from}</span>
                  <div style={{ width:40, height:2, background:'linear-gradient(90deg,#ff4d4d,#6c5dd3,#22c55e)', borderRadius:2 }}/>
                  <span style={{ fontSize:11, color:'#22c55e', fontWeight:700 }}>🟢 {activeRoute.to}</span>
                  <span style={{ fontSize:11, color:'#ffcf52' }}>~{activeRoute.dist}km</span>
                </div>
              )}

              {!ready && !error && (
                <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'#0d0d12', color:'#63636e', fontSize:13 }}>
                  Loading Google Maps...
                </div>
              )}

              {/* Legend */}
              <div style={{ position:'absolute', bottom:20, left:12, zIndex:1000, background:'rgba(17,17,24,0.95)', border:'1px solid rgba(108,93,211,0.2)', borderRadius:12, padding:'10px 14px', fontSize:12, backdropFilter:'blur(10px)' }}>
                <div style={{ fontWeight:700, color:'#6c5dd3', marginBottom:8, fontSize:11, letterSpacing:1 }}>LEGEND</div>
                {[['#ff4d4d','🔴 Missing (Start)'],['#22c55e','🟢 Found (End)'],['#6c5dd3','— Route Line']].map(([c,l])=>(
                  <div key={l} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                    {l.includes('Route') ? (
                      <div style={{ width:20, height:2, background:c, borderRadius:2 }}/>
                    ) : (
                      <div style={{ width:10, height:10, borderRadius:'50%', background:c, border:'2px solid #fff' }}/>
                    )}
                    <span style={{ color:'#a0a0ab', fontSize:11 }}>{l}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}