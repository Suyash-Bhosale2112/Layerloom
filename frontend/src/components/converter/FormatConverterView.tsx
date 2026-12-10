import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  ArrowRightLeft,
  Download,
  FileCode2,
  Layers,
  Map as MapIcon,
  Sparkles,
  Upload
} from 'lucide-react';
import {
  computeGeoJSONBBox,
  exportGeoJSONAsFormat,
  GeoJSONFeatureCollection,
  parseCSVToGeoJSON,
  parseGPXToGeoJSON,
  parseKMLToGeoJSON,
  parseShapefileZipToGeoJSON,
  parseTopoJSONToGeoJSON,
  VectorFormat
} from '../../services/vectorConverter';

type BasemapId = 'osm' | 'dark' | 'light' | 'satellite';

const BASEMAPS: Record<BasemapId, { label: string; style: string | maplibregl.StyleSpecification }> = {
  dark: {
    label: 'Carto Dark',
    style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
  },
  light: {
    label: 'Carto Light',
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
  },
  osm: {
    label: 'OpenStreetMap',
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors'
        }
      },
      layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }]
    }
  },
  satellite: {
    label: 'Esri Satellite',
    style: {
      version: 8,
      sources: {
        esri: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
          ],
          tileSize: 256,
          attribution: 'Esri, Maxar, Earthstar Geographics'
        }
      },
      layers: [{ id: 'esri-tiles', type: 'raster', source: 'esri' }]
    }
  }
};

const SAMPLE_INDIA_GEOJSON: GeoJSONFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [85.0985, 20.8409] },
      properties: { name: 'Anugul', state: 'Odisha', type: 'District HQ' }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [85.8245, 20.2961] },
      properties: { name: 'Bhubaneswar', state: 'Odisha', type: 'State Capital' }
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [73.8567, 18.5204] },
      properties: { name: 'Pune', state: 'Maharashtra', type: 'Metro' }
    },
    {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [85.0985, 20.8409],
          [85.8245, 20.2961]
        ]
      },
      properties: { name: 'Anugul - Bhubaneswar Corridor', highway: 'NH-55' }
    }
  ]
};

export const FormatConverterView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const [basemap, setBasemap] = useState<BasemapId>('dark');
  const [geojson, setGeojson] = useState<GeoJSONFeatureCollection | null>(null);
  const [fileName, setFileName] = useState<string>('converted_layer');
  const [sourceFormat, setSourceFormat] = useState<string>('');
  const [targetFormat, setTargetFormat] = useState<VectorFormat>('kml');
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const syncDataToMap = (map: maplibregl.Map, data: GeoJSONFeatureCollection | null) => {
    if (!data) return;
    const sourceId = 'converter-source';
    const existing = map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined;
    if (existing) {
      existing.setData(data as any);
    } else {
      map.addSource(sourceId, { type: 'geojson', data: data as any });
      map.addLayer({
        id: 'converter-fill',
        type: 'fill',
        source: sourceId,
        filter: ['==', '$type', 'Polygon'],
        paint: { 'fill-color': '#22d3ee', 'fill-opacity': 0.25 }
      });
      map.addLayer({
        id: 'converter-line',
        type: 'line',
        source: sourceId,
        paint: { 'line-color': '#22d3ee', 'line-width': 2.5 }
      });
      map.addLayer({
        id: 'converter-point',
        type: 'circle',
        source: sourceId,
        filter: ['==', '$type', 'Point'],
        paint: {
          'circle-radius': 6,
          'circle-color': '#f59e0b',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#0f172a'
        }
      });
    }

    const bbox = computeGeoJSONBBox(data);
    if (bbox) {
      map.fitBounds(
        [
          [bbox[0], bbox[1]],
          [bbox[2], bbox[3]]
        ],
        { padding: 50, maxZoom: 14, duration: 800 }
      );
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: BASEMAPS[basemap].style,
      center: [78.9629, 20.5937],
      zoom: 4.3
    });
    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.on('load', () => {
      if (geojson) syncDataToMap(map, geojson);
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
    map.once('style.load', () => {
      if (geojson) syncDataToMap(map, geojson);
    });
    map.setStyle(BASEMAPS[basemap].style);
  }, [basemap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || !geojson) return;
    syncDataToMap(map, geojson);
  }, [geojson]);

  const handleFile = async (file: File) => {
    setError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const base = file.name.replace(/\.[^/.]+$/, '');
    setFileName(base);

    try {
      let parsed: GeoJSONFeatureCollection;

      if (ext === 'zip') {
        const buffer = await file.arrayBuffer();
        parsed = await parseShapefileZipToGeoJSON(buffer);
        setSourceFormat('Shapefile (.zip)');
      } else {
        const text = await file.text();
        if (ext === 'geojson' || ext === 'json') {
          const obj = JSON.parse(text);
          parsed =
            obj.type === 'FeatureCollection'
              ? obj
              : { type: 'FeatureCollection', features: obj.type === 'Feature' ? [obj] : [] };
          setSourceFormat('GeoJSON');
        } else if (ext === 'kml') {
          parsed = parseKMLToGeoJSON(text);
          setSourceFormat('KML');
        } else if (ext === 'gpx') {
          parsed = parseGPXToGeoJSON(text);
          setSourceFormat('GPX');
        } else if (ext === 'csv') {
          parsed = parseCSVToGeoJSON(text);
          setSourceFormat('CSV');
        } else if (ext === 'topojson') {
          parsed = parseTopoJSONToGeoJSON(text);
          setSourceFormat('TopoJSON');
        } else {
          throw new Error(
            `Unsupported file extension ".${ext}". Supported: .zip (Shapefile), .geojson, .json, .kml, .gpx, .csv, .topojson`
          );
        }
      }

      if (parsed.features.length === 0) {
        throw new Error('No valid vector features found in this file.');
      }

      setGeojson(parsed);
    } catch (err: any) {
      setError(err?.message || 'Failed to parse vector file.');
    }
  };

  const handleLoadSample = () => {
    setError(null);
    setFileName('india_sample_corridor');
    setSourceFormat('GeoJSON (Sample)');
    setGeojson(SAMPLE_INDIA_GEOJSON);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* Left Converter Panel */}
      <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-b border-white/10 bg-slate-950/90 p-5 lg:w-[390px] lg:border-b-0 lg:border-r">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <ArrowRightLeft className="h-4 w-4 text-cyan-400" />
            <span>Vector Format Converter</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Convert between GeoJSON, KML, GPX, CSV, and TopoJSON 100% client-side with
            instant map preview.
          </p>
        </div>

        {/* Dropzone */}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
            isDragging
              ? 'border-cyan-400 bg-cyan-500/10'
              : 'border-white/15 bg-white/[0.02] hover:border-cyan-400/50 hover:bg-white/[0.04]'
          }`}
        >
          <Upload className="mb-2 h-6 w-6 text-cyan-400" />
          <span className="text-xs font-semibold text-slate-200">
            Drop vector file here or click to browse
          </span>
          <span className="mt-1 text-[10px] text-slate-500">
            .zip (Shapefile), .geojson, .kml, .gpx, .csv, .topojson
          </span>
          <input
            type="file"
            accept=".zip,.geojson,.json,.kml,.gpx,.csv,.topojson"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </label>

        <button
          type="button"
          onClick={handleLoadSample}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Load Sample India Dataset
        </button>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        {geojson && (
          <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-white">
                <FileCode2 className="h-4 w-4 text-cyan-400" />
                {fileName}
              </span>
              <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                {sourceFormat}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-lg bg-black/30 p-2">
                <div className="text-lg font-bold text-white">
                  {geojson.features.length}
                </div>
                <div className="text-[10px] text-slate-400">Features</div>
              </div>
              <div className="rounded-lg bg-black/30 p-2">
                <div className="text-lg font-bold text-cyan-300">
                  {
                    new Set(
                      geojson.features.map((f) => f.geometry?.type || 'Unknown')
                    ).size
                  }
                </div>
                <div className="text-[10px] text-slate-400">Geometry Types</div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Convert &amp; Export As
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['geojson', 'shapefile', 'kml', 'gpx', 'csv', 'topojson'] as VectorFormat[]).map(
                  (fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTargetFormat(fmt)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold uppercase transition ${
                        targetFormat === fmt
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-white/10 bg-black/20 text-slate-400 hover:text-white'
                      }`}
                    >
                      {fmt}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => exportGeoJSONAsFormat(geojson, targetFormat, fileName)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
            >
              <Download className="h-4 w-4" />
              Download .{targetFormat}
            </button>
          </div>
        )}
      </aside>

      {/* Right Real-Time Map Visualizer */}
      <div className="relative flex-1 bg-slate-900">
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Basemap Switcher */}
        <div className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/85 p-1.5 backdrop-blur-md">
          <MapIcon className="ml-1.5 h-3.5 w-3.5 text-cyan-400" />
          {(Object.keys(BASEMAPS) as BasemapId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setBasemap(id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                basemap === id
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {BASEMAPS[id].label}
            </button>
          ))}
        </div>

        {!geojson && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-2xl border border-white/10 bg-slate-950/80 px-5 py-4 text-center backdrop-blur-md">
              <Layers className="mx-auto mb-2 h-6 w-6 text-cyan-400" />
              <p className="text-xs font-semibold text-white">
                Real-Time Vector Visualizer
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Upload a file or load the sample dataset to inspect it on the map.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
