import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout from './components/Layout'
import Home from './pages/Home'
import Report from './pages/Report'
import Scan from './pages/Scan'
import Cases from './pages/Cases'
import MapView from './pages/MapView'
import LiveScan from './pages/LiveScan'

export default function App() {
  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#ffffff',
            color: '#202124',
            border: '1px solid #dadce0',
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 500,
            fontSize: '14px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(60,64,67,0.15)',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="report"    element={<Report />}   />
          <Route path="scan"      element={<Scan />}     />
          <Route path="livescan"  element={<LiveScan />} />
          <Route path="cases"     element={<Cases />}    />
          <Route path="map"       element={<MapView />}  />
        </Route>
      </Routes>
    </>
  )
}