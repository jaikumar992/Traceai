import { Outlet, NavLink } from 'react-router-dom'
import { LayoutDashboard, UserPlus, ScanLine, Cctv, Users, Map as MapIcon, Bell, Search, FileSpreadsheet } from 'lucide-react'

const nav = [
  { path: '/',          label: 'Dashboard',     icon: LayoutDashboard },
  { path: '/report',    label: 'Report Missing', icon: UserPlus        },
  { path: '/scan',      label: 'AI Scan',       icon: ScanLine        },
  { path: '/livescan',  label: 'CCTV Scan',     icon: Cctv            },
  { path: '/cases',     label: 'All Cases',     icon: Users           },
  { path: '/map',       label: 'Map View',      icon: MapIcon         },
]

export default function Layout() {
  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#0d0d12', color:'#fff', fontFamily:'Inter,sans-serif' }}>

      {/* Sidebar */}
      <aside style={{ width:240, borderRight:'1px solid rgba(255,255,255,0.05)', background:'#0f0f15', display:'flex', flexDirection:'column', padding:24, position:'sticky', top:0, height:'100vh', flexShrink:0 }}>

        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:40 }}>
          <div style={{ width:40, height:40, background:'#6c5dd3', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 0 20px rgba(108,93,211,0.4)', flexShrink:0 }}>
            <ScanLine size={22} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize:18, fontWeight:800, letterSpacing:'-0.5px' }}>TraceAI</div>
            <div style={{ fontSize:10, color:'#63636e', letterSpacing:1 }}>MISSING FINDER</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, display:'flex', flexDirection:'column', gap:4 }}>
          {nav.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} end={path === '/'}
              style={({ isActive }) => ({
                display:'flex', alignItems:'center', gap:12,
                padding:'10px 14px', borderRadius:14, textDecoration:'none',
                fontSize:14, fontWeight:600, transition:'all .15s',
                background: isActive ? '#6c5dd3' : 'transparent',
                color: isActive ? '#fff' : '#a0a0ab',
                boxShadow: isActive ? '0 4px 15px rgba(108,93,211,0.3)' : 'none',
              })}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Profile */}
        <div style={{ paddingTop:20, borderTop:'1px solid rgba(255,255,255,0.05)', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:'50%', background:'linear-gradient(135deg,#6c5dd3,#4da3ff)', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700 }}>
            A
          </div>
          <div>
            <div style={{ fontSize:13, fontWeight:600 }}>Admin</div>
            <div style={{ fontSize:11, color:'#63636e' }}>TraceAI</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex:1, display:'flex', flexDirection:'column' }}>
        {/* Header */}
        <header style={{ height:60, borderBottom:'1px solid rgba(255,255,255,0.05)', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 32px', flexShrink:0 }}>
          <div style={{ position:'relative' }}>
            <Search style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:'#63636e' }} size={16} />
            <input placeholder="Search cases..." style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:'8px 14px 8px 36px', color:'#fff', fontSize:13, outline:'none', width:220 }} />
          </div>
          <Bell size={18} style={{ color:'#a0a0ab', cursor:'pointer' }} />
        </header>

        {/* Content */}
        <main style={{ flex:1, padding:32, overflowY:'auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}