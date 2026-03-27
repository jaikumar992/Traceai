import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Layout   from './components/Layout'
import Home     from './pages/Home'
import Report   from './pages/Report'
import Scan     from './pages/Scan'
import LiveScan from './pages/LiveScan'
import Cases    from './pages/Cases'
import MapView     from './pages/MapView'
import BulkImport   from './pages/BulkImport'
import CaseDetail   from './pages/CaseDetail'

export default function App() {
  return (
    <>
      <Toaster position="bottom-right" toastOptions={{
        style: { background:'#1a1a2e', color:'#fff',
          border:'1px solid rgba(108,93,211,0.3)',
          fontFamily:'Inter,sans-serif', borderRadius:'12px' }
      }} />
      <Routes>
        <Route path="/case/:id" element={<CaseDetail />}/>
        <Route path="/" element={<Layout />}>
          <Route index           element={<Home />}     />
          <Route path="report"   element={<Report />}   />
          <Route path="scan"     element={<Scan />}     />
          <Route path="livescan" element={<LiveScan />} />
          <Route path="cases"    element={<Cases />}    />
          <Route path="map"      element={<MapView />}  />
          <Route path="bulk"     element={<BulkImport />} />
          <Route path="case/:id" element={<CaseDetail />} />
        </Route>
      </Routes>
    </>
  )
}