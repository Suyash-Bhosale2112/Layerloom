export type Position = [number, number];
export type Ring = Position[];
export type PolygonCoords = Ring[];
export type MultiPolygonCoords = PolygonCoords[];

/**
 * Ray-casting point-in-ring test.
 */
function pointInRing(pt: Position, ring: Ring): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Point-in-polygon test supporting outer ring + holes.
 */
export function pointInPolygon(pt: Position, poly: PolygonCoords): boolean {
  if (poly.length === 0 || !pointInRing(pt, poly[0])) return false;
  for (let i = 1; i < poly.length; i++) {
    if (pointInRing(pt, poly[i])) return false;
  }
  return true;
}

/**
 * Point-in-multipolygon test.
 */
export function pointInMultiPolygon(
  pt: Position,
  multiPoly: MultiPolygonCoords
): boolean {
  for (const poly of multiPoly) {
    if (pointInPolygon(pt, poly)) return true;
  }
  return false;
}

/**
 * Compute intersection parameter t in (0, 1) of segment AB with segment CD.
 * Returns null if parallel or no strict interior intersection.
 */
function segmentIntersectionT(
  a: Position,
  b: Position,
  c: Position,
  d: Position
): number | null {
  const dx1 = b[0] - a[0];
  const dy1 = b[1] - a[1];
  const dx2 = d[0] - c[0];
  const dy2 = d[1] - c[1];

  const denom = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(denom) < 1e-12) return null;

  const dx3 = c[0] - a[0];
  const dy3 = c[1] - a[1];

  const t = (dx3 * dy2 - dy3 * dx2) / denom;
  const u = (dx3 * dy1 - dy3 * dx1) / denom;

  if (t > 1e-9 && t < 1 - 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
    return t;
  }
  return null;
}

/**
 * Clip a LineString to a MultiPolygon boundary, returning an array of LineString coordinate arrays.
 */
export function clipLineStringToMultiPolygon(
  line: Position[],
  boundary: MultiPolygonCoords
): Position[][] {
  if (line.length < 2) return [];

  const result: Position[][] = [];
  let current: Position[] = [];

  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    const ts: number[] = [0, 1];

    for (const poly of boundary) {
      for (const ring of poly) {
        for (let k = 0; k < ring.length - 1; k++) {
          const t = segmentIntersectionT(a, b, ring[k], ring[k + 1]);
          if (t !== null) ts.push(t);
        }
      }
    }

    ts.sort((u, v) => u - v);
    const uniqueTs: number[] = [ts[0]];
    for (let k = 1; k < ts.length; k++) {
      if (ts[k] - uniqueTs[uniqueTs.length - 1] > 1e-9) {
        uniqueTs.push(ts[k]);
      }
    }

    for (let k = 0; k < uniqueTs.length - 1; k++) {
      const t0 = uniqueTs[k];
      const t1 = uniqueTs[k + 1];
      const tMid = (t0 + t1) * 0.5;
      const mid: Position = [
        a[0] + (b[0] - a[0]) * tMid,
        a[1] + (b[1] - a[1]) * tMid
      ];

      if (pointInMultiPolygon(mid, boundary)) {
        const p0: Position = [
          a[0] + (b[0] - a[0]) * t0,
          a[1] + (b[1] - a[1]) * t0
        ];
        const p1: Position = [
          a[0] + (b[0] - a[0]) * t1,
          a[1] + (b[1] - a[1]) * t1
        ];
        if (current.length === 0) {
          current.push(p0, p1);
        } else {
          const last = current[current.length - 1];
          if (Math.hypot(last[0] - p0[0], last[1] - p0[1]) < 1e-9) {
            current.push(p1);
          } else {
            result.push(current);
            current = [p0, p1];
          }
        }
      } else if (current.length > 0) {
        result.push(current);
        current = [];
      }
    }
  }

  if (current.length > 1) {
    result.push(current);
  }

  return result;
}

/**
 * Check if two bounding boxes overlap.
 */
function bboxOverlap(
  a: [number, number, number, number],
  b: [number, number, number, number]
): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

function ringBbox(ring: Ring): [number, number, number, number] {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [minX, minY, maxX, maxY];
}

/**
 * Clip a subject ring against a single clip ring using Weiler-Atherton-style
 * boundary-walking for concave polygons, or fallback to vertex/edge filtering.
 *
 * Here we use a robust edge-intersection + inside-segment reconstruction:
 * 1. Split subject ring edges at intersections with clip ring, keeping segments inside clip.
 * 2. Split clip ring edges at intersections with subject ring, keeping segments inside subject.
 * 3. Stitch directed segments into closed rings.
 */
function clipRingToRing(subject: Ring, clip: Ring, isHoleClip = false): Ring[] {
  if (subject.length < 4 || clip.length < 4) return [];
  if (!bboxOverlap(ringBbox(subject), ringBbox(clip))) return [];

  const keyOf = (p: Position) => `${p[0].toFixed(7)},${p[1].toFixed(7)}`;

  interface Segment {
    start: Position;
    end: Position;
    startKey: string;
    endKey: string;
    used: boolean;
  }

  const segments: Segment[] = [];

  const collectSegments = (
    ringA: Ring,
    ringB: Ring,
    keepInsideB: boolean,
    reverse: boolean
  ) => {
    for (let i = 0; i < ringA.length - 1; i++) {
      const a = ringA[i];
      const b = ringA[i + 1];
      const ts: number[] = [0, 1];
      for (let j = 0; j < ringB.length - 1; j++) {
        const t = segmentIntersectionT(a, b, ringB[j], ringB[j + 1]);
        if (t !== null) ts.push(t);
      }
      ts.sort((u, v) => u - v);
      const uniqueTs: number[] = [ts[0]];
      for (let k = 1; k < ts.length; k++) {
        if (ts[k] - uniqueTs[uniqueTs.length - 1] > 1e-8) {
          uniqueTs.push(ts[k]);
        }
      }
      for (let k = 0; k < uniqueTs.length - 1; k++) {
        const t0 = uniqueTs[k];
        const t1 = uniqueTs[k + 1];
        const tMid = (t0 + t1) * 0.5;
        const mid: Position = [
          a[0] + (b[0] - a[0]) * tMid,
          a[1] + (b[1] - a[1]) * tMid
        ];
        const inside = pointInRing(mid, ringB);
        if (inside === keepInsideB) {
          const p0: Position = [
            a[0] + (b[0] - a[0]) * t0,
            a[1] + (b[1] - a[1]) * t0
          ];
          const p1: Position = [
            a[0] + (b[0] - a[0]) * t1,
            a[1] + (b[1] - a[1]) * t1
          ];
          const start = reverse ? p1 : p0;
          const end = reverse ? p0 : p1;
          const startKey = keyOf(start);
          const endKey = keyOf(end);
          if (startKey !== endKey) {
            segments.push({ start, end, startKey, endKey, used: false });
          }
        }
      }
    }
  };

  // Subject segments inside clip
  collectSegments(subject, clip, !isHoleClip, false);
  // Clip segments inside subject
  collectSegments(clip, subject, true, isHoleClip);

  if (segments.length === 0) return [];

  // Build adjacency map from startKey -> segments
  const adj = new Map<string, Segment[]>();
  for (const seg of segments) {
    if (!adj.has(seg.startKey)) adj.set(seg.startKey, []);
    adj.get(seg.startKey)!.push(seg);
  }

  const rings: Ring[] = [];
  for (const seg of segments) {
    if (seg.used) continue;
    const ring: Position[] = [seg.start, seg.end];
    seg.used = true;
    let currKey = seg.endKey;
    const firstKey = seg.startKey;

    let guard = 0;
    while (currKey !== firstKey && guard < segments.length + 5) {
      guard++;
      const candidates = adj.get(currKey);
      const next = candidates?.find((s) => !s.used);
      if (!next) break;
      next.used = true;
      ring.push(next.end);
      currKey = next.endKey;
    }

    if (ring.length >= 4 && currKey === firstKey) {
      rings.push(ring);
    }
  }

  return rings;
}

/**
 * Clip a GeoJSON geometry strictly to a MultiPolygon boundary.
 * Returns null if no part of the geometry lies inside the boundary.
 */
export function clipGeometryToBoundary(
  geometry: any,
  boundary: MultiPolygonCoords
): any | null {
  if (!geometry || !geometry.type || boundary.length === 0) return null;

  switch (geometry.type) {
    case 'Point': {
      const pt = geometry.coordinates as Position;
      return pointInMultiPolygon(pt, boundary) ? geometry : null;
    }

    case 'MultiPoint': {
      const pts = (geometry.coordinates as Position[]).filter((pt) =>
        pointInMultiPolygon(pt, boundary)
      );
      if (pts.length === 0) return null;
      return pts.length === 1
        ? { type: 'Point', coordinates: pts[0] }
        : { type: 'MultiPoint', coordinates: pts };
    }

    case 'LineString': {
      const lines = clipLineStringToMultiPolygon(
        geometry.coordinates as Position[],
        boundary
      );
      if (lines.length === 0) return null;
      return lines.length === 1
        ? { type: 'LineString', coordinates: lines[0] }
        : { type: 'MultiLineString', coordinates: lines };
    }

    case 'MultiLineString': {
      const allLines: Position[][] = [];
      for (const line of geometry.coordinates as Position[][]) {
        allLines.push(...clipLineStringToMultiPolygon(line, boundary));
      }
      if (allLines.length === 0) return null;
      return allLines.length === 1
        ? { type: 'LineString', coordinates: allLines[0] }
        : { type: 'MultiLineString', coordinates: allLines };
    }

    case 'Polygon': {
      const subj = geometry.coordinates as PolygonCoords;
      if (!subj || subj.length === 0) return null;
      const clippedPolys: PolygonCoords[] = [];
      for (const clipPoly of boundary) {
        if (clipPoly.length === 0) continue;
        const outerRings = clipRingToRing(subj[0], clipPoly[0], false);
        for (const outer of outerRings) {
          clippedPolys.push([outer]);
        }
      }
      if (clippedPolys.length === 0) return null;
      return clippedPolys.length === 1
        ? { type: 'Polygon', coordinates: clippedPolys[0] }
        : { type: 'MultiPolygon', coordinates: clippedPolys };
    }

    case 'MultiPolygon': {
      const clippedPolys: PolygonCoords[] = [];
      for (const subj of geometry.coordinates as MultiPolygonCoords) {
        if (!subj || subj.length === 0) continue;
        for (const clipPoly of boundary) {
          if (clipPoly.length === 0) continue;
          const outerRings = clipRingToRing(subj[0], clipPoly[0], false);
          for (const outer of outerRings) {
            clippedPolys.push([outer]);
          }
        }
      }
      if (clippedPolys.length === 0) return null;
      return clippedPolys.length === 1
        ? { type: 'Polygon', coordinates: clippedPolys[0] }
        : { type: 'MultiPolygon', coordinates: clippedPolys };
    }

    default:
      return null;
  }
}
