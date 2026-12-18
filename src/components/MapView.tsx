import { useEffect } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  label: string;
  tone?: 'ocean' | 'sunset';
}

const colors = { ocean: '#0b7f8c', sunset: '#f97316' };

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  // Refit only when coordinates change, not on every render.
  const key = points.map((p) => `${p.lat},${p.lng}`).join('|');
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 9);
      return;
    }
    const bounds: LatLngBoundsExpression = points.map((p) => [p.lat, p.lng]);
    map.fitBounds(bounds, { padding: [32, 32], maxZoom: 10 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/**
 * Interactive map of points. Every map in the app is paired with a list view
 * of the same data, so the map itself is supplementary for screen readers.
 */
export function MapView({ points, className = 'h-80', label }: { points: MapPoint[]; className?: string; label: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl border border-line ${className}`} role="region" aria-label={label}>
      <MapContainer center={[20, 10]} zoom={2} scrollWheelZoom={false} className="size-full" worldCopyJump>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((p) => (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={8}
            pathOptions={{ color: '#fff', weight: 2, fillColor: colors[p.tone ?? 'ocean'], fillOpacity: 0.95 }}
          >
            <Tooltip>{p.label}</Tooltip>
          </CircleMarker>
        ))}
        <FitBounds points={points} />
      </MapContainer>
    </div>
  );
}
