import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ArrowRight, Bus, MapPin, Navigation, Search, TrainFront } from 'lucide-react';

interface TransitFeature {
  type: 'Feature';
  geometry: {
    type: string;
    coordinates: any;
  };
  properties: {
    name?: string;
    from?: string;
    to?: string;
    network?: string;
    operator?: string;
    ref?: string;
    route?: string;
    [key: string]: any;
  };
}

interface ParsedRoute {
  index: number;
  name: string;
  from: string;
  to: string;
  mode: string;
  network: string;
  ref: string;
  distanceKm: number;
  bbox: [number, number, number, number];
  feature: TransitFeature;
}

const haversineKm = (a: [number, number], b: [number, number]): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

const computeGeometryMetrics = (
  geom: TransitFeature['geometry']
): { distanceKm: number; bbox: [number, number, number, number] } => {
  let distanceKm = 0;
  let minLng = 180;
  let minLat = 90;
  let maxLng = -180;
  let maxLat = -90;

  const processLine = (pts: [number, number][]) => {
    for (let i = 0; i < pts.length; i += 1) {
      const [lng, lat] = pts[i];
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
      if (i > 0) {
        distanceKm += haversineKm(pts[i - 1], pts[i]);
      }
    }
  };

  if (geom.type === 'LineString') {
    processLine(geom.coordinates);
  } else if (geom.type === 'MultiLineString') {
    for (const line of geom.coordinates) {
      processLine(line);
    }
  } else if (geom.type === 'Point') {
    const [lng, lat] = geom.coordinates;
    minLng = lng;
    maxLng = lng;
    minLat = lat;
    maxLat = lat;
  }

  return {
    distanceKm: Number(distanceKm.toFixed(1)),
    bbox: [minLng, minLat, maxLng, maxLat]
  };
};

export const TransitStackView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [routes, setRoutes] = useState<ParsedRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromQuery, setFromQuery] = useState('');
  const [toQuery, setToQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | 'bus' | 'train' | 'subway'>('all');
  const [selectedRoute, setSelectedRoute] = useState<ParsedRoute | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/pune_transport.geojson')
      .then((r) => r.json())
      .then((geojson) => {
        if (cancelled) return;
        const features: TransitFeature[] = Array.isArray(geojson?.features)
          ? geojson.features
          : [];

        const parsed: ParsedRoute[] = features
          .filter(
            (f) =>
              f.geometry &&
              (f.geometry.type === 'LineString' || f.geometry.type === 'MultiLineString')
          )
          .map((f, idx) => {
            const props = f.properties || {};
            const { distanceKm, bbox } = computeGeometryMetrics(f.geometry);
            return {
              index: idx,
              name: props.name || `${props.from || 'Origin'} → ${props.to || 'Destination'}`,
              from: props.from || '',
              to: props.to || '',
              mode: (props.route || 'bus').toLowerCase(),
              network: props.network || props.operator || 'PMPML / Pune Transit',
              ref: props.ref || '',
              distanceKm,
              bbox,
              feature: f
            };
          });

        setRoutes(parsed);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: 'https://tiles.openfreemap.org/styles/dark',
      center: [73.8567, 18.5204],
      zoom: 11.5
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const filteredRoutes = useMemo(() => {
    const fq = fromQuery.trim().toLowerCase();
    const tq = toQuery.trim().toLowerCase();

    return routes
      .filter((r) => {
        if (modeFilter !== 'all' && r.mode !== modeFilter) return false;
        const hayFrom = `${r.from} ${r.name}`.toLowerCase();
        const hayTo = `${r.to} ${r.name}`.toLowerCase();
        if (fq && !hayFrom.includes(fq)) return false;
        if (tq && !hayTo.includes(tq)) return false;
        return true;
      })
      .slice(0, 80);
  }, [routes, fromQuery, toQuery, modeFilter]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || routes.length === 0) return;

    const addOrUpdateSources = () => {
      const fc = {
        type: 'FeatureCollection' as const,
        features: filteredRoutes.map((r) => ({
          ...r.feature,
          properties: {
            ...r.feature.properties,
            _mode: r.mode
          }
        }))
      };

      if (map.getSource('pune-routes')) {
        (map.getSource('pune-routes') as maplibregl.GeoJSONSource).setData(fc as any);
      } else {
        map.addSource('pune-routes', { type: 'geojson', data: fc as any });
        map.addLayer({
          id: 'pune-routes-line',
          type: 'line',
          source: 'pune-routes',
          paint: {
            'line-color': [
              'match',
              ['get', '_mode'],
              'train',
              '#f59e0b',
              'subway',
              '#38bdf8',
              '#10b981'
            ],
            'line-width': 2.2,
            'line-opacity': 0.78
          }
        });
      }

      const selectedFc = {
        type: 'FeatureCollection' as const,
        features: selectedRoute ? [selectedRoute.feature] : []
      };

      if (map.getSource('pune-selected-route')) {
        (map.getSource('pune-selected-route') as maplibregl.GeoJSONSource).setData(
          selectedFc as any
        );
      } else {
        map.addSource('pune-selected-route', { type: 'geojson', data: selectedFc as any });
        map.addLayer({
          id: 'pune-selected-route-line',
          type: 'line',
          source: 'pune-selected-route',
          paint: {
            'line-color': '#ffffff',
            'line-width': 4.5,
            'line-opacity': 0.95
          }
        });
      }
    };

    if (map.isStyleLoaded()) {
      addOrUpdateSources();
    } else {
      map.once('load', addOrUpdateSources);
    }
  }, [routes, filteredRoutes, selectedRoute]);

  const handleSelectRoute = (route: ParsedRoute) => {
    setSelectedRoute(route);
    const [minLng, minLat, maxLng, maxLat] = route.bbox;
    if (minLng < maxLng && minLat < maxLat) {
      mapRef.current?.fitBounds(
        [
          [minLng, minLat],
          [maxLng, maxLat]
        ],
        { padding: 50, duration: 800 }
      );
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-3 overflow-y-auto border-b border-white/10 bg-zinc-950/90 p-4 lg:w-[390px] lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <TrainFront className="h-4 w-4 text-emerald-400" />
            <span>Pune Transit Stack</span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Search Pune bus, metro &amp; suburban rail routes by origin and destination.
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/90 px-3 py-2">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <input
              type="search"
              value={fromQuery}
              onChange={(e) => setFromQuery(e.target.value)}
              placeholder="From (e.g., Swargate, Pune Junction, Hinjewadi)"
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
            />
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/90 px-3 py-2">
            <Navigation className="h-3.5 w-3.5 text-amber-400" />
            <input
              type="search"
              value={toQuery}
              onChange={(e) => setToQuery(e.target.value)}
              placeholder="Destination (e.g., Lonavala, Shivajinagar, Katraj)"
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {(['all', 'bus', 'train', 'subway'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                  modeFilter === m
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-white/5 text-zinc-400 hover:bg-white/10'
                }`}
              >
                {m === 'subway' ? 'Metro' : m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>
            {loading
              ? 'Loading Pune transit network...'
              : `${filteredRoutes.length} matching routes`}
          </span>
          {(fromQuery || toQuery) && (
            <button
              type="button"
              onClick={() => {
                setFromQuery('');
                setToQuery('');
                setSelectedRoute(null);
              }}
              className="text-emerald-400 hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {filteredRoutes.map((r) => {
            const isSelected = selectedRoute?.index === r.index;
            return (
              <button
                key={r.index}
                type="button"
                onClick={() => handleSelectRoute(r)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{r.name}</span>
                  <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    {r.distanceKm} km
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[10px] text-zinc-400">
                  <span className="inline-flex items-center gap-1 capitalize">
                    {r.mode === 'train' ? (
                      <TrainFront className="h-3 w-3 text-amber-400" />
                    ) : (
                      <Bus className="h-3 w-3 text-emerald-400" />
                    )}
                    {r.mode}
                  </span>
                  <span>•</span>
                  <span className="truncate">{r.network}</span>
                  {r.ref && (
                    <>
                      <span>•</span>
                      <span className="font-mono text-zinc-300">{r.ref}</span>
                    </>
                  )}
                </div>
                {(r.from || r.to) && (
                  <div className="mt-1.5 flex items-center gap-1 text-[10px] text-zinc-300">
                    <span className="truncate">{r.from || 'Origin'}</span>
                    <ArrowRight className="h-3 w-3 shrink-0 text-zinc-500" />
                    <span className="truncate">{r.to || 'Destination'}</span>
                  </div>
                )}
              </button>
            );
          })}
          {!loading && filteredRoutes.length === 0 && (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-center text-xs text-zinc-400">
              <Search className="mx-auto mb-2 h-4 w-4 text-zinc-500" />
              No routes matched your From / Destination query.
            </div>
          )}
        </div>
      </aside>

      <div className="relative flex-1">
        <div ref={mapContainerRef} className="h-full w-full" />
      </div>
    </div>
  );
};
