import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import MapComponent from '../components/MapComponent'
import { Button } from '../components/ui'

export default function NavigationPage() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const targetLat = parseFloat(searchParams.get('lat'))
    const targetLng = parseFloat(searchParams.get('lng'))
    const startLatParam = parseFloat(searchParams.get('slat'))
    const startLngParam = parseFloat(searchParams.get('slng'))
    const description = searchParams.get('desc') || 'Emergency Site'

    const [userLocation, setUserLocation] = useState(null)
    const [routePoints, setRoutePoints] = useState([])
    const [distance, setDistance] = useState(0)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // If start parameters are provided, use them as fixed starting point
        if (!isNaN(startLatParam) && !isNaN(startLngParam)) {
            const coords = { lat: startLatParam, lng: startLngParam }
            setUserLocation(coords)
            fetchRoute(coords.lat, coords.lng)
            setLoading(false)
            return
        }

        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser")
            setLoading(false)
            return
        }

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
                setUserLocation(coords)
                fetchRoute(coords.lat, coords.lng)
            },
            (err) => {
                console.error(err)
                setLoading(false)
            },
            { enableHighAccuracy: true }
        )

        return () => navigator.geolocation.clearWatch(watchId)
    }, [])

    const fetchRoute = async (startLat, startLng) => {
        try {
            const url = `http://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${targetLng},${targetLat}?overview=full&geometries=geojson`
            const response = await fetch(url)
            const data = await response.json()
            if (data.code === 'Ok' && data.routes.length > 0) {
                const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]])
                setRoutePoints(coords)
                setDistance(data.routes[0].distance / 1000)
            }
        } catch (e) {
            console.error("OSRM Routing failed", e)
        } finally {
            setLoading(false)
        }
    }

    const center = userLocation ? [userLocation.lat, userLocation.lng] : [targetLat, targetLng]

    return (
        <div className="h-screen w-screen flex flex-col bg-slate-900 overflow-hidden font-sans">
            {/* Nav Header */}
            <div className="bg-slate-900/90 backdrop-blur-md text-white p-4 flex items-center justify-between border-b border-slate-800 z-50">
                <div className="flex items-center gap-4">
                    <Button
                        variant="secondary"
                        size="sm"
                        className="!bg-white/10 !text-white hover:!bg-white/20"
                        onClick={() => navigate(-1)}
                    >
                        ← Back
                    </Button>
                    <div>
                        <h2 className="font-bold text-lg leading-tight">
                            {(!isNaN(startLatParam) && !isNaN(startLngParam)) ? 'Dispatch: Station to Incident' : 'GPS: Current Position to Incident'}
                        </h2>
                        <p className="text-slate-400 text-xs truncate max-w-[200px]">{description}</p>
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Remaining</span>
                    <p className="text-2xl font-black text-blue-400 leading-none">{distance.toFixed(1)} <span className="text-sm">km</span></p>
                </div>
            </div>

            {/* Main Map Area */}
            <div className="flex-1 relative">
                {loading && (
                    <div className="absolute inset-0 z-[1001] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                            <p className="text-white font-bold animate-pulse">Calculating Route...</p>
                        </div>
                    </div>
                )}

                <MapComponent
                    center={center}
                    zoom={15}
                    routePoints={routePoints}
                    showRoute={true}
                    readOnly={true}
                    userLocation={userLocation ? [userLocation.lat, userLocation.lng] : null}
                    accidents={[{ id: 'target', lat: targetLat, lng: targetLng, description }]}
                />

                {/* Turn Instructions Overlay (Simulated/Simplified) */}
                <motion.div
                    initial={{ x: -300, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    className="absolute top-4 left-4 z-[1000] w-72"
                >
                    <div className="bg-white rounded-2xl shadow-2xl p-4 border-l-8 border-blue-600">
                        <div className="flex gap-4 items-center">
                            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 text-2xl font-bold">
                                ⬆️
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Next Step</p>
                                <p className="font-bold text-slate-800">Continue Straight</p>
                                <p className="text-xs text-slate-500">2.4 km until destination</p>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Arrived Notification */}
                {distance < 0.05 && distance > 0 && (
                    <div className="absolute inset-x-0 bottom-10 flex justify-center z-[2000] px-4">
                        <div className="bg-green-600 text-white px-8 py-4 rounded-full shadow-2xl font-bold text-lg animate-bounce flex items-center gap-2">
                            🏠 REACHED INCIDENT SITE
                        </div>
                    </div>
                )}
            </div>

            {/* Footer Control */}
            <div className="bg-slate-900 p-4 border-t border-slate-800 z-50">
                <Button
                    variant="danger"
                    className="w-full h-12 text-lg font-bold !bg-red-600 hover:!bg-red-700"
                    onClick={() => navigate(-1)}
                >
                    EXIT NAVIGATION
                </Button>
            </div>
        </div>
    )
}
