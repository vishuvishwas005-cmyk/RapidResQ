import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button, Input, Card } from '../components/ui'
import { ambulanceLogin, setAuthToken } from '../services/api'

export default function AmbulanceLogin() {
  const [ambulanceId, setAmbulanceId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Mock Password Check
    if (password !== 'admin') {
      setError('Invalid password. (Hint: admin)')
      setLoading(false)
      return
    }

    try {
      const res = await ambulanceLogin(ambulanceId.trim().toUpperCase())
      const { access, user } = res.data
      setAuthToken(access)
      localStorage.setItem('token', access)
      localStorage.setItem('user', JSON.stringify(user))
      navigate('/ambulance-map')
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Try AMB001, AMB002, or AMB003.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-950 to-slate-900 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="bg-white/95 backdrop-blur">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Ambulance Login</h2>
          <p className="text-slate-600 mb-6">Enter your ambulance ID (e.g. AMB001)</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Ambulance ID</label>
              <Input
                placeholder="AMB001"
                value={ambulanceId}
                onChange={(e) => setAmbulanceId(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Password</label>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <Button type="submit" variant="primary" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
          <Link to="/" className="block mt-4 text-sm text-slate-500 hover:text-ambulance-red">
            ← Back to Home
          </Link>
        </Card>
      </motion.div>
    </div>
  )
}
