import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import MapComponent from '../components/MapComponent'
import { getPublicMapData, reportAccident, listPoliceLocations, listAccidents } from '../services/api'
import { connectAmbulanceWebSocket } from '../services/websocket'
import { Button, Card, Input } from '../components/ui'

const haversineDistance = (coords1, coords2) => {
  const toRad = (x) => (x * Math.PI) / 180
  const R = 6371 // km
  const dLat = toRad(coords2[0] - coords1[0])
  const dLon = toRad(coords2[1] - coords1[1])
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(coords1[0])) *
    Math.cos(toRad(coords2[0])) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export default function PublicMapView() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('hospitals')
  const [proximityAlert, setProximityAlert] = useState(null)
  const [userLocation, setUserLocation] = useState(null)
  const [ambulances, setAmbulances] = useState([])
  const [policeUnits, setPoliceUnits] = useState([])
  const [accidents, setAccidents] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [loadingLocation, setLoadingLocation] = useState(true)
  const [signals, setSignals] = useState([]) // Kept from original, not explicitly removed

  // Auth Check
  useEffect(() => {
    const user = localStorage.getItem('public_user')
    if (!user) {
      navigate('/public-login')
    }
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('public_user')
    navigate('/public-login')
  }

  // Proximity Alert State (moved from original position to maintain order)
  // Global Persistent Alerts State
  const [smsAlerts, setSmsAlerts] = useState(() => {
    const saved = localStorage.getItem('global_public_reports')
    return saved ? JSON.parse(saved) : []
  })
  const [alertsEnabled, setAlertsEnabled] = useState(false)

  // Emergency Form State
  const [emergencyPhoto, setEmergencyPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const fileInputRef = useRef(null)

  // AI Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [aiAnalysis, setAiAnalysis] = useState(null)
  const [userDescription, setUserDescription] = useState('')


  // Listen for Cooperative Alerts from Ambulance Driver
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'public_alert_trigger' && e.newValue) {
        try {
          const alertData = JSON.parse(e.newValue)

          if (alertsEnabled) {
            // 1. Play Sound
            if ('speechSynthesis' in window) {
              const utterance = new SpeechSynthesisUtterance("Emergency Alert. Ambulance Approaching.");
              utterance.rate = 1.2;
              window.speechSynthesis.speak(utterance);
            }

            // 2. Vibrate
            if (navigator.vibrate) navigator.vibrate([1000, 500, 1000])

            // 3. Show Overlay
            setProximityAlert({ id: 'manual', distance: 'NEARBY' })
          }

          // 4. Log to History (Always log if received, or maybe only if enabled? User said "reported in public user in history")
          // We will log it regardless of "sound" setting so they see it.
          setSmsAlerts(prev => {
            const newAlerts = [{
              id: alertData.id,
              message: alertData.message,
              time: new Date(alertData.timestamp).toLocaleTimeString(),
              type: alertData.type
            }, ...prev]
            localStorage.setItem('global_public_reports', JSON.stringify(newAlerts))
            return newAlerts
          })

        } catch (err) {
          console.error(err)
        }
      }

      // Listen for Global Accident Reports from other Public Users
      if (e.key === 'global_public_reports') {
        if (e.newValue) {
          try {
            const reports = JSON.parse(e.newValue)
            setSmsAlerts(reports)

            // If the last report is new, maybe voice it
            if (reports.length > 0 && alertsEnabled) {
              const latest = reports[0]
              // Check if we already voiced this (optional, but good for UX)
              if ('speechSynthesis' in window) {
                const utterance = new SpeechSynthesisUtterance("New emergency report from a nearby user.");
                window.speechSynthesis.speak(utterance);
              }
            }
          } catch (err) {
            console.error(err)
          }
        } else {
          setSmsAlerts([])
        }
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [alertsEnabled])

  // 1. Get User Location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          setUserLocation([latitude, longitude])
          setLoadingLocation(false)
          fetchNearbyHospitals(latitude, longitude)
        },
        (error) => {
          console.error('Error getting location:', error)
          setLoadingLocation(false)
          // Fallback to Bangalore center if location denied
          fetchNearbyHospitals(12.9716, 77.5946)
        }
      )
    } else {
      setLoadingLocation(false)
      fetchNearbyHospitals(12.9716, 77.5946)
    }
  }, [])

  // 2. Fetch Real Hospitals from Overpass API
  const fetchNearbyHospitals = async (lat, lng) => {
    const radius = 5000 // 5km
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="hospital"](around:${radius},${lat},${lng});
        way["amenity"="hospital"](around:${radius},${lat},${lng});
        relation["amenity"="hospital"](around:${radius},${lat},${lng});
      );
      out center;
    `
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`

    try {
      const response = await fetch(url)
      const data = await response.json()
      const elements = data.elements.map((el) => {
        const hLat = el.lat || el.center.lat
        const hLng = el.lon || el.center.lon
        const dist = haversineDistance([lat, lng], [hLat, hLng]).toFixed(1)

        // Simulate real-time data not available in OSM
        const totalBeds = Math.floor(Math.random() * 50) + 10
        const occupied = Math.floor(Math.random() * totalBeds)
        const available = totalBeds - occupied

        return {
          id: el.id,
          name: el.tags.name || 'Unknown Hospital',
          type: el.tags.healthcare || el.tags.amenity || 'General',
          lat: hLat,
          lng: hLng,
          distance: `${dist} km`,
          distValue: parseFloat(dist),
          beds: available,
          contact: el.tags['contact:phone'] || el.tags.phone || '080-2222-3333'
        }
      })

      // Sort by distance
      const sorted = elements.filter(h => h.name !== 'Unknown Hospital').sort((a, b) => a.distValue - b.distValue).slice(0, 10)
      setHospitals(sorted)
    } catch (err) {
      console.error('Failed to fetch hospitals:', err)
    }
  }

  // Poll for ambulance/signal updates
  useEffect(() => {
    const load = async () => {
      try {
        const [pubRes, polRes, accRes] = await Promise.all([
          getPublicMapData(),
          listPoliceLocations(),
          listAccidents()
        ])
        setAmbulances(pubRes.data.ambulances || [])
        setSignals(pubRes.data.signals || [])
        setPoliceUnits(polRes.data || [])
        setAccidents(accRes.data || [])
      } catch (e) {
        console.error(e)
      }
    }
    load()

    const ws = connectAmbulanceWebSocket((msg) => {
      if (msg.type === 'ambulance_update' && msg.payload) {
        setAmbulances((prev) => {
          const list = prev.filter((a) => a.id !== msg.payload.id)
          return [msg.payload, ...list]
        })
      }
      if (msg.type === 'signal_update' && msg.payload) {
        setSignals((prev) =>
          prev.map((s) => (s.id === msg.payload.id ? msg.payload : s))
        )
      }
      if (msg.type === 'accident_alert') {
        const newAcc = msg.data
        setAccidents(prev => [newAcc, ...prev])
      }
    })
    return () => ws?.close()
  }, [])

  // Check for Ambulance Proximity
  useEffect(() => {
    if (!userLocation || ambulances.length === 0) return

    const nearbyAmb = ambulances.find(amb => {
      // Assuming userLocation is [lat, lng] and amb has lat, lng
      const dist = haversineDistance(userLocation, [amb.lat, amb.lng])
      return dist < 1.5 // 1.5 km threshold for alert
    })

    if (nearbyAmb) {
      const dist = haversineDistance(userLocation, [nearbyAmb.lat, nearbyAmb.lng]).toFixed(1)
      // Update logic to avoid constant re-renders if same ambulance
      setProximityAlert((prev) => {
        if (prev && prev.id === nearbyAmb.id && prev.distance === dist) return prev

        // Trigger vibration only when a new alert or significant change occurs
        if (navigator.vibrate && (!prev || prev.id !== nearbyAmb.id)) {
          if (alertsEnabled) {
            navigator.vibrate([500, 200, 500])
            // Add to SMS Log
            const newAlert = {
              id: Date.now(),
              message: `⚠️ EMERGENCY ALERT: Ambulance approaching (${dist}km). Please clear lane.`,
              time: new Date().toLocaleTimeString(),
              type: 'warning'
            }
            setSmsAlerts(prevSms => [newAlert, ...prevSms])
          }
        }
        return { id: nearbyAmb.id || nearbyAmb.ambulance_id, distance: dist }
      })
    } else {
      setProximityAlert(null)
    }
  }, [userLocation, ambulances, alertsEnabled])

  const handleDirection = (lat, lng) => {
    if (!userLocation) return
    const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation[0]},${userLocation[1]}&destination=${lat},${lng}&travelmode=driving`
    window.open(url, '_blank')
  }

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
        // No longer auto-triggering AI, wait for description or manual click
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAiAnalysis = async (fileInput = null) => {
    const file = fileInput || fileInputRef.current?.files[0]
    if (!file && !userDescription) {
      alert("Please provide a photo or a description for AI analysis.")
      return
    }
    setIsAnalyzing(true)
    setAiAnalysis(null)

    try {
      const formData = new FormData()
      if (file) formData.append('image', file)
      formData.append('description', userDescription)

      const response = await fetch('/api/users/analyze-accident/', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Backend AI Error Text:', errorText)
        throw new Error(`AI Analysis failed: ${response.status}`)
      }

      const data = await response.json()
      setAiAnalysis(data)
    } catch (err) {
      console.error('Frontend AI Analysis Error:', err)
      alert(`AI Error: ${err.message}. Please report manually if the problem persists.`)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const resetReportForm = () => {
    setEmergencyPhoto(null)
    setPhotoPreview(null)
    setAiAnalysis(null)
    setUserDescription('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDeleteAlert = (id) => {
    setSmsAlerts(prev => {
      const filtered = prev.filter(al => al.id !== id)
      localStorage.setItem('global_public_reports', JSON.stringify(filtered))
      return filtered
    })

    // Also remove from broadcast storage if it's the latest one (optional but cleaner)
    const stored = localStorage.getItem('accident_report_broadcast')
    if (stored) {
      const data = JSON.parse(stored)
      if (data.id === id) localStorage.removeItem('accident_report_broadcast')
    }
  }

  const handleEmergencySubmit = async () => {
    setIsSubmitting(true)
    try {
      // 1. Report to Backend
      const reportData = {
        lat: userLocation[0],
        lng: userLocation[1],
        description: userDescription || (aiAnalysis?.observation || "Emergency Alert"),
      }

      const res = await reportAccident(reportData)
      const accident = res.data

      // 2. Local State / History
      const newAlert = {
        id: accident.id,
        message: `📢 GLOBAL REPORT: Emergency services notified. ${aiAnalysis?.observation || ""}`,
        time: new Date().toLocaleTimeString(),
        type: 'warning',
        aiData: aiAnalysis
      }

      setSmsAlerts(prev => {
        const newList = [newAlert, ...prev]
        localStorage.setItem('global_public_reports', JSON.stringify(newList))
        return newList
      })

      // 3. Update local accidents list
      setAccidents(prev => [accident, ...prev])

      alert('Emergency Alert Sent! Police and Ambulances notified.')
      resetReportForm()
      setActiveTab('sms')
    } catch (err) {
      console.error('Failed to report accident', err)
      alert('Failed to send report. Please try again or call emergency services.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const center = userLocation || (
    ambulances.length > 0
      ? [ambulances[0].lat, ambulances[0].lng]
      : [12.9716, 77.5946]
  )

  return (
    <div className="h-screen flex flex-col bg-slate-50 relative overflow-hidden">
      {/* Proximity Alert Overlay */}
      <AnimatePresence>
        {proximityAlert && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="absolute top-0 left-0 right-0 z-[1000] bg-red-600 text-white p-4 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 border-b-4 border-red-800"
          >
            <div className="flex items-center gap-4 animate-pulse">
              <span className="text-4xl">⚠️</span>
              <div>
                <h2 className="font-bold text-xl uppercase tracking-wider">AMBULANCE APPROACHING</h2>
                <p className="font-medium text-red-50">
                  Emergency vehicle is <span className="font-bold underline">{proximityAlert.distance || 'NEARBY'}</span>.
                  <br />Please clear the lane immediately.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => setProximityAlert(null)}
              className="!text-red-600 !bg-white hover:!bg-red-50 font-bold whitespace-nowrap"
            >
              I Understand
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header with Navigation */}
      <header className="bg-slate-900 text-white px-4 py-3 flex flex-col md:flex-row items-center justify-between shadow-lg z-30 gap-4 shrink-0">
        <div className="flex items-center gap-4 w-full md:w-auto justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="text-white/80 hover:text-white text-sm font-medium px-3 py-1 bg-white/10 rounded-full transition-colors"
            >
              Logout
            </button>
            <button className="p-2 bg-white/20 rounded-full hover:bg-white/30 backdrop-blur transition-all">
              <div className="w-6 h-6 flex items-center justify-center text-white font-bold">U</div>
            </button>
            <Link to="/">
              <Button variant="ghost" className="text-slate-400 hover:text-white !p-2 h-auto">
                <span className="text-xl">←</span>
              </Button>
            </Link>
            <h1 className="font-bold text-xl tracking-tight hidden md:block">
              🚑 Ambulance<span className="text-red-500">Connect</span>
            </h1>
          </div>

          {/* Mobile Title */}
          <h1 className="font-bold text-lg md:hidden">Public Map</h1>
        </div>

        {/* Navigation Tabs in Header */}
        <div className="flex bg-slate-800 p-1 rounded-lg w-full md:w-auto overflow-x-auto">
          <button
            onClick={() => setActiveTab('hospitals')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'hospitals'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
          >
            🏥 Hospitals
          </button>
          <button
            onClick={() => setActiveTab('emergency')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'emergency'
              ? 'bg-red-600 text-white shadow-lg shadow-red-900/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
          >
            🚨 Report
          </button>
          <button
            onClick={() => setActiveTab('sms')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-md text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'sms'
              ? 'bg-amber-500 text-white shadow-lg shadow-amber-900/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
          >
            💬 Alerts {smsAlerts.length > 0 && <span className="ml-1 bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">{smsAlerts.length}</span>}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar */}
        <div className="w-full md:w-96 bg-white shadow-xl z-20 flex flex-col border-r border-slate-200 absolute md:relative h-full pointer-events-auto">
          <div className="flex-1 overflow-y-auto p-4 relative bg-slate-50/50">
            <AnimatePresence mode="wait">
              {activeTab === 'hospitals' ? (
                <motion.div
                  key="hospitals"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-sm">
                    <h2 className="font-bold text-slate-800 text-lg mb-1">Nearby Hospitals</h2>
                    <p className="text-xs text-slate-500">
                      {loadingLocation ? 'Detecting your location...' : `Showing hospitals near you.`}
                    </p>
                  </div>

                  {hospitals.length === 0 && !loadingLocation && (
                    <div className="text-center py-10 text-slate-400">
                      <div className="text-4xl mb-2">🏥</div>
                      <p>No hospitals found nearby.</p>
                    </div>
                  )}

                  {hospitals.map((hospital) => (
                    <Card key={hospital.id} className="!p-4 hover:shadow-md transition-shadow border border-slate-200 bg-white">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-bold text-slate-800 text-sm">{hospital.name}</h3>
                          <p className="text-xs text-slate-500">{hospital.type}</p>
                        </div>
                        <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded-full whitespace-nowrap h-fit">
                          {hospital.distance}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 my-3">
                        <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Availability</p>
                          <p className={`font-bold text-sm ${hospital.beds > 5 ? 'text-green-600' : hospital.beds > 0 ? 'text-orange-600' : 'text-red-600'}`}>
                            {hospital.beds > 0 ? `${hospital.beds} Beds` : 'Full'}
                          </p>
                        </div>
                        <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Emergency</p>
                          <p className="font-bold text-slate-700 text-xs truncate" title={hospital.contact}>{hospital.contact}</p>
                        </div>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <Button className="flex-1 text-xs py-2 bg-green-600 hover:bg-green-700 shadow-sm shadow-green-200">
                          📞 Call
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 text-xs py-2 border-slate-200 hover:bg-slate-50"
                          onClick={() => handleDirection(hospital.lat, hospital.lng)}
                        >
                          📍 Directions
                        </Button>
                      </div>
                    </Card>
                  ))}
                </motion.div>
              ) : activeTab === 'emergency' ? (
                <motion.div
                  key="emergency"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  <div className="bg-red-50 border border-red-100 p-6 rounded-2xl text-center relative overflow-hidden">
                    <div className="absolute top-2 right-2">
                      <button
                        onClick={resetReportForm}
                        className="p-2 bg-white/50 hover:bg-white rounded-full text-red-600 shadow-sm transition-all"
                        title="New Report"
                      >
                        <span className="text-xl">➕</span>
                      </button>
                    </div>
                    <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">
                      🚨
                    </div>
                    <h3 className="text-red-900 font-bold text-lg mb-1">Report Accident</h3>
                    <p className="text-red-700/80 text-sm">
                      Alert nearby ambulances & share live location immediately.
                    </p>
                  </div>

                  <div className="space-y-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        EVIDENCE PHOTO
                      </label>
                      <div
                        className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors group"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {photoPreview ? (
                          <div className="relative w-full">
                            <img src={photoPreview} alt="Preview" className="w-full h-48 rounded-lg object-cover shadow-md" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg text-white font-medium">Change Photo</div>
                          </div>
                        ) : (
                          <>
                            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-white group-hover:shadow-sm transition-all">
                              <span className="text-2xl">📸</span>
                            </div>
                            <span className="text-sm font-medium text-slate-600">Tap to upload photo</span>
                            <span className="text-xs text-slate-400 mt-1"> Helps us assess severity</span>
                          </>
                        )}
                        <input
                          type="file"
                          ref={fileInputRef}
                          className="hidden"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2 uppercase tracking-wide">
                        What happened?
                      </label>
                      <textarea
                        value={userDescription}
                        onChange={(e) => setUserDescription(e.target.value)}
                        placeholder="Describe the injury or accident (e.g. Fell from bike, bleeding on head...)"
                        className="w-full p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-red-500 focus:border-red-500 min-h-[100px] text-sm bg-slate-50 transition-all outline-none"
                      />
                    </div>

                    {photoPreview || userDescription ? (
                      <Button
                        onClick={() => handleAiAnalysis()}
                        disabled={isAnalyzing}
                        className="w-full bg-slate-900 hover:bg-black text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98]"
                      >
                        {isAnalyzing ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            AI Analyzing...
                          </>
                        ) : (
                          <>
                            ✨ Get AI First-Aid Advice
                          </>
                        )}
                      </Button>
                    ) : null}

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        LIVE LOCATION
                      </label>
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex items-center gap-4">
                        <div className="relative">
                          <div className="w-3 h-3 rounded-full bg-green-500 animate-ping absolute inset-0"></div>
                          <div className="w-3 h-3 rounded-full bg-green-500 relative"></div>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">GPS Active</p>
                          <p className="text-sm text-slate-500 font-mono mt-0.5">
                            {userLocation
                              ? `${userLocation[0].toFixed(6)}, ${userLocation[1].toFixed(6)}`
                              : 'Detecting...'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Button
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-red-500/30 text-base transition-transform active:scale-95"
                      onClick={handleEmergencySubmit}
                      disabled={isSubmitting || !userLocation || isAnalyzing}
                    >
                      {isSubmitting ? 'SENDING ALERT...' : '🚨 SEND EMERGENCY ALERT'}
                    </Button>

                    {/* AI Insights Section */}
                    <AnimatePresence>
                      {isAnalyzing && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="bg-blue-50 border border-blue-200 p-6 rounded-2xl flex flex-col items-center gap-3"
                        >
                          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-blue-700 font-bold text-sm tracking-wide">AI ANALYZING INJURY SEVERITY...</p>
                        </motion.div>
                      )}

                      {aiAnalysis && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="space-y-4"
                        >
                          <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl border border-slate-800">
                            <div className="flex items-center gap-2 mb-3">
                              <span className="text-xl">🤖</span>
                              <h4 className="font-bold text-sm uppercase tracking-widest text-blue-400">AI Medical Insight</h4>
                            </div>

                            <p className="text-sm font-medium text-slate-300 leading-relaxed mb-4 pb-4 border-b border-slate-800">
                              {aiAnalysis.observation}
                            </p>

                            <div className="space-y-4">
                              <div>
                                <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-2">Immediate First Aid</h5>
                                <ul className="space-y-2">
                                  {aiAnalysis.firstAid.map((step, idx) => (
                                    <li key={idx} className="text-xs flex gap-2 text-slate-300">
                                      <span className="text-blue-500 font-bold">•</span> {step}
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="bg-blue-900/30 p-3 rounded-lg border border-blue-800/50">
                                <h5 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">PRO-TIP</h5>
                                <p className="text-xs text-blue-100 leading-tight">{aiAnalysis.instructions}</p>
                              </div>

                              <div className="pt-2">
                                <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-2">Emergency Contacts</h5>
                                <div className="grid grid-cols-1 gap-2">
                                  {aiAnalysis.emergencyNumbers.map((entry, idx) => (
                                    <div key={idx} className="flex justify-between items-center bg-slate-800/50 p-2 rounded-lg border border-slate-700">
                                      <span className="text-xs text-slate-400">{entry.label}</span>
                                      <span className="text-sm font-mono font-bold text-blue-400">{entry.number}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <p className="mt-4 text-[10px] text-slate-500 italic text-center">
                              ⚠️ Disclaimer: AI advice is supplementary. Wait for medical professionals.
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="sms"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <h3 className="text-amber-800 font-bold">SMS Alert Settings</h3>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={alertsEnabled}
                          onChange={(e) => setAlertsEnabled(e.target.checked)}
                        />
                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none ring-0 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                      </label>
                    </div>
                    <p className="text-amber-700/80 text-xs">
                      {alertsEnabled
                        ? '✅ Alerts Enabled. Your phone will vibrate and sound when an ambulance triggers a warning.'
                        : '❌ Alerts Disabled. Toggle ON to receive real-time ambulance warnings.'}
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 p-4 rounded-xl">
                    <h3 className="text-slate-800 font-bold mb-1">Notification History</h3>
                    <p className="text-slate-500 text-xs mb-3">
                      History of emergency messages sent to your device.
                    </p>


                    {smsAlerts.length === 0 ? (
                      <div className="text-center py-10 text-slate-400">
                        <div className="text-4xl mb-2">📭</div>
                        <p>No messages received yet.</p>
                        <Button variant="ghost" className="mt-2 text-xs text-blue-500" onClick={() => {
                          // Mock notification for demo
                          setSmsAlerts(prev => [{
                            id: Date.now(),
                            message: 'This is a test notification from AmbulanceConnect.',
                            time: new Date().toLocaleTimeString(),
                            type: 'info'
                          }, ...prev])
                        }}>Send Test Notification</Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {smsAlerts.map(alert => (
                          <div key={alert.id} className={`p-4 rounded-lg border shadow-sm relative group ${alert.type === 'warning' ? 'bg-red-50 border-red-100' :
                            alert.type === 'success' ? 'bg-green-50 border-green-100' : 'bg-white border-slate-100'
                            }`}>
                            <button
                              onClick={() => handleDeleteAlert(alert.id)}
                              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-black/5 rounded-full text-slate-400 hover:text-red-500"
                              title="Delete Alert"
                            >
                              <span className="text-xs">🗑️</span>
                            </button>
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-bold text-slate-800 text-sm">AmbulanceConnect</span>
                              <span className="text-xs text-slate-400">{alert.time}</span>
                            </div>
                            <p className="text-sm text-slate-600">{alert.message}</p>

                            {alert.aiData && (
                              <div className="mt-3 pt-3 border-t border-slate-200/60 bg-white/30 p-2 rounded">
                                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                                  <span>🤖</span> AI Sourced First Aid
                                </p>
                                <ul className="text-[10px] text-slate-500 space-y-1">
                                  {alert.aiData.firstAid.slice(0, 2).map((s, idx) => (
                                    <li key={idx}>• {s}</li>
                                  ))}
                                  <li className="text-blue-500 font-medium cursor-pointer hover:underline pt-1">View full report →</li>
                                </ul>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative hidden md:block">
          <div className="absolute top-4 left-4 z-[999] bg-white/90 backdrop-blur px-4 py-2 rounded-lg shadow-md border border-white/50">
            <span className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              {userLocation ? 'Live Tracking Active' : 'Locating...'}
            </span>
          </div>
          <MapComponent
            ambulances={ambulances}
            policeUnits={policeUnits}
            accidents={accidents}
            signals={signals}
            readOnly={true}
            center={center}
            userLocation={userLocation}
          />
        </div>
      </div>
    </div>
  )
}
