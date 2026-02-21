import { motion } from 'framer-motion'
import { Button, Select } from './ui'

export default function AmbulancePanel({
  ambulances = [],
  selectedAmbulance,
  onSelectAmbulance,
  locations = [],
  selectedFrom,
  selectedTo,
  onSelectFrom,
  onSelectTo,
  onEmergency,
  onResetEmergency,
  isEmergency = false,
  distanceToDestination = 0,
  signalsOnRoute = 0,
  loading = false,
}) {
  return (
    <motion.div
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="bg-white rounded-xl shadow-lg p-4 md:p-6 space-y-4"
    >
      <h3 className="font-bold text-lg text-slate-800">Ambulance Control</h3>

      <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">Select Ambulance</label>
        <Select
          value={selectedAmbulance?.id || ''}
          onChange={(e) => {
            const id = e.target.value
            const amb = ambulances.find((a) => String(a.id) === id)
            onSelectAmbulance?.(amb)
          }}
        >
          <option value="">-- Select --</option>
          {ambulances.map((a) => (
            <option key={a.id} value={a.id}>{a.ambulance_id}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">From (Start)</label>
        <Select
          value={selectedFrom ? String(selectedFrom.id) : ''}
          onChange={(e) => {
            const id = e.target.value
            const loc = locations.find((d) => String(d.id) === id)
            onSelectFrom?.(loc)
          }}
        >
          <option value="">-- Select start --</option>
          {locations.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </Select>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">To (End)</label>
        <Select
          value={selectedTo ? String(selectedTo.id) : ''}
          onChange={(e) => {
            const id = e.target.value
            const loc = locations.find((d) => String(d.id) === id)
            onSelectTo?.(loc)
          }}
        >
          <option value="">-- Select end --</option>
          {locations.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </Select>

        {/* Hospital Intel Card */}
        {selectedTo && selectedTo.type === 'hospital' && (
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 animate-in fade-in slide-in-from-top-4 duration-500 mt-4">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-blue-800 text-sm">🏥 Hospital Live Status</h4>
              <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${selectedTo.erLoad === 'High' || selectedTo.erLoad === 'Critical' ? 'bg-red-100 text-red-600' :
                  selectedTo.erLoad === 'Medium' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                }`}>
                {selectedTo.erLoad} LOAD
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2 rounded shadow-sm">
                <span className="block text-slate-400 font-bold uppercase text-[9px]">Available Beds</span>
                <span className="block text-xl font-bold text-slate-700">{selectedTo.beds}</span>
              </div>
              <div className="bg-white p-2 rounded shadow-sm">
                <span className="block text-slate-400 font-bold uppercase text-[9px]">Contact</span>
                <span className="block text-sm font-bold text-slate-700 truncate">{selectedTo.contact}</span>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-blue-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              Live Data • Updated 1m ago
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="bg-slate-100 rounded-lg p-2">
          <span className="text-slate-500">Distance</span>
          <p className="font-semibold">{distanceToDestination.toFixed(2)} km</p>
        </div>
        <div className="bg-slate-100 rounded-lg p-2">
          <span className="text-slate-500">Signals</span>
          <p className="font-semibold">{signalsOnRoute}</p>
        </div>
      </div>

      {isEmergency ? (
        <Button variant="danger" onClick={onResetEmergency} className="w-full">
          Reset Emergency
        </Button>
      ) : (
        <Button
          variant="primary"
          onClick={onEmergency}
          disabled={!selectedAmbulance || !selectedFrom || !selectedTo || loading}
          className="w-full"
        >
          🚨 Emergency
        </Button>
      )}
    </motion.div>
  )
}
