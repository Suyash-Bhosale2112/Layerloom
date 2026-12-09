# Next Phase Enhancements (v2.0+) — India Geospatial Data Explorer (LayerLoom)

Version 1.0 establishes the core **India Geospatial Data Explorer (LayerLoom)** with a React + Vite + MapLibre GL + PMTiles frontend and PMTiles layers hosted on Hugging Face.

This document outlines the updated, actionable roadmap for **Phase 2 (v2.0)** and beyond—covering **Overture Maps District Integration (Odisha / Anugul)**, **Satellite View Bug Fix**, **BharatAtlas-Inspired Animated UI/UX**, **Hover Attribute Tooltips**, and **Multi-Format Data Downloads**.

---

## 1. Critical Bug Fixes (Immediate Priority)

### 1.1 Fix Layers Not Rendering on Satellite View
- **Root Cause**: In `frontend/src/components/map/MapView.tsx`, `changeBasemap('satellite')` calls `map.setStyle(SATELLITE_STYLE)` with an inline `StyleSpecification` object. Unlike `dark` and `positron` (which fetch remote style JSONs asynchronously), an inline style object can trigger `style.load` synchronously *before* `map.once('style.load', ...)` is registered—causing `synchronizeLayers()` to never run.
- **Fix**:
  - Register `map.once('style.load', ...)` **before** calling `map.setStyle(...)` (or use `styledata` / `idle` fallback with a style-version check).
  - Ensure `SATELLITE_STYLE` includes a valid `glyphs` URL (e.g., Carto/MapLibre demo glyphs) so symbol/label layers don't fail silently.
  - Re-verify that all active vector/PMTiles layers (`fill`, `line`, `circle`, `symbol`) render cleanly over Esri World Imagery with proper contrast/opacity.

---

## 2. Overture Maps Data Integration Pipeline (Odisha & Pan-India)

We have extracted cleaned Overture Maps `.parquet` datasets per district (starting with `Anugul`: `address`, `building`, `division`, `infrastructure`, `land_use`, `place`, `segment`, `water`).

### 2.1 Parquet → PMTiles & Multi-Format Export Pipeline
Create a reproducible Python/CLI conversion script (`pipeline/overture_to_portal.py`) that processes each district's `.parquet` files:
1. **GeoParquet → GeoJSON / FlatGeobuf**:
   - Use `duckdb` (with `spatial` extension) or `geopandas` to read `.parquet` files, reproject/validate EPSG:4326, and strip heavy/unused nested columns while keeping key display attributes (`id`, `names.primary`, `categories.primary`, `class`, `subtype`, `height`, `num_floors`, etc.).
2. **GeoJSON → PMTiles (via `tippecanoe`)**:
   - **Buildings (`building.parquet`, ~58.5 MB)**: Use `--drop-densest-as-needed --extend-zooms-if-still-dropping -Z10 -z16` so tiles stay fast at district/city zoom levels.
   - **Roads/Segments (`segment.parquet`, ~2.27 MB)**: Use `--coalesce-densest-as-needed -Z8 -z15`.
   - **Places / POIs (`place.parquet`, ~317 KB)** & **Addresses (`address.parquet`)**: Point layers with clustering or density-based dropping (`-Z10 -z16`).
   - **Water, Land Use, Infrastructure, Divisions**: Standard polygon/line tiling (`-Z6 -z14`).
3. **Multi-Format Export Generation**:
   - Keep the cleaned `.parquet` (GeoParquet) as the primary downloadable asset.
   - Pre-generate or on-demand convert **GeoJSON**, **Shapefile (`.zip`)**, and **KML** exports (using `ogr2ogr` / `geopandas`) for smaller/medium layers, or serve filtered district/bbox exports via a lightweight backend/worker.
4. **Hosting & Registry (`pmtilesCatalog.json` / `layers.json`)**:
   - Upload generated `.pmtiles` and downloadable format bundles to Hugging Face Datasets.
   - Organize under a structured **Overture Maps — Odisha (Anugul)** category in `pmtilesCatalog.json` with `downloadFormats` metadata (`geoparquet`, `geojson`, `shapefile`, `kml`).

---

## 3. BharatAtlas-Inspired UI/UX & Animations

Redesign and polish the portal UI to match the clean, modern, high-contrast geospatial aesthetic of **BharatAtlas**:

### 3.1 Visual & Layout Upgrades
- **Floating Glassmorphic Panels**: Sleek translucent sidebars, top search bar, and floating basemap/tool pills with subtle backdrop blur (`backdrop-blur-md`) and crisp borders.
- **Smooth Animations**:
  - Framer Motion (or CSS keyframe/transition) animations for drawer open/close, layer card expand/collapse, modal transitions, and hover micro-interactions.
  - Smooth `map.flyTo` / `fitBounds` transitions when selecting a district, layer, or search result.
- **Categorized Layer Explorer**:
  - Collapsible category groups (*Administrative*, *Overture Buildings & Places*, *Transport & Mobility*, *Hydrology & Water*, *Environment & Land Use*).
  - Per-layer visibility toggle, opacity slider, color/style indicator, and active layer count badge.

### 3.2 Hover Attribute Tooltip (Point & Feature Layers)
- **Interactive Hover Preview**:
  - On `mousemove` over any active point, line, or polygon feature (especially Overture `place`, `address`, `infrastructure`, and `building` layers), display a floating, animated **Hover Tooltip** near the cursor showing the primary name, category/class, and key attributes.
  - Clicking a feature pins it to the **Feature Inspector Drawer** with full formatted attributes and a highlight state on the map.

---

## 4. Multi-Format Data Downloads (Complete & Filtered)

Replace the current *"GeoParquet, GeoJSON, Shapefile and KML exports are not currently published for this layer"* placeholder with a full **Download Center** in `LayerDetailDrawer.tsx`:
- **Format Selection**: Support **GeoParquet (`.parquet`)**, **GeoJSON (`.geojson`)**, **Shapefile (`.zip`)**, and **KML (`.kml`)**.
- **Two Download Modes**:
  1. **Complete Layer Download**: Direct download of the full published dataset from Hugging Face / CDN.
  2. **Filtered Download**: Filter by **State / District / Taluka / Visible Map Extent (BBox)** before downloading (exporting visible/filtered features client-side as GeoJSON/CSV/KML for vector tiles, or via API for GeoParquet/Shapefile).

---

## 5. Search, Spatial Tools & Sharing

- **Unified Search & Geocoding**:
  - Search by State, District, Taluka/Tehsil, City/Village, or Overture Place name and smoothly `flyTo` its bounding box.
- **Spatial & Measurement Tools**:
  - Distance and area measurement tool on the map.
  - Live coordinate readout (`Lat`, `Lng`, `Zoom`) in the status bar.
  - Export current map view as PNG.
- **Shareable Permalinks (URL State)**:
  - Sync `lat`, `lng`, `zoom`, `basemap`, and `activeLayers` to URL query parameters.

---

## 6. Security, Anti-Scraping & Traffic Scaling (Zero-Credit-Card Stack)

- **Range-Only PMTiles Proxy (`/api/tiles/[layer]`)**: Proxy tile requests through Vercel Serverless Functions allowing only HTTP `Range` requests, hiding raw Hugging Face URLs, and enforcing `Origin`/`Referer` checks.
- **Edge Bot & Scraper Protection**: Maintain `middleware.ts`, `robots.txt`, and strict CSP/security headers (`vercel.json`).
- **Persistent Real-Time Traffic & Rate Limiting**: Connect `/api/stats` to **Upstash Redis** (free tier) for live visitor counts and per-IP rate limiting.
