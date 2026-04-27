import React from 'react';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const getPosition = (need) => {
  if (Array.isArray(need.location?.coordinates) && need.location.coordinates.length === 2) {
    return [need.location.coordinates[1], need.location.coordinates[0]];
  }

  if (typeof need.location?.lat === 'number' && typeof need.location?.lng === 'number') {
    return [need.location.lat, need.location.lng];
  }

  return null;
};

const CrisisMap = ({ needs }) => {
  const mappedNeeds = (needs || []).map((need) => ({ ...need, position: getPosition(need) })).filter((need) => need.position);
  const center = mappedNeeds[0]?.position || [12.9716, 77.5946];

  return (
    <div style={{ height: 420, width: '100%', borderRadius: 22, overflow: 'hidden' }}>
      <MapContainer center={center} zoom={11} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />

        {mappedNeeds.map((need) => {
          const urgent = need.urgency === 'critical' || need.urgency === 'high';
          return urgent ? (
            <CircleMarker
              key={need._id}
              center={need.position}
              pathOptions={{ color: urgent ? '#ef4444' : '#0f4dd8', fillColor: urgent ? '#ef4444' : '#38bdf8', fillOpacity: 0.42 }}
              radius={12}
            >
              <Popup>
                <strong>{need.title}</strong>
                <br />
                {need.location?.city || 'Unknown city'}
              </Popup>
            </CircleMarker>
          ) : (
            <Marker key={need._id} position={need.position}>
              <Popup>
                <strong>{need.title}</strong>
                <br />
                {need.location?.city || 'Unknown city'}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default CrisisMap;
