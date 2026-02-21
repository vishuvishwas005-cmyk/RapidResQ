import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import MapComponent from '../components/MapComponent'
import { getPublicMapData, listTripLogs, listSignalLogs, listPoliceLocations, listAccidents } from '../services/api'
import { connectAmbulanceWebSocket } from '../services/websocket'
import { Button, Card } from '../components/ui'

export default function AdminDashboard() {
  const [ambulances, setAmbulances] = useState([])
  const [signals, setSignals] = useState([])
  const [policeUnits, setPoliceUnits] = useState([])
  const [accidents, setAccidents] = useState([])
  const [trips, setTrips] = useState([])
  const [signalLogs, setSignalLogs] = useState([])

  useEffect(() => {
    const load = async () => {
      try {
        const [mapRes, tripsRes, logsRes, polRes, accRes] = await Promise.all([
          getPublicMapData(),
          listTripLogs(),
          listSignalLogs(),
          listPoliceLocations(),
          listAccidents()
        ])
        setAmbulances(mapRes.data.ambulances || [])
        setSignals(mapRes.data.signals || [])
        setTrips(tripsRes.data || [])
        setSignalLogs(logsRes.data || [])
        setPoliceUnits(polRes.data || [])
        setAccidents(accRes.data || [])
      } catch (e) {
        console.error(e)
      }
    }
    load()

    const ws = connectAmbulanceWebSocket((msg) => {
      if (msg.type === 'ambulance_update') {
        setAmbulances((prev) => {
          const list = prev.filter((a) => a.id !== msg.payload?.id)
          return msg.payload ? [msg.payload, ...list] : prev
        })
      }
      if (msg.type === 'signal_update') {
        setSignals((prev) =>
          prev.map((s) => (s.id === msg.payload?.id ? msg.payload : s))
        )
      }
      if (msg.type === 'accident_alert') {
        const newAcc = msg.data
        setAccidents(prev => [newAcc, ...prev])
      }
    })
    return () => ws?.close()
  }, [])

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-slate-800 text-white px-4 py-3 flex items-center justify-between shadow-lg">
        <h1 className="font-bold text-lg">Admin Dashboard</h1>
        <Link to="/">
          <Button variant="secondary" className="!bg-white/10 !text-white hover:!bg-white/20 text-sm">
            ← Home
          </Button>
        </Link>
      </header>

      <div className="p-4 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card>
            <h3 className="font-bold text-slate-800">Ambulances</h3>
            <p className="text-2xl font-bold text-ambulance-red">{ambulances.length}</p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-800">Traffic Signals</h3>
            <p className="text-2xl font-bold text-signal-green">{signals.length}</p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-800">Trip Logs</h3>
            <p className="text-2xl font-bold text-slate-600">{trips.length}</p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-800">Police Units</h3>
            <p className="text-2xl font-bold text-blue-600">{policeUnits.length}</p>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-800">Active Accidents</h3>
            <p className="text-2xl font-bold text-red-600">{accidents.length}</p>
          </Card>
        </div>

        <Card>
          <h3 className="font-bold text-slate-800 mb-2">Live Map</h3>
          <div className="h-80 rounded-lg overflow-hidden">
            <MapComponent
              ambulances={ambulances}
              policeUnits={policeUnits}
              accidents={accidents}
              signals={signals}
              readOnly={true}
              center={[12.9716, 77.5946]}
            />
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <h3 className="font-bold text-slate-800 mb-2">Recent Trip Logs</h3>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {trips.slice(0, 10).map((t) => (
                <div key={t.id} className="text-sm p-2 bg-slate-50 rounded">
                  <strong>{t.ambulance_id || t.ambulance}</strong> • {t.distance_km?.toFixed(2)} km • {new Date(t.started_at).toLocaleString()}
                </div>
              ))}
              {trips.length === 0 && <p className="text-slate-500 text-sm">No trips yet</p>}
            </div>
          </Card>
          <Card>
            <h3 className="font-bold text-slate-800 mb-2">Signal Change Logs</h3>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {signalLogs.slice(0, 10).map((l) => (
                <div key={l.id} className="text-sm p-2 bg-slate-50 rounded">
                  <strong>{l.signal_name || l.signal}</strong> {l.old_status} → {l.new_status} • {new Date(l.changed_at).toLocaleString()}
                </div>
              ))}
              {signalLogs.length === 0 && <p className="text-slate-500 text-sm">No signal logs yet</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
