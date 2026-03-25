import axios from 'axios'

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000' })

export const reportMissingPerson = (data) => API.post('/api/report', data)
export const scanPhoto            = (data) => API.post('/api/scan', data)
export const getAllPersons         = ()     => API.get('/api/persons')
export const getPerson            = (id)   => API.get(`/api/persons/${id}`)
export const updateStatus         = (id, status) => API.patch(`/api/persons/${id}/status`, { status })
export const getStats             = ()     => API.get('/api/stats')