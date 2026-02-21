import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, LayersControl } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const createAmbulanceIcon = (heading = 0) => {
  return L.divIcon({
    className: 'ambulance-marker',
    html: `
      <div style="
        width: 36px; height: 36px;
        background: #E53935;
        border: 3px solid white;
        border-radius: 50%;
        transform: rotate(${heading}deg);
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex; align-items: center; justify-content: center;
      ">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2L12 8M12 22L12 16M2 12L8 12M22 12L16 12M4.93 4.93L8.34 8.34M19.07 19.07L15.66 15.66M4.93 19.07L8.34 15.66M19.07 4.93L15.66 8.34"/>
        </svg>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  })
}

const createSignalIcon = (status) => {
  const colors = { red: '#F44336', yellow: '#FFC107', green: '#4CAF50', green_ambulance: '#00E676' }
  const c = colors[status] || '#F44336'
  return L.divIcon({
    className: 'signal-marker',
    html: `
      <div style="
        width: 28px; height: 28px;
        background: ${c};
        border: 2px solid white;
        border-radius: 4px;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        "></div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })
}

const createPoliceIcon = () => {
  return L.divIcon({
    className: 'police-marker',
    html: `
      <div style="
        width: 34px; height: 34px;
        background: #1976D2;
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4);
        display: flex; align-items: center; justify-content: center;
        font-size: 18px;
      ">
        👮
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  })
}

const createAccidentIcon = () => {
  return L.divIcon({
    className: 'accident-marker',
    html: `
      <div style="
        width: 32px; height: 32px;
        background: #FF5722;
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 0 10px #FF5722;
        display: flex; align-items: center; justify-content: center;
        font-size: 16px;
        animation: pulse-danger 1.5s infinite;
      ">
        ⚠️
      </div>
      <style>
        @keyframes pulse-danger {
          0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 87, 34, 0.7); }
          70% { transform: scale(1.1); box-shadow: 0 0 0 10px rgba(255, 87, 34, 0); }
          100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 87, 34, 0); }
        }
      </style>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })
}

function MapUpdater({ center }) {
  const map = useMap()
  const prevCenter = useRef(center)

  useEffect(() => {
    if (!center) return
    const [lat, lng] = center
    const [prevLat, prevLng] = prevCenter.current || [0, 0]

    // Only update if position has changed significantly to avoid jitter/shake
    if (Math.abs(lat - prevLat) > 0.000001 || Math.abs(lng - prevLng) > 0.000001) {
      map.panTo(center, { animate: true, duration: 0.5 })
      prevCenter.current = center
    }
  }, [center, map])
  return null
}

export default function MapComponent({
  ambulances = [],
  policeUnits = [],
  accidents = [],
  signals = [],
  routePoints = [],
  selectedAmbulance = null,
  showRoute = false,
  onSignalClick = () => { },
  readOnly = false,
  center = [12.9716, 77.5946],
  zoom = 13,
  userLocation = null,
}) {
  const routeLatLngs = routePoints.map(p => Array.isArray(p) ? [p[0], p[1]] : [p.lat, p.lng]).filter(Boolean)

  return (
    <div className="w-full h-full rounded-xl overflow-hidden shadow-xl">
      <MapContainer
        center={center}
        zoom={zoom}
        className="h-full w-full"
        scrollWheelZoom={true}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Street View">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </LayersControl.BaseLayer>

          <LayersControl.BaseLayer name="Satellite View">
            <TileLayer
              attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          </LayersControl.BaseLayer>
        </LayersControl>

        <MapUpdater center={center} zoom={zoom} />

        {routeLatLngs.length > 1 && showRoute && (
          <Polyline positions={routeLatLngs} color="#E53935" weight={4} opacity={0.8} dashArray="10, 10" />
        )}

        {/* User Location Marker */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={L.divIcon({
              className: 'user-marker',
              html: `<div style="width: 16px; height: 16px; background: #2196F3; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 0 4px rgba(33, 150, 243, 0.3);"></div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            })}
          >
            <Popup>You are here</Popup>
          </Marker>
        )}

        {ambulances.map((amb) => (
          <Marker
            key={amb.id || amb.ambulance_id}
            position={[amb.lat, amb.lng]}
            icon={createAmbulanceIcon(amb.heading || 0)}
            zIndexOffset={100}
          >
            <Popup>
              <strong>{amb.ambulance_id}</strong>
              {amb.is_emergency && <span className="text-ambulance-red ml-1">🚨 Emergency</span>}
            </Popup>
          </Marker>
        ))}

        {policeUnits.map((police) => (
          <Marker
            key={police.id || police.username}
            position={[police.lat, police.lng]}
            icon={createPoliceIcon()}
            zIndexOffset={90}
          >
            <Popup>
              <strong>Police Unit: {police.username}</strong>
              <p>Status: On Duty</p>
            </Popup>
          </Marker>
        ))}

        {accidents.map((acc) => (
          <Marker
            key={acc.id}
            position={[acc.lat, acc.lng]}
            icon={createAccidentIcon()}
            zIndexOffset={110}
          >
            <Popup>
              <div className="text-red-600 font-bold">🚨 ACCIDENT REPORTED</div>
              <div>{acc.description}</div>
              <div className="text-xs text-slate-500 mt-1">{new Date(acc.created_at).toLocaleString()}</div>
            </Popup>
          </Marker>
        ))}

        {signals.map((sig) => (
          <Marker
            key={sig.id}
            position={[sig.lat, sig.lng]}
            icon={createSignalIcon(sig.status)}
            eventHandlers={readOnly ? {} : { click: () => onSignalClick(sig) }}
          >
            <Popup>{sig.name} - {sig.status}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
