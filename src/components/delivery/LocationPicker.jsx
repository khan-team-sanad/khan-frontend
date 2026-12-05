import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, MapPin } from 'lucide-react';
import { env } from '@/config/env';
import { useGeolocation } from '@/hooks/ui/useGeolocation';
import { Button } from '@/components/ui/Button';

/** Brand pin drawn with CSS (no image assets, so no bundler icon issue). */
const PIN = L.divIcon({
  className: '',
  html: '<span class="khan-pin"><span></span></span>',
  iconSize: [36, 46],
  iconAnchor: [18, 44],
});

function ClickToMove({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function FollowCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], Math.max(map.getZoom(), 15), { animate: true });
  }, [map, center.lat, center.lng]);
  return null;
}

/**
 * Pick the delivery/collection point (C51): a draggable pin, tap to move it, and
 * «موقعي الحالي». Starts on the saved point, else on a neutral viewport (appConfig.map, OQ-54).
 * Coordinates are rounded for display only; the exact values are sent.
 *
 * @param {{ value: { lat: number, lng: number } | null, onChange: (p: { lat: number, lng: number }) => void, initialCenter: { lat: number, lng: number } }} props
 */
export default function LocationPicker({ value, onChange, initialCenter }) {
  const { locate, loading, error } = useGeolocation();
  const center = value ?? initialCenter;
  const handlers = useMemo(
    () => ({
      dragend: (e) => {
        const p = e.target.getLatLng();
        onChange({ lat: p.lat, lng: p.lng });
      },
    }),
    [onChange],
  );

  const useMine = async () => {
    const p = await locate();
    if (p) onChange(p);
  };

  return (
    <div className="space-y-3">
      <div className="relative isolate overflow-hidden rounded-card border border-stone-line shadow-soft">
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={value ? 16 : 13}
          scrollWheelZoom={false}
          className="h-72 w-full sm:h-80"
          attributionControl
        >
          <TileLayer url={env.mapTilesUrl} attribution="&copy; OpenStreetMap" />
          <ClickToMove onPick={onChange} />
          {value ? (
            <>
              <Marker
                position={[value.lat, value.lng]}
                icon={PIN}
                draggable
                eventHandlers={handlers}
              />
              <FollowCenter center={value} />
            </>
          ) : null}
        </MapContainer>
        {!value ? (
          // Clear of the zoom buttons on both sides, and wraps on a narrow map (phones).
          <div className="pointer-events-none absolute inset-x-12 top-3 z-[400] flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-ink/85 px-3 py-1.5 text-center text-caption text-white shadow-soft">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0" />
              انقر على الخريطة لتحديد موقعك
            </span>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="quiet"
          size="sm"
          onClick={useMine}
          loading={loading}
          loadingText="جارٍ تحديد موقعك…"
          startIcon={<Crosshair aria-hidden="true" className="h-4 w-4" />}
        >
          موقعي الحالي
        </Button>
        {value ? (
          <span className="ltr-nums text-caption font-normal text-ink-muted">
            {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-caption text-status-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
