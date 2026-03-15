// ─────────────────────────────────────────────────────────────────────────────
// frontend/src/utils/pdfDownload.js
// Import aur use karo Scan.jsx aur LiveScan.jsx mein
// ─────────────────────────────────────────────────────────────────────────────

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * Download PDF report for a scan result.
 * @param {object} results  - Scan results from /api/scan
 * @param {string} personId - ID of the matched person
 * @param {File}   photo    - The query photo file used in scan
 */
export async function downloadScanPDF(results, personId, photo = null) {
  try {
    const fd = new FormData()
    fd.append('person_id', personId)
    fd.append('scan_id', results.scan_id || '')
    fd.append('matches', JSON.stringify(
      results.matches.map(m => ({
        person_id: m.person_id,
        name: m.name,
        age: m.age,
        last_seen_location: m.last_seen_location,
        photo_path: m.photo_path,
        confidence: m.confidence,
        distance: m.distance,
      }))
    ))
    fd.append('total_scanned', results.total_scanned)
    fd.append('scan_time', results.scan_time)
    fd.append('location', results.location || '')
    if (photo) fd.append('query_photo', photo)

    const response = await fetch(`${API_URL}/api/scan/pdf`, {
      method: 'POST',
      body: fd,
    })

    if (!response.ok) throw new Error('PDF generation failed')

    // Trigger download
    const blob = await response.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `TraceAI_Report_${new Date().toISOString().slice(0,10)}.pdf`
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch (err) {
    console.error('PDF download error:', err)
    throw err
  }
}

/**
 * Download PDF for a missing person profile (no scan).
 * @param {string} personId
 * @param {string} personName
 */
export async function downloadPersonPDF(personId, personName = 'Report') {
  try {
    const response = await fetch(`${API_URL}/api/report/pdf/${personId}`, {
      method: 'POST',
    })
    if (!response.ok) throw new Error('PDF generation failed')

    const blob = await response.blob()
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href     = url
    a.download = `TraceAI_${personName.replace(/ /g,'_')}.pdf`
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch (err) {
    console.error('PDF download error:', err)
    throw err
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// HOW TO USE in Scan.jsx — "Download Report" button mein yeh add karo:
// ─────────────────────────────────────────────────────────────────────────────
/*
import { downloadScanPDF } from '../utils/pdfDownload'
import toast from 'react-hot-toast'

// Results section mein Download Report button:
{
  icon: '📄',
  label: 'Download Report',
  action: async () => {
    if (!results || !results.matches?.length) {
      toast.error('No match to generate report for')
      return
    }
    const toastId = toast.loading('Generating PDF...')
    try {
      const topMatch = results.matches[0]
      await downloadScanPDF(results, topMatch.person_id, photo)
      toast.success('Report downloaded!', { id: toastId })
    } catch {
      toast.error('PDF generation failed', { id: toastId })
    }
  }
}
*/
