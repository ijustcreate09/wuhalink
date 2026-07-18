import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Icons
export const sourceIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export const destinationIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface MapDisplayProps {
  sourceCoords?: { lat: number; lng: number };
  destCoords: { lat: number; lng: number }[]; // Array for batched orders
  className?: string;
}

const MapDisplay: React.FC<MapDisplayProps> = ({ sourceCoords, destCoords, className = "h-48 w-full rounded-xl" }) => {
  if (!destCoords || destCoords.length === 0) return null;

  // Calculate center to show all markers
  let sumLat = 0;
  let sumLng = 0;
  let count = 0;
  
  if (sourceCoords) {
    sumLat += sourceCoords.lat;
    sumLng += sourceCoords.lng;
    count++;
  }
  
  destCoords.forEach(d => {
    sumLat += d.lat;
    sumLng += d.lng;
    count++;
  });
  
  const center: [number, number] = [sumLat / count, sumLng / count];

  // Routing lines
  const linePositions: [number, number][] = [];
  if (sourceCoords) {
    linePositions.push([sourceCoords.lat, sourceCoords.lng]);
    // Simplistic visual route: Source to dest1, dest1 to dest2, etc.
    destCoords.forEach(d => {
       linePositions.push([d.lat, d.lng]);
    });
  }

  return (
    <div className={`overflow-hidden relative z-0 border border-slate-700 ${className}`}>
      <MapContainer 
        center={center} 
        zoom={13} 
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {sourceCoords && (
          <Marker position={[sourceCoords.lat, sourceCoords.lng]} icon={sourceIcon}>
            <Popup>Water Source / Start</Popup>
          </Marker>
        )}
        
        {destCoords.map((dest, i) => (
          <Marker key={i} position={[dest.lat, dest.lng]} icon={destinationIcon}>
            <Popup>Delivery {i + 1}</Popup>
          </Marker>
        ))}

        {linePositions.length > 1 && (
          <Polyline positions={linePositions} color="#3b82f6" weight={3} opacity={0.6} dashArray="5, 10" />
        )}
      </MapContainer>
    </div>
  );
};

export default MapDisplay;
