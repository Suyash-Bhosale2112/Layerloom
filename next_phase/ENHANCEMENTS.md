# Next Phase Enhancements (v2.0+) — India Geospatial Data Explorer (LayerLoom)

**Vision:** A 100% free, open-source, verified geospatial data gathering, visualization, and conversion portal for India—built on open data (Overture Maps, OpenStreetMap, ISRO/Bhuvan, Esri Wayback, LGD/Census boundaries) with zero commercial paywalls.

---

## 1. Boundary Filter Sidebar (Visualization & Restricted Downloads)

### 1.1 Cascading Administrative Boundary Sidebar
Add a dedicated **Boundary Filter Sidebar** using verified India administrative boundaries (**State → District → Sub-District / Tehsil**):
- **Cascading Selection**: Selecting a State populates its Districts; selecting a District populates its Sub-Districts/Tehsils.
- **Synchronized Map Filtering**:
  - Automatically `flyTo` / `fitBounds` to the selected State, District, or Tehsil boundary.
  - Highlight the active boundary polygon and filter/clip active vector layers to that boundary for clean, focused visualization.
  - Include a quick "Reset to All India" button.

### 1.2 District & Tehsil-Restricted Multi-Format Downloads
Enable real multi-format downloads in `LayerDetailDrawer.tsx`, **restricted to District or Sub-District/Tehsil level** (no full-India bulk downloads, keeping exports fast and free-tier friendly):
- **Supported Export Formats**:
  - **GeoJSON (`.geojson`)**
  - **Shapefile (`.zip`)**
  - **KML (`.kml`)**
  - **GeoParquet (`.parquet`)**
  - **CSV (`.csv` with WKT / Lat-Lng)**
- **Download Flow**:
  - Require the user to select a **District** or **Tehsil/Sub-District** (from the sidebar or inside the Download tab) before enabling the download button.
  - Clip/filter features to the selected boundary and generate the chosen format client-side (for vector tiles/GeoJSON) or via a lightweight free-tier worker.

---

## 2. Universal Vector Format Converter & Real-Time Visualizer

Add a new **Format Converter** tab/section allowing users to convert between any vector geospatial formats and preview them live on the map:
- **All-to-All Vector Conversion**:
  - **Inputs & Outputs**: Shapefile (`.zip`), GeoJSON (`.geojson`/`.json`), KML / KMZ, GPX, FlatGeobuf (`.fgb`), GeoParquet (`.parquet`), TopoJSON, and CSV (Lat/Lng or WKT).
  - **Client-Side First**: Use browser-based libraries (`shpjs`, `@mapbox/togeojson`, `tokml`, `geoparquet`/`duckdb-wasm`, `wellknown`) so conversions happen instantly without server costs.
- **Real-Time Map Visualizer**:
  - Immediately render uploaded/converted files on **MapLibre GL** over free open-source basemaps (OpenStreetMap, Carto Positron/Dark, Esri World Imagery).
  - Auto-zoom to the uploaded layer's bounding box, inspect feature attributes on click/hover, and download the converted output in one click.

---

## 3. Latest High-Resolution Satellite Imagery (Esri Wayback)

Add a dedicated **Latest High-Res Imagery** tab/section powered by **Esri World Imagery Wayback**:
- **Tile & Metadata Source**:
  - Integrate Esri Wayback tile endpoints (e.g., `https://wayback-b.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tilemap/13534/18/117904/185037` and standard Wayback XYZ tile URLs).
- **Features**:
  - **Latest & Historical Snapshots**: Allow users to switch between the latest available high-resolution capture and previous Wayback release dates.
  - **Split-Screen / Swipe Comparison**: Compare two imagery dates side-by-side or overlay vector layers (roads, buildings, boundaries) directly on top of high-res imagery.
  - **Capture Date & Resolution Readout**: Display the imagery release date and zoom level metadata for verified data gathering.

---

## 4. Open-Source Data Gathering & Spatial Tools

- **Unified Search & Geocoding**:
  - Search by State, District, Tehsil/Sub-District, Village, or Overture Place name using open geocoders (Nominatim / Photon / local index).
- **Measurement & Inspection Tools**:
  - Distance and area measurement tool on the map.
  - Live coordinate readout (`Lat`, `Lng`, `Zoom`) and copyable coordinates.
  - Export current map view as PNG.
- **Shareable Permalinks**:
  - Sync `lat`, `lng`, `zoom`, `basemap`, `activeLayers`, and selected boundary to URL query parameters.

---

## 5. Free & Open-Source Infrastructure

- **Zero-Cost Hosting & Data**:
  - Host PMTiles and open datasets on **Hugging Face Datasets** / **GitHub Releases** / **Cloudflare R2 (free tier)**.
  - Keep all tile proxying, rate limiting, and bot protection on free-tier serverless functions.
