import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import MapComponent from '../components/MapComponent'
import AmbulancePanel from '../components/AmbulancePanel'
import SignalButton from '../components/SignalButton'
import { Button } from '../components/ui'
import {
  listAmbulances,
  selectAmbulance,
  setEmergency,
  resetEmergency,
  updatePosition,
  listSignals,
  setAuthToken,
  listPoliceLocations,
  listAccidents
} from '../services/api'
import { connectAmbulanceWebSocket } from '../services/websocket'

// Real Bangalore Hospitals
const LOCATIONS = [
  { id: '1', name: 'Ambulance Base (MG Road)', lat: 12.9716, lng: 77.5946, type: 'base' },
  { id: '2', name: 'Victoria Hospital', lat: 12.9636, lng: 77.5749, beds: 12, erLoad: 'High', contact: '080-26701150', type: 'hospital' },
  { id: '3', name: 'Manipal Hospital (Old Airport Rd)', lat: 12.9592, lng: 77.6477, beds: 5, erLoad: 'Medium', contact: '080-25024444', type: 'hospital' },
  { id: '4', name: 'NIMHANS', lat: 12.9403, lng: 77.5939, beds: 2, erLoad: 'Critical', contact: '080-26995000', type: 'hospital' },
  { id: '5', name: 'Apollo Hospital (Jayanagar)', lat: 12.9360, lng: 77.5976, beds: 8, erLoad: 'Low', contact: '080-46688888', type: 'hospital' },
  { id: '6', name: 'St. John\'s Medical College', lat: 12.9304, lng: 77.6200, beds: 15, erLoad: 'Medium', contact: '080-22065000', type: 'hospital' },
  { id: '7', name: 'Fortis Hospital (Bannerghatta)', lat: 12.8931, lng: 77.5960, beds: 4, erLoad: 'High', contact: '080-66214444', type: 'hospital' },
]

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

// Check if a point is near a line segment (in meters)
function isPointNearLine(px, py, x1, y1, x2, y2, toleranceMeters = 30) {
  const A = px - x1
  const B = py - y1
  const C = x2 - x1
  const D = y2 - y1

  const dot = A * C + B * D
  const lenSq = C * C + D * D
  let param = -1
  if (lenSq !== 0) param = dot / lenSq

  let xx, yy

  if (param < 0) {
    xx = x1
    yy = y1
  } else if (param > 1) {
    xx = x2
    yy = y2
  } else {
    xx = x1 + param * C
    yy = y1 + param * D
  }

  const dx = px - xx
  const dy = py - yy
  const distKm = Math.sqrt(dx * dx + dy * dy) * 111.32 // Approx degrees to km
  return (distKm * 1000) < toleranceMeters
}

export default function AmbulanceMapView() {
  const navigate = useNavigate()
  const [ambulances, setAmbulances] = useState([])
  const [signals, setSignals] = useState([]) // Backend signals
  const [osmSignals, setOsmSignals] = useState([]) // Real OSM signals
  const [selectedAmbulance, setSelectedAmbulance] = useState(null)
  const [selectedFrom, setSelectedFrom] = useState(null)
  const [selectedTo, setSelectedTo] = useState(null)
  const [policeUnits, setPoliceUnits] = useState([])
  const [accidents, setAccidents] = useState([])
  const [routePoints, setRoutePoints] = useState([])
  const [routeSignalStatus, setRouteSignalStatus] = useState({})
  const [distanceToDest, setDistanceToDest] = useState(0)
  const [loading, setLoading] = useState(false)
  const [ws, setWs] = useState(null)
  const [detectedRouteSignals, setDetectedRouteSignals] = useState([])
  const [activeAccident, setActiveAccident] = useState(null)
  const [showAccidentAlert, setShowAccidentAlert] = useState(false)

  const selectedAmbRef = useRef(selectedAmbulance)
  const routeSignalStatusRef = useRef(routeSignalStatus)
  const detectedRouteSignalsRef = useRef(detectedRouteSignals)
  const ignoreStopsUntilIndexRef = useRef(0)

  selectedAmbRef.current = selectedAmbulance
  routeSignalStatusRef.current = routeSignalStatus
  detectedRouteSignalsRef.current = detectedRouteSignals

  const loadData = useCallback(async () => {
    try {
      const [ambRes, sigRes, polRes, accRes] = await Promise.all([
        listAmbulances(),
        listSignals(),
        listPoliceLocations(),
        listAccidents()
      ])
      setAmbulances(ambRes.data)
      setSignals(sigRes.data)
      setPoliceUnits(polRes.data || [])
      setAccidents(accRes.data || [])
    } catch (e) {
      console.error(e)
    }
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      navigate('/ambulance-login')
      return
    }
    setAuthToken(token)
    loadData()

    const socket = connectAmbulanceWebSocket((msg) => {
      if (msg.type === 'ambulance_update' && msg.payload) {
        setAmbulances((prev) => {
          const list = [...prev]
          const idx = list.findIndex((a) => a.id === msg.payload.id)
          if (idx >= 0) list[idx] = msg.payload
          else list.push(msg.payload)
          return list
        })
        if (selectedAmbulance?.id === msg.payload.id) {
          setSelectedAmbulance(msg.payload)
          // Update distance locally if needed, but easier to just use static route dist
        }
      }
      if (msg.type === 'signal_update' && msg.payload) {
        setSignals((prev) =>
          prev.map((s) => (s.id === msg.payload.id ? msg.payload : s))
        )
      }
      if (msg.type === 'accident_alert') {
        const newAcc = msg.data
        setAccidents(prev => [newAcc, ...prev])
        setActiveAccident(newAcc)
        setShowAccidentAlert(true)
        if ('speechSynthesis' in window) {
          window.speechSynthesis.speak(new SpeechSynthesisUtterance("New emergency report received."))
        }
      }
    })
    setWs(socket)
    return () => socket?.close()
  }, [navigate, loadData])

  // Listen for Accident Reports from Public Users
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'accident_report_broadcast' && e.newValue) {
        try {
          const reportData = JSON.parse(e.newValue)
          // Show browser alert and maybe update map
          alert(`📢 EMERGENCY REPORT: ${reportData.message}\n\nINJURY: ${reportData.aiInsight}\nLOCATION: ${reportData.lat}, ${reportData.lng}`)

          // Optionally: Add as a marker or something, but for now alert is enough as per user's vague request
          if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance("New accident reported near your location.");
            window.speechSynthesis.speak(utterance);
          }
        } catch (err) {
          console.error(err)
        }
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const handleSelectAmbulance = async (amb) => {
    if (!amb) return
    try {
      const res = await selectAmbulance(amb.ambulance_id)
      setSelectedAmbulance(res.data)
      setAmbulances((prev) => {
        const list = prev.filter((a) => a.id !== res.data.id)
        return [res.data, ...list]
      })
    } catch (e) {
      console.error(e)
    }
  }

  const fetchOSRMRoute = async (startLat, startLng, endLat, endLng) => {
    try {
      const url = `http://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`
      const response = await fetch(url)
      const data = await response.json()
      if (data.code === 'Ok' && data.routes.length > 0) {
        const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]) // Flip to [lat, lng]
        return {
          points: coords,
          distance: data.routes[0].distance / 1000 // meters to km
        }
      }
    } catch (e) {
      console.error("OSRM Routing failed", e)
    }
    return null
  }

  // Fetch real signals from Overpass API
  const fetchRealSignals = async (minLat, minLng, maxLat, maxLng) => {
    try {
      const query = `
        [out:json];
        (
          node["highway"="traffic_signals"](${minLat},${minLng},${maxLat},${maxLng});
          node["crossing"="traffic_signals"](${minLat},${minLng},${maxLat},${maxLng});
        );
        out;
      `
      const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`
      const response = await fetch(url)
      const data = await response.json()
      return data.elements.map(el => ({
        id: `osm-${el.id}`, // specific prefix to avoid collision
        name: `Signal (OSM ${el.id})`,
        lat: el.lat,
        lng: el.lon,
        status: 'red', // default for simulation
        is_osm: true
      }))
    } catch (e) {
      console.error("Overpass API failed", e)
      return []
    }
  }

  const handleEmergency = async () => {
    if (!selectedAmbulance || !selectedFrom || !selectedTo) return
    setLoading(true)
    try {
      const from = selectedFrom
      const to = selectedTo

      // Get real route from OSRM
      const routeData = await fetchOSRMRoute(from.lat, from.lng, to.lat, to.lng)

      let pts = []
      let dist = 0

      if (routeData) {
        pts = routeData.points
        dist = routeData.distance
      } else {
        // Fallback to straight line if OSRM fails
        pts = [[from.lat, from.lng], [to.lat, to.lng]]
        dist = haversine(from.lat, from.lng, to.lat, to.lng)
      }

      // Fetch Real Signals from OSM
      // 1. Calculate bounding box for Overpass
      const lats = pts.map(p => p[0])
      const lngs = pts.map(p => p[1])
      const minLat = Math.min(...lats) - 0.01
      const maxLat = Math.max(...lats) + 0.01
      const minLng = Math.min(...lngs) - 0.01
      const maxLng = Math.max(...lngs) + 0.01

      const realSignals = await fetchRealSignals(minLat, minLng, maxLat, maxLng)

      // 2. Filter using precise line check against route
      const onRouteSigs = []

      // Combine DB signals and OSM signals for checking (OSM takes priority for visuals if needed, but we show all unique)
      // Modified: IGNORE dummy backend signals for detection. Only use Real OSM signals.
      const allCandidateSignals = [...realSignals]

      // Determine unique signals (prefer DB signals if close to OSM ones to keep state?)
      // For now, simpler: just filter everything close to route.

      allCandidateSignals.forEach(sig => {
        for (let i = 0; i < pts.length - 1; i++) {
          if (isPointNearLine(sig.lat, sig.lng, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 60)) { // 60 meters tolerance
            onRouteSigs.push(sig)
            break
          }
        }
      })

      // Remove slight duplicates (OSM node vs DB node might be same location)
      // We'll trust the list as is for now, maybe simple distance dedup later.
      const uniqueSigs = []
      onRouteSigs.forEach(s => {
        if (!uniqueSigs.find(existing => haversine(s.lat, s.lng, existing.lat, existing.lng) < 0.02)) { // 20m dup check
          uniqueSigs.push(s)
        }
      })

      setDetectedRouteSignals(uniqueSigs)

      // Sort signals by order along the route
      // For each signal, find the index of the closest point in 'pts'
      uniqueSigs.forEach(sig => {
        let minD = Infinity
        let minIdx = -1
        // Check every 10th point to optmize 
        for (let i = 0; i < pts.length; i += 5) {
          const d = (sig.lat - pts[i][0]) ** 2 + (sig.lng - pts[i][1]) ** 2
          if (d < minD) {
            minD = d
            minIdx = i
          }
        }
        sig.routeIndex = minIdx

        // Calculate approach bearing
        if (minIdx >= 0 && minIdx < pts.length - 1) {
          const p1 = pts[minIdx]
          const p2 = pts[minIdx + 1]
          const y = Math.sin(p2[1] - p1[1]) * Math.cos(p2[0])
          const x = Math.cos(p1[0]) * Math.sin(p2[0]) -
            Math.sin(p1[0]) * Math.cos(p2[0]) * Math.cos(p2[1] - p1[1])
          const brng = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
          sig.approachHeading = brng
        }
      })
      uniqueSigs.sort((a, b) => a.routeIndex - b.routeIndex)
      // 3. Simple Display Logic (Visuals + Control):
      // Store ALL signals for display.
      // Logic in 'animate' will handle the "Junction" behavior by being permissive.
      setDetectedRouteSignals(uniqueSigs)

      // 4. Trigger Hospital Dashboard Alert
      // We use the selected 'to' location as the target hospital context.
      const requestData = {
        id: Date.now(),
        ambulanceId: selectedAmbulance.ambulance_id || 'AMB-UNKNOWN',
        hospitalName: to.name || 'City General Hospital', // Assuming 'to' object has name from LOCATIONS
        eta: `${Math.ceil(dist * 2)} mins`, // Rough estimate 30km/h
        condition: 'Critical - High Priority',
        timestamp: Date.now(),
        status: 'PENDING'
      }
      localStorage.setItem('hospital_request', JSON.stringify(requestData))
      // Clear quickly
      setTimeout(() => localStorage.removeItem('hospital_request'), 1000)

      const res = await setEmergency(selectedAmbulance.id, {
        destination_lat: to.lat,
        destination_lng: to.lng,
        route_points: pts,
      })
      setSelectedAmbulance(res.data)
      setRoutePoints(pts)
      setDistanceToDest(dist)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleGetDirectionToAccident = (accident) => {
    if (!accident) return
    let url = `/navigation?lat=${accident.lat}&lng=${accident.lng}&desc=${encodeURIComponent(accident.description || 'Emergency Location')}`

    // Pass ambulance current location as starting point 
    if (selectedAmbulance) {
      url += `&slat=${selectedAmbulance.lat}&slng=${selectedAmbulance.lng}`
    }

    navigate(url)
  }

  const handleResetEmergency = async () => {
    if (!selectedAmbulance) return
    try {
      const res = await resetEmergency(selectedAmbulance.id)
      setSelectedAmbulance(res.data)
      setRoutePoints([])
      setRouteSignalStatus({})
      setDetectedRouteSignals([])
      setDistanceToDest(0)
    } catch (e) {
      console.error(e)
    }
  }

  const handleSignalClick = (sig) => {
    if (!selectedAmbulance?.is_emergency) return
    // Allow clicking both detected signals and any signal on map
    // Just toggle the specific signal clicked
    setRouteSignalStatus((prev) => ({
      ...prev,
      [sig.id]: (routeSignalStatus[sig.id] || sig.status) === 'green_ambulance' ? 'red' : 'green_ambulance',
    }))
  }

  const handleSetNormal = (sig) => {
    if (!selectedAmbulance?.is_emergency) return
    setRouteSignalStatus((prev) => ({ ...prev, [sig.id]: 'red' }))
  }

  /* New state for status feedback */
  const [waitingForSignal, setWaitingForSignal] = useState(null) // null or signal object

  // Smooth ambulance movement animation along route
  const animRef = useRef(null)
  useEffect(() => {
    if (!selectedAmbulance?.is_emergency || !routePoints.length || routePoints.length < 2) return
    const pts = [...routePoints]
    let segIdx = 0
    let t = 0
    // Adjust speed based on route length to be reasonable demo speed
    // Total segments = pts.length. We want to traverse in say 30-60 secs.
    // OSRM returns many points, so we need to be faster per segment.
    const segmentDuration = 200 // Faster per segment for OSRM routes
    const interval = 50

    const animate = async () => {
      // Find where we are
      if (segIdx >= pts.length - 1) {
        setWaitingForSignal(null)
        return
      }

      const from = pts[segIdx]
      const to = pts[segIdx + 1]
      const lat = from[0] + (to[0] - from[0]) * t
      const lng = from[1] + (to[1] - from[1]) * t
      let angle = Math.atan2(to[1] - from[1], to[0] - from[0]) * (180 / Math.PI)

      // Signal check logic

      // Junction Clearance Check:
      // If we recently cleared a signal, we ignore subsequent signals for a short distance (e.g. 80m).
      // This prevents stopping again for the "Opposite" or "Exit" signals at the same junction.
      const shouldCheckSignals = !ignoreStopsUntilIndexRef.current || segIdx > ignoreStopsUntilIndexRef.current

      if (shouldCheckSignals) {
        // "Permissive Cluster" Mode:
        // Check closest signals.

        const signalsInRange = detectedRouteSignalsRef.current.filter(sig => {
          const d = haversine(lat, lng, sig.lat, sig.lng)
          return d < 0.04 // 40 meters
        })

        if (signalsInRange.length > 0) {
          // Check if ANY signal is Green
          const greenSignal = signalsInRange.find(sig => {
            const status = routeSignalStatusRef.current[sig.id] || sig.status
            return status === 'green_ambulance' || status === 'green'
          })

          if (greenSignal) {
            // WE HAVE A GREEN LIGHT!
            // Grant "Free Pass" for the rest of this junction (set buffer ~80m).
            // Assuming 5m per index approx? OSRM points vary. 
            // Let's use a safe buffer of 15 points.
            if (!ignoreStopsUntilIndexRef.current || ignoreStopsUntilIndexRef.current < segIdx) {
              ignoreStopsUntilIndexRef.current = segIdx + 15
            }
          } else {
            // All Red -> STOP
            const closest = signalsInRange.sort((a, b) =>
              haversine(lat, lng, a.lat, a.lng) - haversine(lat, lng, b.lat, b.lng)
            )[0]

            setWaitingForSignal(closest)
            animRef.current = setTimeout(animate, 500)
            return
          }
        }
      }

      setWaitingForSignal(null)

      // Auto-Reset Logic:
      // Check if we have passed any signals. If so, reset them to "Red" (Normal).
      // We use a buffer (e.g., 20 points ~ approx 100m depending on resolution) to ensure we are fully clear.

      detectedRouteSignalsRef.current.forEach(sig => {
        if (sig.routeIndex !== -1 && segIdx > sig.routeIndex + 20) {
          const currentStatus = routeSignalStatusRef.current[sig.id]
          if (currentStatus === 'green_ambulance') {
            // We passed it. Reset to normal.
            // We use the setter callback to avoid stale state, though we are in a closure.
            setRouteSignalStatus(prev => {
              // Only update if it's still green in the pending state
              if (prev[sig.id] === 'green_ambulance') {
                return { ...prev, [sig.id]: 'red' }
              }
              return prev
            })
          }
        }
      })

      // Move
      try {
        const amb = selectedAmbRef.current
        if (amb?.id) {
          // Fire and forget backend update to not block animation
          if (t === 0 || t >= 1) { // distinct points
            updatePosition(amb.id, { lat, lng, heading: angle }).catch(console.error)
          }
          // Local update for smoothness without waiting for server
          setAmbulances((prev) => prev.map((a) => (a.id === amb.id ? { ...a, lat, lng, heading: angle } : a)))
        }
      } catch (e) { }

      // Revert Speed to Original (Time-based):
      t += interval / segmentDuration

      if (t >= 1) {
        segIdx++
        t = 0
      }
      if (segIdx < pts.length - 1) {
        animRef.current = setTimeout(animate, interval)
      }
    }

    // Start animation loop
    animRef.current = setTimeout(animate, 1000)
    return () => clearTimeout(animRef.current)
  }, [selectedAmbulance?.is_emergency, routePoints.length]) // Restart if route changes

  const center =
    selectedAmbulance?.lat && selectedAmbulance?.lng
      ? [selectedAmbulance.lat, selectedAmbulance.lng]
      : [12.9716, 77.5946]

  // Combine signals for map view: backend signals + detected OSM signals (if emergency active)
  // And apply local overrides for status display
  const mapSignals = (selectedAmbulance?.is_emergency
    ? [...signals, ...detectedRouteSignals.filter(ds => ds.is_osm)]
    : signals
  ).map(s => ({
    ...s,
    status: routeSignalStatus[s.id] || s.status
  }))

  const otherSignals = signals.filter(s => !detectedRouteSignals.find(ds => ds.id === s.id))

  return (
    <div className="h-screen flex flex-col bg-slate-100">
      <header className="bg-ambulance-red text-white px-4 py-3 flex items-center justify-between shadow-lg">
        <h1 className="font-bold text-lg">Ambulance Priority System</h1>
        <div className="flex gap-2">
          <Button
            className="!bg-yellow-400 !text-black hover:!bg-yellow-500 font-bold text-sm py-1 animate-pulse"
            onClick={() => {
              // Trigger Public Alert via LocalStorage (Simulated Broadcast)
              const alertData = {
                id: Date.now(),
                message: '🚨 AMBULANCE ALERT: Emergency vehicle clearing traffic in your area. Please yield.',
                timestamp: Date.now(),
                type: 'warning'
              }
              localStorage.setItem('public_alert_trigger', JSON.stringify(alertData))
              // Clear it quickly so it can be re-triggered
              setTimeout(() => localStorage.removeItem('public_alert_trigger'), 1000)
              alert('Public Alert Broadcast Sent!')
            }}
          >
            📢 Alert Public
          </Button>
          <span className="text-sm opacity-90 flex items-center">
            {JSON.parse(localStorage.getItem('user') || '{}')?.ambulance_id || 'Ambulance'}
          </span>
          <Button
            variant="secondary"
            className="!bg-white/20 !text-white hover:!bg-white/30 text-sm py-1"
            onClick={() => {
              localStorage.removeItem('token')
              localStorage.removeItem('user')
              setAuthToken(null)
              navigate('/')
            }}
          >
            Logout
          </Button>
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-hidden">
        <div className="lg:col-span-3 flex flex-col gap-4">
          <AmbulancePanel
            ambulances={ambulances}
            selectedAmbulance={selectedAmbulance}
            onSelectAmbulance={handleSelectAmbulance}
            locations={LOCATIONS}
            selectedFrom={selectedFrom}
            selectedTo={selectedTo}
            onSelectFrom={setSelectedFrom}
            onSelectTo={setSelectedTo}
            onEmergency={handleEmergency}
            onResetEmergency={handleResetEmergency}
            isEmergency={selectedAmbulance?.is_emergency}
            distanceToDestination={distanceToDest}
            signalsOnRoute={detectedRouteSignals.length}
            loading={loading}
          />
          <div className="bg-white rounded-xl shadow-lg p-4 flex-1 overflow-hidden flex flex-col relative">
            {waitingForSignal && (
              <div className="absolute top-0 left-0 right-0 bg-red-500 text-white text-xs font-bold py-1 px-4 text-center z-10 animate-pulse">
                WAITING FOR SIGNAL: {waitingForSignal.name || 'Traffic Signal'}
              </div>
            )}
            <h4 className="font-bold text-slate-800 mb-2">Main Route Signals</h4>
            <div className="flex flex-col gap-2 overflow-y-auto max-h-[40vh] mb-4 pr-1">
              {detectedRouteSignals.length === 0 && (
                <p className="text-sm text-slate-500 italic">No signals detected on route.</p>
              )}
              {detectedRouteSignals.map((s) => (
                <SignalButton
                  key={s.id}
                  signal={{ ...s, status: routeSignalStatus[s.id] || s.status }}
                  onClick={handleSignalClick}
                  onSetNormal={handleSetNormal}
                  disabled={!selectedAmbulance?.is_emergency}
                  showDirection={true}
                />
              ))}
            </div>

            <h4 className="font-bold text-slate-800 mb-2 border-t pt-2">Other Signals</h4>
            <div className="flex flex-wrap gap-2 overflow-y-auto flex-1 content-start">
              {otherSignals.map((s) => (
                <SignalButton
                  key={s.id}
                  signal={{ ...s, status: routeSignalStatus[s.id] || s.status }}
                  onClick={handleSignalClick}
                  onSetNormal={handleSetNormal}
                  disabled={!selectedAmbulance?.is_emergency}
                  compact={true}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-9 flex flex-col gap-4 min-h-0 relative">
          <div className="absolute top-2 right-2 z-[1000] bg-white/95 backdrop-blur rounded-xl shadow-lg p-4 flex gap-6 items-center">
            <div>
              <span className="text-slate-500 text-sm">Distance to destination</span>
              <p className="font-bold text-ambulance-red text-lg">{distanceToDest.toFixed(2)} km</p>
            </div>
            <div>
              <span className="text-slate-500 text-sm">Signals on route</span>
              <p className="font-bold text-slate-800 text-lg">{detectedRouteSignals.length}</p>
            </div>
          </div>
          <div className="flex-1 min-h-0 rounded-xl overflow-hidden relative">
            {/* Accident Notification Banner */}
            <AnimatePresence>
              {showAccidentAlert && activeAccident && (
                <motion.div
                  initial={{ y: -100, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -100, opacity: 0 }}
                  className="absolute top-4 left-1/2 -translate-x-1/2 z-[2000] w-full max-w-lg px-4"
                >
                  <div className="bg-white/95 backdrop-blur-xl border-l-4 border-red-600 shadow-2xl rounded-2xl p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-2xl animate-pulse">
                        ⚠️
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">New Accident Reported</h4>
                        <p className="text-slate-600 text-xs line-clamp-1">{activeAccident.description || "Emergency assistance requested"}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        className="!bg-red-600 hover:!bg-red-700 text-xs py-1"
                        onClick={() => handleGetDirectionToAccident(activeAccident)}
                      >
                        Get Direction
                      </Button>
                      <button
                        onClick={() => setShowAccidentAlert(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <MapComponent
              ambulances={ambulances}
              policeUnits={policeUnits}
              accidents={accidents}
              signals={mapSignals} // Show ALL signals map
              routePoints={routePoints}
              selectedAmbulance={selectedAmbulance}
              showRoute={!!selectedAmbulance?.is_emergency}
              onSignalClick={handleSignalClick}
              readOnly={false}
              center={center}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
