import axios from 'axios'

const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

export const setAuthToken = (token) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common['Authorization']
  }
}

// Users
export const ambulanceLogin = (ambulanceId) =>
  api.post('/users/ambulance-login/', { ambulance_id: ambulanceId })

export const jwtLogin = (username, password) =>
  api.post('/users/login/', { username, password })

// Ambulances
export const listAmbulances = () => api.get('/ambulances/')
export const selectAmbulance = (ambulanceId) =>
  api.post('/ambulances/select/', { ambulance_id: ambulanceId })
export const setEmergency = (ambulanceId, { destination_lat, destination_lng, route_points }) =>
  api.post(`/ambulances/${ambulanceId}/emergency/`, {
    destination_lat,
    destination_lng,
    route_points,
  })
export const updatePosition = (ambulanceId, { lat, lng, heading }) =>
  api.post(`/ambulances/${ambulanceId}/update-position/`, { lat, lng, heading })
export const resetEmergency = (ambulanceId) =>
  api.post(`/ambulances/${ambulanceId}/reset-emergency/`)

// Public map
export const getPublicMapData = () => api.get('/ambulances/public-map/')

// Signals
export const listSignals = () => api.get('/signals/')
export const setSignalGreen = (signalId, ambulanceId) =>
  api.post(`/signals/${signalId}/set-green/`, { ambulance_id: ambulanceId })
export const resetSignal = (signalId, ambulanceId) =>
  api.post(`/signals/${signalId}/reset/`, { ambulance_id: ambulanceId })

// Police
export const listPoliceLocations = () => api.get('/police/locations/')
export const reportAccident = (data) => api.post('/police/accidents/', data)
export const listAccidents = () => api.get('/police/accidents/')

// Routes
export const getSampleRoute = () => api.get('/routes/sample/')
export const listRoutes = () => api.get('/routes/')

// Trips & Logs (Admin)
export const listTripLogs = () => api.get('/ambulances/trips/')
export const listSignalLogs = () => api.get('/signals/logs/')

export default api
