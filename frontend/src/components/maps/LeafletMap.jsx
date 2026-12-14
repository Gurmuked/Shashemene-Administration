import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '../ui';

const DEFAULT_CENTER = [7.2, 38.6]; // Shashemene viewport default

function canRenderLeafletMap(el) {
  return Boolean(el && typeof window !== 'undefined' && !navigator.userAgent?.includes('jsdom'));
}

export function LocationMapPicker({ latitude, longitude, onSelect, onClear }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const hasCoords =
    latitude !== '' &&
    longitude !== '' &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  useEffect(() => {
    const el = containerRef.current;
    if (!canRenderLeafletMap(el) || mapRef.current) return undefined;

    const initialCenter = hasCoords
      ? [Number(latitude), Number(longitude)]
      : DEFAULT_CENTER;

    const map = L.map(el, {
      center: initialCenter,
      zoom: hasCoords ? 15 : 13,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (e) => {
      const lat = e.latlng.lat.toFixed(6);
      const lng = e.latlng.lng.toFixed(6);
      onSelect(lat, lng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize map instance once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }

    if (hasCoords) {
      const lat = Number(latitude);
      const lng = Number(longitude);
      markerRef.current = L.circleMarker([lat, lng], {
        radius: 8,
        color: '#1d4ed8',
        fillColor: '#1d4ed8',
        fillOpacity: 0.85,
        weight: 2,
      })
        .bindPopup(`Selected location: ${lat.toFixed(5)}, ${lng.toFixed(5)}`)
        .addTo(map);
      map.setView([lat, lng], Math.max(map.getZoom(), 14));
    }
  }, [hasCoords, latitude, longitude]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>Click anywhere on the map to pin the problem location.</span>
        {hasCoords && onClear && (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            Clear Map Pin
          </Button>
        )}
      </div>
      <div
        ref={containerRef}
        className="h-56 w-full rounded-lg border border-slate-300 bg-slate-100"
        aria-label="Interactive OpenStreetMap location picker"
      />
    </div>
  );
}

export function LocationMapViewer({ coordinates, label = 'Reported location' }) {
  const containerRef = useRef(null);

  const valid =
    Array.isArray(coordinates) &&
    coordinates.length === 2 &&
    Number.isFinite(coordinates[0]) &&
    Number.isFinite(coordinates[1]);

  useEffect(() => {
    const el = containerRef.current;
    if (!valid || !canRenderLeafletMap(el)) return undefined;

    const [lng, lat] = coordinates;
    const map = L.map(el, {
      center: [lat, lng],
      zoom: 15,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.circleMarker([lat, lng], {
      radius: 8,
      color: '#1d4ed8',
      fillColor: '#1d4ed8',
      fillOpacity: 0.85,
      weight: 2,
    })
      .bindPopup(label)
      .addTo(map);

    return () => {
      map.remove();
    };
  }, [valid, coordinates, label]);

  if (!valid) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold uppercase text-slate-500">
        Map Pin Location
      </p>
      <div
        ref={containerRef}
        className="h-48 w-full rounded-lg border border-slate-200 bg-slate-100"
        aria-label="Reported location on OpenStreetMap"
      />
    </div>
  );
}
