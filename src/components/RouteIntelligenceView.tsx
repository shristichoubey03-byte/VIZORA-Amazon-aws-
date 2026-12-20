import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Navigation, Route as RouteIcon, AlertCircle } from 'lucide-react';
import { fetchRoutes, searchCities, classifyAqi, classifyVisibility } from '../lib/api';
import type { EnvironmentData, RouteOption } from '../lib/types';
import { DataMeta } from './DataMeta';

export function RouteIntelligenceView({ env }: { env: EnvironmentData | null }) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [startQuery, setStartQuery] = useState(env?.location.label || 'New Delhi');
  const [endQuery, setEndQuery] = useState('Chandigarh');
  const [mode, setMode] = useState<'driving' | 'cycling' | 'walking'>('driving');
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pointsLabel, setPointsLabel] = useState<{ start: string; end: string } | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const centerLat = env?.location.latitude ?? 28.6139;
    const centerLon = env?.location.longitude ?? 77.209;
    const map = L.map(mapContainerRef.current, {
      center: [centerLat, centerLon],
      zoom: 10,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !layerGroupRef.current || routes.length === 0) return;
    const group = layerGroupRef.current;
    group.clearLayers();

    let bounds: L.LatLngBounds | null = null;
    routes.forEach((route) => {
      const isSelected = route.id === selectedRouteId;
      const line = L.polyline(route.coordinates, {
        color: isSelected ? '#5A4AE3' : '#7BA8DB',
        weight: isSelected ? 6 : 4,
        opacity: isSelected ? 0.95 : 0.6,
        dashArray: isSelected ? undefined : '6 6',
      }).addTo(group);
      line.on('click', () => setSelectedRouteId(route.id));
      const b = line.getBounds();
      bounds = bounds ? bounds.extend(b) : b;
    });

    const primary = routes.find((r) => r.id === selectedRouteId) || routes[0];
    if (primary.coordinates.length >= 2) {
      const startPt = primary.coordinates[0];
      const endPt = primary.coordinates[primary.coordinates.length - 1];

      const startIcon = L.divIcon({
        className: '',
        html: '<div class="vizora-map-pin" style="background:#9AEAD4;">A</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });
      const endIcon = L.divIcon({
        className: '',
        html: '<div class="vizora-map-pin" style="background:#CDC6FF;">B</div>',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      L.marker(startPt, { icon: startIcon })
        .bindPopup(`<strong>Start:</strong> ${pointsLabel?.start || startQuery}`)
        .addTo(group);
      L.marker(endPt, { icon: endIcon })
        .bindPopup(`<strong>Destination:</strong> ${pointsLabel?.end || endQuery}`)
        .addTo(group);
    }

    if (bounds) {
      mapRef.current.fitBounds(bounds, { padding: [48, 48] });
    }
  }, [routes, selectedRouteId, pointsLabel]);

  async function handleComputeRoute(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!startQuery.trim() || !endQuery.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const [sRes, eRes] = await Promise.all([
        searchCities(startQuery.trim()),
        searchCities(endQuery.trim()),
      ]);
      if (sRes.length === 0 || eRes.length === 0) {
        setError('Could not locate one or both addresses. Try a well-known city name.');
        setLoading(false);
        return;
      }
      const routeData = await fetchRoutes(
        sRes[0].latitude,
        sRes[0].longitude,
        eRes[0].latitude,
        eRes[0].longitude,
        mode
      );
      setRoutes(routeData.routes);
      setSelectedRouteId(routeData.routes[0]?.id || '');
      setPointsLabel({ start: sRes[0].name, end: eRes[0].name });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch routes right now.');
    } finally {
      setLoading(false);
    }
  }

  const aqiMeta = classifyAqi(env?.current.usAqi ?? null);
  const visMeta = classifyVisibility(env?.current.visibilityMeters ?? null);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#0B7A9E]">
            Route Intelligence · OpenStreetMap + OSRM
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0F1D36] mt-1 tracking-tight">
            Interactive Route Map
          </h1>
        </div>
        <DataMeta
          source="OSRM Routing + OpenStreetMap"
          status={routes.length > 0 ? 'live' : 'unavailable'}
        />
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Controls Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <form
            onSubmit={handleComputeRoute}
            className="sticker-card-soft rounded-3xl p-5 bg-white space-y-3.5"
          >
            <div>
              <label htmlFor="rm-start" className="block text-xs font-bold text-[#314466] mb-1">
                Start point
              </label>
              <input
                id="rm-start"
                type="text"
                value={startQuery}
                onChange={(e) => setStartQuery(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F3F8FF] border border-[#0F1D36]/20 focus:outline-none focus:border-[#5A4AE3]"
              />
            </div>

            <div>
              <label htmlFor="rm-end" className="block text-xs font-bold text-[#314466] mb-1">
                Destination
              </label>
              <input
                id="rm-end"
                type="text"
                value={endQuery}
                onChange={(e) => setEndQuery(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F3F8FF] border border-[#0F1D36]/20 focus:outline-none focus:border-[#5A4AE3]"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['driving', 'cycling', 'walking'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer border ${
                    mode === m
                      ? 'bg-[#0F1D36] text-white border-[#0F1D36]'
                      : 'bg-[#F3F8FF] text-[#314466] border-[#0F1D36]/15'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sticker-btn w-full bg-[#0B7A9E] text-white font-semibold text-sm py-2.5 rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Navigation className="w-4 h-4" />
              {loading ? 'Finding Routes…' : 'Find Routes'}
            </button>

            {error && (
              <p className="text-xs text-[#A61B38] bg-[#FFE6EC] p-3 rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                {error}
              </p>
            )}
          </form>

          {/* Route Options */}
          {routes.length > 0 && (
            <div className="sticker-card-soft rounded-3xl p-5 bg-white space-y-2.5">
              <h2 className="font-display text-lg font-bold text-[#0F1D36]">Available Routes</h2>
              {routes.map((r) => {
                const active = r.id === selectedRouteId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRouteId(r.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#EFEBFF] border-[#0F1D36] shadow-[2px_2px_0_#0F1D36]'
                        : 'bg-[#F8FBFF] border-[#0F1D36]/12 hover:border-[#0F1D36]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F1D36] inline-flex items-center gap-1.5">
                        <RouteIcon className="w-3.5 h-3.5 text-[#5A4AE3]" />
                        {r.label}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-bold text-[#5A4AE3]">
                        {Math.round(r.durationMin)} min
                      </span>
                    </div>
                    <p className="text-xs font-mono tabular-nums text-[#465A7D] mt-1">
                      Distance: {r.distanceKm.toFixed(1)} km
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* City-level Context Notice */}
          <div className="rounded-3xl p-5 bg-[#F2FCF9] border border-[#0F1D36]/12 text-xs text-[#314466] space-y-1.5">
            <p className="font-bold text-[#0F1D36]">
              Area Environmental Context ({env?.location.label || 'Selected City'})
            </p>
            <p className="font-mono tabular-nums">
              Visibility:{' '}
              {env?.current.visibilityMeters !== null && env?.current.visibilityMeters !== undefined
                ? `${(env.current.visibilityMeters / 1000).toFixed(1)} km (${visMeta.label})`
                : 'N/A'}
            </p>
            <p className="font-mono tabular-nums">
              Air Quality:{' '}
              {env?.current.usAqi !== null && env?.current.usAqi !== undefined
                ? `${Math.round(env.current.usAqi)} US AQI (${aqiMeta.label})`
                : 'N/A'}
            </p>
            <p className="text-[11px] text-[#465A7D] pt-1">
              Note: Road-level hyperlocal pollution/fog sensors are not synthesized. Only reliable
              station/area feeds are displayed.
            </p>
          </div>
        </div>

        {/* Interactive Leaflet Map */}
        <div className="lg:col-span-8 sticker-card rounded-[2rem] p-3 bg-white min-h-[460px] flex flex-col">
          <div ref={mapContainerRef} className="flex-1 w-full rounded-[1.4rem] min-h-[430px]" />
        </div>
      </div>
    </div>
  );
}
