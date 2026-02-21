import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import MapComponent from '../components/MapComponent'
import { Button, Card } from '../components/ui'
import api, { listAccidents, listPoliceLocations, setAuthToken } from '../services/api'
import { connectPoliceWebSocket } from '../services/websocket'

export default function PoliceDashboard() {
    const navigate = useNavigate()
    const [accidents, setAccidents] = useState([])
    const [policeUnits, setPoliceUnits] = useState([])
    const [alerts, setAlerts] = useState([])
    const [loading, setLoading] = useState(true)
    const [userLocation, setUserLocation] = useState(null)
    const [ws, setWs] = useState(null)
    const [routePoints, setRoutePoints] = useState([])
    const [showRoute, setShowRoute] = useState(false)

    const fetchInitialData = useCallback(async () => {
        try {
            const token = localStorage.getItem('token')
            if (!token) {
                navigate('/police-login')
                return
            }
            setAuthToken(token)

            const [accRes, polRes] = await Promise.all([
                listAccidents(),
                listPoliceLocations()
            ])

            setAccidents(accRes.data)
            setPoliceUnits(polRes.data)
            setLoading(false)
        } catch (err) {
            console.error('Error fetching police data', err)
            if (err.response?.status === 401) navigate('/police-login')
        }
    }, [navigate])

    useEffect(() => {
        fetchInitialData()

        const socket = connectPoliceWebSocket((msg) => {
            if (msg.type === 'accident_alert') {
                const newAccident = msg.data
                setAccidents(prev => [newAccident, ...prev])
                setAlerts(prev => [
                    { id: Date.now(), ...newAccident, type: 'emergency' },
                    ...prev
                ])

                // Audio alert
                if ('speechSynthesis' in window) {
                    const utterance = new SpeechSynthesisUtterance("New emergency report received.")
                    window.speechSynthesis.speak(utterance)
                }
            }
        })
        setWs(socket)

        // Get user (police) location
        if (navigator.geolocation) {
            const watchId = navigator.geolocation.watchPosition(
                (pos) => {
                    const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
                    setUserLocation(coords)
                    updatePoliceLocation(coords)
                },
                (err) => console.error(err),
                { enableHighAccuracy: true }
            )
            return () => {
                socket.close()
                navigator.geolocation.clearWatch(watchId)
            }
        }

        return () => socket.close()
    }, [fetchInitialData])

    const updatePoliceLocation = async (coords) => {
        try {
            await api.post('/police/locations/update_location/', coords)
        } catch (err) {
            console.error('Failed to update police location', err)
        }
    }

    const getDirectionsToAccident = (accident) => {
        if (!accident) return

        // Try to get station location from storage
        const stationLoc = JSON.parse(localStorage.getItem('police_station_location') || 'null')
        let url = `/navigation?lat=${accident.lat}&lng=${accident.lng}&desc=${encodeURIComponent(accident.description || 'Emergency Alert')}`

        if (stationLoc) {
            url += `&slat=${stationLoc.lat}&slng=${stationLoc.lng}`
        }

        navigate(url)
    }

    const removeAlert = (id) => {
        setAlerts(prev => prev.filter(a => a.id !== id))
    }

    const mapCenter = userLocation ? [userLocation.lat, userLocation.lng] : [12.9716, 77.5946]

    return (
        <div className="h-screen flex flex-col bg-slate-900 border-t-4 border-blue-600">
            <header className="bg-slate-800 text-white px-6 py-4 flex items-center justify-between shadow-xl">
                <div className="flex items-center gap-3">
                    <span className="text-2xl">👮</span>
                    <div>
                        <h1 className="font-bold text-xl tracking-tight">Police Dashboard</h1>
                        <p className="text-xs text-blue-400 font-medium uppercase tracking-widest">Emergency Response Matrix</p>
                    </div>
                </div>
                <div className="flex gap-4 items-center">
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-xs font-bold text-green-500">SYSTEM ONLINE</span>
                    </div>
                    <Button
                        variant="secondary"
                        className="!bg-slate-700 !text-white hover:!bg-slate-600 text-sm py-1"
                        onClick={() => {
                            localStorage.removeItem('token')
                            localStorage.removeItem('user')
                            navigate('/')
                        }}
                    >
                        Sign Out
                    </Button>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden">
                {/* Sidebar Alerts */}
                <div className="w-80 bg-slate-800 border-r border-slate-700 flex flex-col p-4 overflow-hidden">
                    <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Active Alerts</h2>
                    <div className="flex-1 overflow-y-auto space-y-3">
                        <AnimatePresence>
                            {alerts.length === 0 && (
                                <motion.p
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="text-slate-500 text-sm italic text-center mt-10"
                                >
                                    No active emergencies.
                                </motion.p>
                            )}
                            {alerts.map((alert) => (
                                <motion.div
                                    key={alert.id}
                                    initial={{ x: -20, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    exit={{ x: 20, opacity: 0 }}
                                >
                                    <Card className="bg-red-500/10 border-red-500/30 p-3 space-y-2">
                                        <div className="flex justify-between items-start">
                                            <span className="text-xs font-bold text-red-400 uppercase">Emergency</span>
                                            <button onClick={() => removeAlert(alert.id)} className="text-slate-500 hover:text-white">✕</button>
                                        </div>
                                        <p className="text-white text-sm font-medium">{alert.description || 'Emergency Dispatch'}</p>
                                        <div className="text-[10px] text-slate-400">
                                            Loc: {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                className="flex-1 h-8 text-xs !bg-blue-600 hover:!bg-blue-700"
                                                onClick={() => getDirectionsToAccident(alert)}
                                            >
                                                Get Direction
                                            </Button>
                                            <Button className="flex-1 h-8 text-xs !bg-red-600 hover:!bg-red-700">Dispatch</Button>
                                        </div>
                                    </Card>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Map Area */}
                <div className="flex-1 relative">
                    <MapComponent
                        accidents={accidents}
                        policeUnits={policeUnits}
                        center={mapCenter}
                        zoom={14}
                        readOnly={true}
                        routePoints={routePoints}
                        showRoute={showRoute}
                    />

                    {/* Floating Stats */}
                    <div className="absolute top-4 right-4 z-[1000] space-y-2">
                        <div className="bg-slate-800/90 backdrop-blur-md p-3 rounded-xl border border-slate-700 shadow-2xl min-w-[150px]">
                            <span className="text-slate-400 text-[10px] font-bold uppercase">Reported Accidents</span>
                            <p className="text-2xl font-bold text-red-500">{accidents.length}</p>
                        </div>
                        <div className="bg-slate-800/90 backdrop-blur-md p-3 rounded-xl border border-slate-700 shadow-2xl min-w-[150px]">
                            <span className="text-slate-400 text-[10px] font-bold uppercase">Nearby Units</span>
                            <p className="text-2xl font-bold text-blue-500">{policeUnits.length}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
