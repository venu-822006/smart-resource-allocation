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

const getPosition = (item) => {
  // Handle different data formats
  if (Array.isArray(item.location?.coordinates) && item.location.coordinates.length === 2) {
    return [item.location.coordinates[1], item.location.coordinates[0]];
  }

  if (typeof item.location?.lat === 'number' && typeof item.location?.lng === 'number') {
    return [item.location.lat, item.location.lng];
  }

  if (typeof item.lat === 'number' && typeof item.lng === 'number') {
    return [item.lat, item.lng];
  }

  return null;
};

const CrisisMap = ({ needs, incidents }) => {
  const data = incidents || needs || [];
  const mappedItems = data.map((item) => ({ ...item, position: getPosition(item) })).filter((item) => item.position);
  const center = mappedItems[0]?.position || [40.0421, -75.3573]; // Default to Montgomery County, PA

  return (
    <div style={{ height: 420, width: '100%', borderRadius: 22, overflow: 'hidden' }}>
      <MapContainer center={center} zoom={10} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />

        {mappedItems.map((item, index) => {
          const urgent = item.urgency === 'critical' || item.urgency === 'high' || item.priority === 'high' || item.category === 'Fire';
          const isIncident = item.timestamp || item.twp; // Check if it's incident data

          return urgent ? (
            <CircleMarker
              key={item._id || item.id || index}
              center={item.position}
              pathOptions={{
                color: urgent ? '#ef4444' : '#0f4dd8',
                fillColor: urgent ? '#ef4444' : '#38bdf8',
                fillOpacity: 0.6
              }}
              radius={isIncident ? 8 : 12}
            >
              <Popup>
                <strong>{item.title || item.desc || 'Incident'}</strong>
                <br />
                {item.location?.city || item.twp || item.township || 'Unknown area'}
                {item.category && <br />}<small>{item.category}</small>
              </Popup>
            </CircleMarker>
          ) : (
            <CircleMarker
              key={item._id || item.id || index}
              center={item.position}
              pathOptions={{
                color: '#10b981',
                fillColor: '#10b981',
                fillOpacity: 0.4
              }}
              radius={6}
            >
              <Popup>
                <strong>{item.title || item.desc || 'Incident'}</strong>
                <br />
                {item.location?.city || item.twp || item.township || 'Unknown area'}
                {item.category && <br />}<small>{item.category}</small>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default CrisisMap;
