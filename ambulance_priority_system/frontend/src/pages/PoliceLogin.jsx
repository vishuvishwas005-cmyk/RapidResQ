import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button, Input, Card } from '../components/ui'
import { jwtLogin, setAuthToken, listPoliceLocations } from '../services/api'

export default function PoliceLogin() {
    const [units, setUnits] = useState([])
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [fetchingUnits, setFetchingUnits] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        const fetchUnits = async () => {
            try {
                const res = await listPoliceLocations()
                setUnits(res.data)
            } catch (err) {
                console.error("Failed to fetch police units", err)
            } finally {
                setFetchingUnits(false)
            }
        }
        fetchUnits()
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await jwtLogin(username, password)
            const { access, user } = response.data

            if (user.role !== 'police') {
                setError('Access denied. This dashboard is for police only.')
                setLoading(false)
                return
            }

            // Find selected unit to store location
            const selectedUnit = units.find(u => u.username === username)
            if (selectedUnit) {
                localStorage.setItem('police_station_location', JSON.stringify({
                    lat: selectedUnit.lat,
                    lng: selectedUnit.lng,
                    name: selectedUnit.username
                }))
            }

            localStorage.setItem('token', access)
            localStorage.setItem('user', JSON.stringify(user))
            setAuthToken(access)
            navigate('/police-dashboard')
        } catch (err) {
            setError(err.response?.data?.detail || 'Login failed. Please check your credentials.')
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 relative overflow-hidden">
            {/* Decorative Background */}
            <div className="absolute inset-0 z-0 text-white">
                <div className="absolute top-[-10%] right-[-5%] w-96 h-96 bg-blue-900 rounded-full blur-3xl opacity-30"></div>
                <div className="absolute bottom-[-10%] left-[-5%] w-96 h-96 bg-indigo-900 rounded-full blur-3xl opacity-30"></div>
            </div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md z-10"
            >
                <Card className="bg-slate-800/80 backdrop-blur-xl border border-slate-700 shadow-2xl text-white">
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
                            <span className="text-4xl">👮</span>
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-2">
                            Police Dashboard
                        </h2>
                        <p className="text-slate-400">
                            Secure login for law enforcement
                        </p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-300 mb-1">Police Unit / Station</label>
                            <select
                                className="w-full h-12 bg-slate-700 border border-slate-600 rounded-lg px-4 focus:border-blue-500 text-white outline-none transition-all appearance-none cursor-pointer"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            >
                                <option value="">-- Select Station --</option>
                                {fetchingUnits ? (
                                    <option disabled>Loading stations...</option>
                                ) : (
                                    units.map(unit => (
                                        <option key={unit.id} value={unit.username}>
                                            {unit.username.toUpperCase()} (Lat: {unit.lat.toFixed(2)}, Lng: {unit.lng.toFixed(2)})
                                        </option>
                                    ))
                                )}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-slate-300 mb-1">Passcode</label>
                            <Input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="bg-slate-700 border-slate-600 focus:border-blue-500 text-white"
                            />
                        </div>

                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full h-12 text-lg shadow-lg shadow-blue-500/20 bg-blue-600 hover:bg-blue-700"
                            disabled={loading || fetchingUnits}
                        >
                            {loading ? 'Verifying...' : 'Access Dashboard'}
                        </Button>
                    </form>

                    <div className="mt-8 text-center border-t border-slate-700/50 pt-6">
                        <Link to="/" className="text-sm text-slate-400 hover:text-white flex items-center justify-center gap-2">
                            <span>←</span> Back to Public Portal
                        </Link>
                    </div>
                </Card>
            </motion.div>
        </div>
    )
}
