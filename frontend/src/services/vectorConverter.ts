// @ts-ignore
import shp from 'shpjs';
// @ts-ignore
import shpwrite from '@mapbox/shp-write';

export type VectorFormat = 'geojson' | 'kml' | 'gpx' | 'csv' | 'topojson' | 'shapefile';

export interface GeoJSONFeature {
  type: 'Feature';
  geometry: {
    type: string;
    coordinates: any;
  } | null;
  properties: Record<string, any> | null;
}

export interface GeoJSONFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJSONFeature[];
}

export function downloadTextFile(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseCoordinatesString(coordText: string): number[][] {
  return coordText
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const parts = pair.split(',').map(Number);
      return [parts[0], parts[1]];
    })
    .filter((pt) => !Number.isNaN(pt[0]) && !Number.isNaN(pt[1]));
}

export function parseKMLToGeoJSON(kmlText: string): GeoJSONFeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(kmlText, 'text/xml');
  const placemarks = Array.from(doc.getElementsByTagName('Placemark'));
  const features: GeoJSONFeature[] = [];

  for (const pm of placemarks) {
    const name = pm.getElementsByTagName('name')[0]?.textContent || '';
    const desc = pm.getElementsByTagName('description')[0]?.textContent || '';
    const props: Record<string, any> = {};
    if (name) props.name = name;
    if (desc) props.description = desc;

    const simpleData = Array.from(pm.getElementsByTagName('SimpleData'));
    for (const sd of simpleData) {
      const key = sd.getAttribute('name');
      if (key) props[key] = sd.textContent || '';
    }

    const point = pm.getElementsByTagName('Point')[0];
    const line = pm.getElementsByTagName('LineString')[0];
    const polygon = pm.getElementsByTagName('Polygon')[0];

    if (point) {
      const coords = parseCoordinatesString(
        point.getElementsByTagName('coordinates')[0]?.textContent || ''
      );
      if (coords.length > 0) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: coords[0] },
          properties: props
        });
      }
    } else if (line) {
      const coords = parseCoordinatesString(
        line.getElementsByTagName('coordinates')[0]?.textContent || ''
      );
      if (coords.length > 0) {
        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: props
        });
      }
    } else if (polygon) {
      const outer = polygon.getElementsByTagName('outerBoundaryIs')[0] || polygon;
      const coords = parseCoordinatesString(
        outer.getElementsByTagName('coordinates')[0]?.textContent || ''
      );
      if (coords.length > 0) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [coords] },
          properties: props
        });
      }
    }
  }

  return { type: 'FeatureCollection', features };
}

export function parseGPXToGeoJSON(gpxText: string): GeoJSONFeatureCollection {
  const parser = new DOMParser();
  const doc = parser.parseFromString(gpxText, 'text/xml');
  const features: GeoJSONFeature[] = [];

  const wpts = Array.from(doc.getElementsByTagName('wpt'));
  for (const wpt of wpts) {
    const lat = Number(wpt.getAttribute('lat'));
    const lon = Number(wpt.getAttribute('lon'));
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      const name = wpt.getElementsByTagName('name')[0]?.textContent || '';
      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lon, lat] },
        properties: name ? { name } : {}
      });
    }
  }

  const trks = Array.from(doc.getElementsByTagName('trk'));
  for (const trk of trks) {
    const name = trk.getElementsByTagName('name')[0]?.textContent || '';
    const trkpts = Array.from(trk.getElementsByTagName('trkpt'));
    const coords = trkpts
      .map((pt) => [Number(pt.getAttribute('lon')), Number(pt.getAttribute('lat'))])
      .filter((c) => !Number.isNaN(c[0]) && !Number.isNaN(c[1]));
    if (coords.length > 1) {
      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coords },
        properties: name ? { name } : {}
      });
    }
  }

  return { type: 'FeatureCollection', features };
}

export function parseCSVToGeoJSON(csvText: string): GeoJSONFeatureCollection {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return { type: 'FeatureCollection', features: [] };

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const lowerHeaders = headers.map((h) => h.toLowerCase());

  const latIdx = lowerHeaders.findIndex((h) => ['lat', 'latitude', 'y'].includes(h));
  const lngIdx = lowerHeaders.findIndex((h) =>
    ['lng', 'lon', 'long', 'longitude', 'x'].includes(h)
  );

  if (latIdx === -1 || lngIdx === -1) {
    throw new Error('CSV must contain latitude (lat/latitude) and longitude (lng/lon/longitude) columns.');
  }

  const features: GeoJSONFeature[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const lat = Number(cols[latIdx]);
    const lng = Number(cols[lngIdx]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

    const props: Record<string, any> = {};
    headers.forEach((h, idx) => {
      if (idx !== latIdx && idx !== lngIdx) {
        props[h] = cols[idx] ?? '';
      }
    });

    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: props
    });
  }

  return { type: 'FeatureCollection', features };
}

export function parseTopoJSONToGeoJSON(topoText: string): GeoJSONFeatureCollection {
  const topo = JSON.parse(topoText);
  if (topo.type === 'FeatureCollection') return topo;
  if (topo.type !== 'Topology' || !topo.objects) {
    throw new Error('Invalid TopoJSON structure.');
  }
  const features: GeoJSONFeature[] = [];
  const arcs: number[][][] = topo.arcs || [];
  const transform = topo.transform;

  const decodeArc = (arcIndex: number): number[][] => {
    const isReversed = arcIndex < 0;
    const idx = isReversed ? ~arcIndex : arcIndex;
    const arc = arcs[idx] || [];
    let x = 0;
    let y = 0;
    const pts = arc.map((pt) => {
      if (transform) {
        x += pt[0];
        y += pt[1];
        return [
          x * transform.scale[0] + transform.translate[0],
          y * transform.scale[1] + transform.translate[1]
        ];
      }
      return [pt[0], pt[1]];
    });
    return isReversed ? pts.reverse() : pts;
  };

  for (const key of Object.keys(topo.objects)) {
    const obj = topo.objects[key];
    const geoms = obj.type === 'GeometryCollection' ? obj.geometries : [obj];
    for (const g of geoms) {
      if (g.type === 'Point') {
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: g.coordinates },
          properties: g.properties || {}
        });
      } else if (g.type === 'LineString' && Array.isArray(g.arcs)) {
        const coords = g.arcs.flatMap((a: number) => decodeArc(a));
        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: g.properties || {}
        });
      } else if (g.type === 'Polygon' && Array.isArray(g.arcs)) {
        const rings = g.arcs.map((ring: number[]) =>
          ring.flatMap((a: number) => decodeArc(a))
        );
        features.push({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: rings },
          properties: g.properties || {}
        });
      }
    }
  }

  return { type: 'FeatureCollection', features };
}

export function convertGeoJSONToKML(fc: GeoJSONFeatureCollection): string {
  const escapeXml = (str: string) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const placemarks = fc.features
    .map((f, idx) => {
      if (!f.geometry) return '';
      const name = escapeXml(f.properties?.name || `Feature ${idx + 1}`);
      let geomXml = '';
      if (f.geometry.type === 'Point') {
        const [lng, lat] = f.geometry.coordinates;
        geomXml = `<Point><coordinates>${lng},${lat},0</coordinates></Point>`;
      } else if (f.geometry.type === 'LineString') {
        const coords = f.geometry.coordinates
          .map((c: number[]) => `${c[0]},${c[1]},0`)
          .join(' ');
        geomXml = `<LineString><coordinates>${coords}</coordinates></LineString>`;
      } else if (f.geometry.type === 'Polygon') {
        const ring = f.geometry.coordinates[0] || [];
        const coords = ring.map((c: number[]) => `${c[0]},${c[1]},0`).join(' ');
        geomXml = `<Polygon><outerBoundaryIs><LinearRing><coordinates>${coords}</coordinates></LinearRing></outerBoundaryIs></Polygon>`;
      }
      if (!geomXml) return '';
      return `<Placemark><name>${name}</name>${geomXml}</Placemark>`;
    })
    .filter(Boolean)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n<Document>\n${placemarks}\n</Document>\n</kml>`;
}

export function convertGeoJSONToGPX(fc: GeoJSONFeatureCollection): string {
  const items = fc.features
    .map((f, idx) => {
      if (!f.geometry) return '';
      const name = f.properties?.name || `Feature ${idx + 1}`;
      if (f.geometry.type === 'Point') {
        const [lng, lat] = f.geometry.coordinates;
        return `<wpt lat="${lat}" lon="${lng}"><name>${name}</name></wpt>`;
      }
      if (f.geometry.type === 'LineString') {
        const pts = f.geometry.coordinates
          .map((c: number[]) => `<trkpt lat="${c[1]}" lon="${c[0]}"></trkpt>`)
          .join('');
        return `<trk><name>${name}</name><trkseg>${pts}</trkseg></trk>`;
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="LayerLoom">\n${items}\n</gpx>`;
}

export function convertGeoJSONToCSV(fc: GeoJSONFeatureCollection): string {
  const keys = Array.from(
    new Set(fc.features.flatMap((f) => Object.keys(f.properties || {})))
  );
  const header = ['geometry_type', 'lng', 'lat', ...keys].join(',');
  const rows = fc.features.map((f) => {
    const geomType = f.geometry?.type || '';
    let lng = '';
    let lat = '';
    if (f.geometry?.type === 'Point') {
      lng = String(f.geometry.coordinates[0]);
      lat = String(f.geometry.coordinates[1]);
    } else if (f.geometry?.type === 'LineString' && f.geometry.coordinates.length > 0) {
      lng = String(f.geometry.coordinates[0][0]);
      lat = String(f.geometry.coordinates[0][1]);
    } else if (
      f.geometry?.type === 'Polygon' &&
      f.geometry.coordinates[0]?.length > 0
    ) {
      lng = String(f.geometry.coordinates[0][0][0]);
      lat = String(f.geometry.coordinates[0][0][1]);
    }
    const propVals = keys.map((k) => {
      const val = f.properties?.[k] ?? '';
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    return [geomType, lng, lat, ...propVals].join(',');
  });
  return [header, ...rows].join('\n');
}

export function convertGeoJSONToTopoJSON(fc: GeoJSONFeatureCollection): string {
  return JSON.stringify(
    {
      type: 'Topology',
      objects: {
        layer: {
          type: 'GeometryCollection',
          geometries: fc.features.map((f) => ({
            ...f.geometry,
            properties: f.properties
          }))
        }
      },
      arcs: []
    },
    null,
    2
  );
}

export async function parseShapefileZipToGeoJSON(
  buffer: ArrayBuffer
): Promise<GeoJSONFeatureCollection> {
  const result = await shp(buffer);
  if (Array.isArray(result)) {
    const features = result.flatMap((fc: any) => fc.features || []);
    return { type: 'FeatureCollection', features };
  }
  return result as GeoJSONFeatureCollection;
}

export function exportGeoJSONAsFormat(
  fc: GeoJSONFeatureCollection,
  format: VectorFormat,
  baseName: string
) {
  switch (format) {
    case 'geojson':
      downloadTextFile(
        JSON.stringify(fc, null, 2),
        `${baseName}.geojson`,
        'application/geo+json'
      );
      break;
    case 'kml':
      downloadTextFile(
        convertGeoJSONToKML(fc),
        `${baseName}.kml`,
        'application/vnd.google-earth.kml+xml'
      );
      break;
    case 'gpx':
      downloadTextFile(
        convertGeoJSONToGPX(fc),
        `${baseName}.gpx`,
        'application/gpx+xml'
      );
      break;
    case 'csv':
      downloadTextFile(convertGeoJSONToCSV(fc), `${baseName}.csv`, 'text/csv');
      break;
    case 'topojson':
      downloadTextFile(
        convertGeoJSONToTopoJSON(fc),
        `${baseName}.topojson`,
        'application/json'
      );
      break;
    case 'shapefile':
      shpwrite.download(fc as any, {
        folder: baseName,
        types: {
          point: `${baseName}_points`,
          polygon: `${baseName}_polygons`,
          line: `${baseName}_lines`
        }
      } as any);
      break;
  }
}

export function computeGeoJSONBBox(
  fc: GeoJSONFeatureCollection
): [number, number, number, number] | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  const visit = (coords: any) => {
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      minLng = Math.min(minLng, coords[0]);
      minLat = Math.min(minLat, coords[1]);
      maxLng = Math.max(maxLng, coords[0]);
      maxLat = Math.max(maxLat, coords[1]);
    } else if (Array.isArray(coords)) {
      coords.forEach(visit);
    }
  };

  fc.features.forEach((f) => {
    if (f.geometry?.coordinates) visit(f.geometry.coordinates);
  });

  if (!Number.isFinite(minLng)) return null;
  return [minLng, minLat, maxLng, maxLat];
}
