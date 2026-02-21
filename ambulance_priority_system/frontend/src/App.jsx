import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import AmbulanceLogin from './pages/AmbulanceLogin'
import PublicLogin from './pages/PublicLogin'
import PublicMapView from './pages/PublicMapView'
import AdminDashboard from './pages/AdminDashboard'
import AmbulanceMapView from './pages/AmbulanceMapView'
import HomePage from './pages/HomePage'
import HospitalDashboard from './pages/HospitalDashboard'
import PoliceLogin from './pages/PoliceLogin'
import PoliceDashboard from './pages/PoliceDashboard'
import NavigationPage from './pages/NavigationPage'

export default function App() {
  return (
    <BrowserRouter>
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ambulance-login" element={<AmbulanceLogin />} />
          <Route path="/ambulance-map" element={<AmbulanceMapView />} />
          <Route path="/public-login" element={<PublicLogin />} />
          <Route path="/public-map" element={<PublicMapView />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/hospital-dashboard" element={<HospitalDashboard />} />
          <Route path="/police-login" element={<PoliceLogin />} />
          <Route path="/police-dashboard" element={<PoliceDashboard />} />
          <Route path="/navigation" element={<NavigationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  )
}
