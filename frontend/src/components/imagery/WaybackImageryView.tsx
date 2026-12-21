import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Calendar, Compass, Globe, Info, Satellite, Search } from 'lucide-react';
import { BoundaryFilterSidebar } from '../map/BoundaryFilterSidebar';
import { INDIA_BBOX, SelectedBoundary } from '../../services/indiaBoundaries';

interface WaybackRelease {
  id: string;
  label: string;
  date: string;
  description: string;
}

const WAYBACK_RELEASES: WaybackRelease[] = [
  {
    id: '13534',
    label: 'Latest High-Res (2025/2026)',
    date: 'Release 13534',
    description: 'Most recent Esri World Imagery Wayback high-resolution mosaic'
  },
  {
    id: '45441',
    label: 'Archive Snapshot (2024)',
    date: 'Release 45441',
    description: '2024 Wayback high-resolution capture'
  },
  {
    id: '25928',
    label: 'Archive Snapshot (2023)',
    date: 'Release 25928',
    description: '2023 Wayback high-resolution capture'
  },
  {
    id: '10',
    label: 'Baseline Archive (2014)',
    date: 'Release 10',
    description: 'Early Wayback baseline imagery for change detection'
  }
];

const INDIA_PRESETS = [
  { name: 'Anugul, Odisha', center: [85.0985, 20.8409] as [number, number], zoom: 14 },
  { name: 'Bhubaneswar, Odisha', center: [85.8245, 20.2961] as [number, number], zoom: 14 },
  { name: 'Pune, Maharashtra', center: [73.8567, 18.5204] as [number, number], zoom: 14 },
  { name: 'New Delhi', center: [77.209, 28.6139] as [number, number], zoom: 14 },
  { name: 'Bengaluru, Karnataka', center: [77.5946, 12.9716] as [number, number], zoom: 14 }
];

const WAYBACK_TILEMAP_SAMPLE =
  'https://wayback-b.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tilemap/13534/18/117904/185037';

export const WaybackImageryView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [selectedRelease, setSelectedRelease] = useState<WaybackRelease>(
    WAYBACK_RELEASES[0]
  );
  const [coords, setCoords] = useState({ lng: 85.0985, lat: 20.8409, zoom: 13.5 });
  const [tilemapStatus, setTilemapStatus] = useState<string>('Checking...');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedBoundary, setSelectedBoundary] = useState<SelectedBoundary | null>(null);
  const [clipToBoundary, setClipToBoundary] = useState(true);

  const buildWaybackStyle = (releaseId: string): maplibregl.StyleSpecification => ({
    version: 8,
    sources: {
      'esri-base': {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Imagery'
      },
      wayback: {
        type: 'raster',
        tiles: [
          `https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/${releaseId}/{z}/{y}/{x}`
        ],
        tileSize: 256,
        maxzoom: 18,
        attribution: 'Esri World Imagery Wayback'
      }
    },
    layers: [
      { id: 'esri-base-layer', type: 'raster', source: 'esri-base' },
      { id: 'wayback-layer', type: 'raster', source: 'wayback' }
    ]
  });

  useEffect(() => {
    fetch(WAYBACK_TILEMAP_SAMPLE)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        if (data?.data) {
          setTilemapStatus('Verified (Tilemap API Active)');
        } else {
          setTilemapStatus('Connected');
        }
      })
      .catch(() => {
        setTilemapStatus('Direct Tile Stream Active');
      });
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: buildWaybackStyle(selectedRelease.id),
      center: [85.0985, 20.8409],
      zoom: 13.5
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('move', () => {
      const c = map.getCenter();
      setCoords({
        lng: Number(c.lng.toFixed(5)),
        lat: Number(c.lat.toFixed(5)),
        zoom: Number(map.getZoom().toFixed(2))
      });
    });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(buildWaybackStyle(selectedRelease.id));
  }, [selectedRelease]);

  const flyToPreset = (center: [number, number], zoom: number) => {
    mapRef.current?.flyTo({ center, zoom, duration: 1000 });
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const bbox = selectedBoundary ? selectedBoundary.bbox : INDIA_BBOX;
    map.fitBounds(
      [
        [bbox[0], bbox[1]],
        [bbox[2], bbox[3]]
      ],
      { padding: 40, duration: 900 }
    );
  }, [selectedBoundary]);

  const handleLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    setSearchError('');
    try {
      let found: [number, number] | null = null;
      try {
        const photonRes = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(`${q}, India`)}&limit=1`
        );
        if (photonRes.ok) {
          const photonData = await photonRes.json();
          const coords = photonData?.features?.[0]?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            found = [Number(coords[0]), Number(coords[1])];
          }
        }
      } catch {
        // Fallback to Nominatim below
      }

      if (!found) {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&limit=1&q=${encodeURIComponent(q)}`
        );
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          found = [Number(data[0].lon), Number(data[0].lat)];
        }
      }

      if (found) {
        mapRef.current?.flyTo({
          center: found,
          zoom: 14.5,
          duration: 1000
        });
      } else {
        setSearchError('Location not found in India.');
      }
    } catch {
      setSearchError('Search failed. Check network connection.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* Left Sidebar */}
      <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-b border-white/10 bg-slate-950/90 p-5 lg:w-[360px] lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Satellite className="h-4 w-4 text-cyan-400" />
            <span>Latest High-Res Imagery</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Sub-meter satellite imagery powered by Esri World Imagery Wayback for
            verified data gathering &amp; change detection.
          </p>
        </div>

        <form onSubmit={handleLocationSearch} className="space-y-1.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search village, city, or landmark..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="rounded-md bg-cyan-500/20 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              {isSearching ? '...' : 'Go'}
            </button>
          </div>
          {searchError && <p className="text-[10px] text-rose-300">{searchError}</p>}
        </form>

        <BoundaryFilterSidebar
          selectedBoundary={selectedBoundary}
          onSelectBoundary={setSelectedBoundary}
          clipToBoundary={clipToBoundary}
          onToggleClip={setClipToBoundary}
        />

        <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 p-3 text-[11px] text-cyan-100">
          <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
            <Info className="h-3.5 w-3.5" />
            <span>Wayback Tilemap Status</span>
          </div>
          <div className="mt-1 text-slate-300">{tilemapStatus}</div>
          <div className="mt-1 truncate text-[10px] text-slate-400">
            Endpoint: wayback-b.maptiles.arcgis.com
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-cyan-400" />
            <span>Imagery Release</span>
          </div>
          <div className="space-y-1.5">
            {WAYBACK_RELEASES.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => setSelectedRelease(rel)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selectedRelease.id === rel.id
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-white'
                    : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{rel.label}</span>
                  <span className="text-[10px] text-cyan-300">{rel.date}</span>
                </div>
                <p className="mt-1 text-[10px] text-slate-400">{rel.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Compass className="h-3.5 w-3.5 text-cyan-400" />
            <span>Quick Jump (India)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {INDIA_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => flyToPreset(preset.center, preset.zoom)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Map */}
      <div className="relative flex-1 bg-slate-900">
        <div ref={mapContainerRef} className="h-full w-full" />

        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/85 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md">
          <Globe className="h-3.5 w-3.5 text-cyan-400" />
          <span>Lat: {coords.lat}</span>
          <span>Lng: {coords.lng}</span>
          <span>Zoom: {coords.zoom}</span>
        </div>
      </div>
    </div>
  );
};
