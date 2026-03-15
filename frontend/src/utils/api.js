import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

export const reportMissingPerson = (formData) =>
  API.post('/api/report', formData, { headers: { 'Content-Type': 'multipart/form-data' } })

export const scanPhoto = (formData) =>
  API.post('/api/scan', formData, { headers: { 'Content-Type': 'multipart/form-data' } })

export const getAllPersons = () => API.get('/api/persons')

export const getPerson = (id) => API.get(`/api/persons/${id}`)

export const updateStatus = (id, status) => {
  const fd = new FormData()
  fd.append('status', status)
  return API.patch(`/api/persons/${id}/status`, fd)
}

export const getStats = () => API.get('/api/stats')

export default API
