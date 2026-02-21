import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Button, Card } from '../components/ui'

// Mock Data for Charts
const CONGESTION_DATA = [
    { zone: 'MG Road', value: 85, color: 'bg-red-500' },
    { zone: 'Silk Board', value: 92, color: 'bg-red-600' },
    { zone: 'Indiranagar', value: 64, color: 'bg-orange-500' },
    { zone: 'Koramangala', value: 45, color: 'bg-yellow-500' },
]

const PEAK_TIME_DATA = [
    { time: '08:00', value: 20 },
    { time: '10:00', value: 45 },
    { time: '12:00', value: 30 },
    { time: '14:00', value: 25 },
    { time: '16:00', value: 60 },
    { time: '18:00', value: 85 }, // Peak
    { time: '20:00', value: 50 },
    { time: '22:00', value: 30 },
]

// Mock Data for Charts
const HOSPITAL_CREDENTIALS = [
    { id: '2', username: 'victoria', name: 'Victoria Hospital', password: 'admin' },
    { id: '3', username: 'manipal', name: 'Manipal Hospital (Old Airport Rd)', password: 'admin' },
    { id: '4', username: 'nimhans', name: 'NIMHANS', password: 'admin' },
    { id: '5', username: 'apollo', name: 'Apollo Hospital (Jayanagar)', password: 'admin' },
    { id: '6', username: 'stjohns', name: 'St. John\'s Medical College', password: 'admin' },
    { id: '7', username: 'fortis', name: 'Fortis Hospital (Bannerghatta)', password: 'admin' },
]

export default function HospitalDashboard() {
    const [activeHospital, setActiveHospital] = useState(null)

    // Login State
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loginError, setLoginError] = useState('')

    const [bedsAvailable, setBedsAvailable] = useState(12)
    const [activeRequests, setActiveRequests] = useState([])
    const [erStatus, setErStatus] = useState('READY') // READY, PREPPING, BUSY
    const [stats, setStats] = useState({
        todayEmergencies: 42,
        avgResponse: '14m',
        criticalCases: 3
    })

    // Listen for Ambulance Requests
    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === 'hospital_request' && e.newValue && activeHospital) {
                try {
                    const req = JSON.parse(e.newValue)

                    // Filter by Hospital Name Logic
                    // We check if the request's hospitalName includes our current hospital name or vice versa
                    // Using strict equality or simpler includes for robustness
                    // 'req.hospitalName' comes from the AmbulanceMapView LOCATIONS name.
                    if (req.hospitalName === activeHospital.name) {
                        setActiveRequests(prev => [req, ...prev])
                        // Play notification sound
                        if ('speechSynthesis' in window) {
                            const utterance = new SpeechSynthesisUtterance("New Emergency Request Received.");
                            window.speechSynthesis.speak(utterance);
                        }
                    }
                } catch (err) {
                    console.error(err)
                }
            }
        }
        window.addEventListener('storage', handleStorage)
        return () => window.removeEventListener('storage', handleStorage)
    }, [activeHospital]) // Re-bind listener when logged in hospital changes

    const handleLogin = (e) => {
        e.preventDefault()
        const hospital = HOSPITAL_CREDENTIALS.find(h => h.username.toLowerCase() === username.toLowerCase())
        if (hospital && hospital.password === password) {
            setActiveHospital(hospital)
            setBedsAvailable(12) // Reset/Fetch beds for this hospital
            setLoginError('')
        } else {
            setLoginError('Invalid credentials')
        }
    }

    const handleAccept = (id) => {
        setActiveRequests(prev => prev.map(r =>
            r.id === id ? { ...r, status: 'ACCEPTED' } : r
        ))
        setErStatus('PREPPING')
        // Simulate flow
        setTimeout(() => {
            alert('Ambulance notified: Request Accepted. ER Team Mobilized.')
        }, 500)
    }

    const handleReject = (id) => {
        setActiveRequests(prev => prev.filter(r => r.id !== id))
    }

    if (!activeHospital) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
                <Card className="max-w-md w-full bg-white p-8">
                    <div className="text-center mb-6">
                        <div className="text-4xl mb-2">🏥</div>
                        <h2 className="text-2xl font-bold text-slate-800">Hospital Login</h2>
                        <p className="text-slate-500 text-sm">Authorized Medical Personnel Only</p>
                    </div>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Hospital ID</label>
                            <select
                                className="w-full border rounded-lg p-2 bg-slate-50"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            >
                                <option value="">-- Select Hospital --</option>
                                {HOSPITAL_CREDENTIALS.map(h => (
                                    <option key={h.id} value={h.username}>{h.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Password</label>
                            <input
                                type="password"
                                className="w-full border rounded-lg p-2 bg-slate-50"
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        {loginError && <p className="text-red-500 text-sm font-bold">{loginError}</p>}
                        <Button type="submit" variant="primary" className="w-full bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200">
                            Access Dashboard
                        </Button>
                    </form>
                    <div className="mt-6 text-center">
                        <Link to="/" className="text-sm text-slate-400 hover:text-slate-600">← Back to Home</Link>
                    </div>
                </Card>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" onClick={() => setActiveHospital(null)} className="text-slate-400 hover:text-slate-900 !p-2 h-auto text-sm">
                        Logout
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{activeHospital.name}</h1>
                        <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${erStatus === 'READY' ? 'bg-green-500' : erStatus === 'PREPPING' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`}></span>
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{erStatus}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-6">
                    <div className="text-right hidden md:block">
                        <p className="text-xs text-slate-400 uppercase">System Status</p>
                        <p className="text-sm font-bold text-green-600">ONLINE • V 2.4.0</p>
                    </div>
                    <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-mono font-bold border border-blue-100">
                        {new Date().toLocaleTimeString()}
                    </div>
                </div>
            </header>

            <div className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden">

                {/* Left Column: Operations (4 cols) */}
                <div className="lg:col-span-4 flex flex-col gap-6 h-full overflow-hidden">

                    {/* Bed Management */}
                    <Card className="bg-white border-slate-200 shadow-sm p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-slate-700">ER Bed Availability</h3>
                            <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-bold">ICU UNIT 1</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <Button
                                onClick={() => setBedsAvailable(Math.max(0, bedsAvailable - 1))}
                                className="w-12 h-12 rounded-full text-2xl font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                            >-</Button>
                            <div className="text-center">
                                <span className={`text-6xl font-bold block ${bedsAvailable < 5 ? 'text-red-600' : 'text-slate-800'}`}>
                                    {bedsAvailable}
                                </span>
                                <span className="text-xs text-slate-400 uppercase tracking-wider font-bold">Available</span>
                            </div>
                            <Button
                                onClick={() => setBedsAvailable(bedsAvailable + 1)}
                                className="w-12 h-12 rounded-full text-2xl font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200"
                            >+</Button>
                        </div>
                    </Card>

                    {/* Live Requests Feed */}
                    <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <div className="flex items-center gap-2">
                                <span className="animate-ping w-2 h-2 bg-red-500 rounded-full"></span>
                                <h3 className="font-bold text-slate-800">Incoming Requests</h3>
                            </div>
                            <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-bold">{activeRequests.length}</span>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                            <AnimatePresence>
                                {activeRequests.length === 0 && (
                                    <div className="text-center py-10 opacity-40">
                                        <div className="text-5xl mb-2">📟</div>
                                        <p className="font-bold text-slate-500">No Active Requests</p>
                                        <p className="text-xs text-slate-400">Waiting for ambulance transmission...</p>
                                        <Button className="mt-4 text-xs" variant="outline" onClick={() => {
                                            // Test Trigger
                                            const req = {
                                                id: Date.now(),
                                                ambulanceId: 'AMB-04',
                                                eta: '12 mins',
                                                condition: 'Critical - Cardiac Arrest',
                                                timestamp: Date.now(),
                                                status: 'PENDING'
                                            }
                                            setActiveRequests(prev => [req, ...prev])
                                        }}>Test Incoming Request</Button>
                                    </div>
                                )}
                                {activeRequests.map(req => (
                                    <motion.div
                                        key={req.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -100 }}
                                        className={`p-4 rounded-xl border-l-4 shadow-sm bg-white ${req.status === 'ACCEPTED' ? 'border-green-500' : 'border-red-500'
                                            }`}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-800">{req.ambulanceId}</span>
                                                    <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{new Date(req.timestamp).toLocaleTimeString()}</span>
                                                </div>
                                                <div className="mt-1 mb-1">
                                                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                                                        To: {req.hospitalName}
                                                    </span>
                                                </div>
                                                <p className="text-xs font-bold text-slate-500 mt-0.5">ETA: {req.eta}</p>
                                            </div>
                                            {req.status === 'ACCEPTED' && <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-1 rounded">ACCEPTED</span>}
                                        </div>
                                        <div className="bg-red-50 p-2 rounded mb-3">
                                            <p className="text-xs text-red-400 uppercase font-bold tracking-wider mb-0.5">Condition</p>
                                            <p className="font-bold text-red-800 text-sm">{req.condition}</p>
                                        </div>

                                        {req.status === 'PENDING' && (
                                            <div className="grid grid-cols-2 gap-2">
                                                <Button
                                                    onClick={() => handleReject(req.id)}
                                                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold py-2 text-xs"
                                                >Reject</Button>
                                                <Button
                                                    onClick={() => handleAccept(req.id)}
                                                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 text-xs shadow-green-200 shadow-md"
                                                >Accept & Prep ER</Button>
                                            </div>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>

                {/* Right Column: Analytics (8 cols) */}
                <div className="lg:col-span-8 flex flex-col gap-6 h-full">

                    {/* Top Stats Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="bg-white p-6 border-slate-200 shadow-sm relative overflow-hidden">
                            <div className="absolute right-0 top-0 opacity-5 text-9xl font-bold -mr-4 -mt-4 text-blue-900">42</div>
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Total Emergencies</p>
                            <p className="text-4xl font-bold text-slate-800">{stats.todayEmergencies}</p>
                            <p className="text-xs text-green-600 font-bold mt-2">↑ 12% vs Yesterday</p>
                        </Card>
                        <Card className="bg-white p-6 border-slate-200 shadow-sm">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Avg Response Time</p>
                            <div className="flex items-end gap-2">
                                <p className="text-4xl font-bold text-slate-800">{stats.avgResponse}</p>
                                <p className="text-sm font-bold text-slate-400 mb-1.5">min</p>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                                <div className="bg-blue-500 w-[60%] h-full rounded-full"></div>
                            </div>
                        </Card>
                        <Card className="bg-white p-6 border-slate-200 shadow-sm">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Critical Cases</p>
                            <p className="text-4xl font-bold text-red-600">{stats.criticalCases}</p>
                            <p className="text-xs text-slate-400 font-bold mt-2">Currently in OR</p>
                        </Card>
                    </div>

                    {/* Graphs Row */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 min-h-[300px]">
                        {/* Congestion Zones Chart */}
                        <Card className="bg-white p-6 border-slate-200 shadow-sm flex flex-col">
                            <div className="mb-6">
                                <h3 className="font-bold text-slate-800 text-lg">Congestion Zones</h3>
                                <p className="text-xs text-slate-400">Real-time traffic density affecting routes</p>
                            </div>
                            <div className="flex-1 flex flex-col justify-center gap-4">
                                {CONGESTION_DATA.map((item, i) => (
                                    <div key={item.zone} className="w-full">
                                        <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                                            <span>{item.zone}</span>
                                            <span>{item.value}%</span>
                                        </div>
                                        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${item.value}%` }}
                                                transition={{ duration: 1, delay: i * 0.1 }}
                                                className={`h-full rounded-full ${item.color}`}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Peak Times Chart */}
                        <Card className="bg-white p-6 border-slate-200 shadow-sm flex flex-col">
                            <div className="mb-6">
                                <h3 className="font-bold text-slate-800 text-lg">Peak Accident Times</h3>
                                <p className="text-xs text-slate-400">Historical data analysis (Last 24h)</p>
                            </div>
                            <div className="flex-1 flex items-end justify-between gap-2 px-2 pb-2 border-b border-l border-slate-100 relative">
                                {/* Bars */}
                                {PEAK_TIME_DATA.map((item, i) => (
                                    <div key={item.time} className="flex flex-col items-center gap-2 group flex-1">
                                        <motion.div
                                            initial={{ height: 0 }}
                                            animate={{ height: `${item.value}%` }}
                                            transition={{ type: 'spring', damping: 15, delay: i * 0.1 }}
                                            className="w-full bg-blue-100 group-hover:bg-blue-500 transition-colors rounded-t-sm relative min-h-[4px]"
                                        >
                                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                                {item.value} cases
                                            </div>
                                        </motion.div>
                                        <span className="text-[10px] font-bold text-slate-400 -rotate-45 origin-left translate-y-2">{item.time}</span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    )
}
