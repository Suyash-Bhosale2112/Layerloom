# Next Phase Enhancements (v2.0+)

Version 1.0 establishes the core **India Geospatial Data Explorer (LayerLoom)** with a React + Vite + MapLibre GL + PMTiles frontend and PMTiles layers hosted on Hugging Face.

This document outlines the planned enhancements for **Phase 2 (v2.0)** and beyond as additional layers are extracted, converted to PMTiles, and uploaded to Hugging Face.

---

## 1. Data & Layer Pipeline Enhancements
- **Complete Layer Ingestion**: Finish extracting, cleaning, and converting remaining India geospatial datasets (administrative boundaries, roads, railways, rivers/waterbodies, land use, elevation/contours, census/demographics, POIs) into `.pmtiles` and uploading them to Hugging Face.
- **Automated Admin Layer Pipeline (GitHub Actions)**:
  - Admin uploads raw `.geojson`/`.gpkg`/`.shp`/`.pmtiles` files to a designated repo folder or release.
  - GitHub Actions automatically runs `tippecanoe`, uploads the generated `.pmtiles` to Hugging Face Datasets, and updates `layers.json` without requiring a manual frontend redeploy.
- **Automated Layer Registry (`layers.json`)**: Move hardcoded layer configs into a versioned JSON manifest (hosted in the repo or Hugging Face) so new PMTiles layers can be added without modifying frontend code.
- **Tile & Attribute Optimization**:
  - Use `tippecanoe` flags (`--drop-densest-as-needed`, `--coalesce-densest-as-needed`, `--simplification`) to keep zoom-level tile sizes fast.
  - Strip unused attribute columns during conversion to minimize `.pmtiles` file size and browser memory usage.

## 2. Map & UI/UX Enhancements
- **Layer Manager & Styling Controls**:
  - Grouping/categorization of layers (e.g., *Administrative*, *Transport*, *Hydrology*, *Environment*).
  - Per-layer opacity slider, color/theme customization, and drag-and-drop z-index reordering.
  - Dynamic legend generation based on active layers.
- **Interactive Feature Inspector**:
  - Click or hover on any vector feature to view a clean, formatted popup or side-panel attribute table.
  - Highlight selected features on the map.
- **Search & Geocoding**:
  - Search by State, District, Taluka/Tehsil, or City/Village name and smoothly fly-to (`map.flyTo`) the bounding box. and enableling downlaoding based by State, District, Taluka/Tehsil, or City/Village name and smoothly  (in fact we display two options at time of downlaoding complete download or filterwise download ) 
  - Optional integration with free geocoding APIs (e.g., Nominatim / OpenStreetMap) or an indexed local/PMTiles search index.
- **Spatial & Measurement Tools**:
  - Distance and area measurement tool on the map.
  - Bounding-box / coordinate readout (Lat, Lng, Zoom) in the status bar.
  - Export current view as PNG or download visible/selected feature metadata as GeoJSON/CSV.

## 3. Sharing, Performance & Reliability
- **Shareable Permalinks (URL State)**:
  - Sync map center (`lat`, `lng`), `zoom`, `bearing`, `pitch`, and active layer IDs to URL query parameters so users can share exact map views.
- **Basemap Switcher**:
  - Toggle between Light, Dark, Satellite, and Terrain basemaps.
- **Error Handling & Loading States**:
  - Graceful fallback UI if a Hugging Face PMTiles URL is temporarily slow or unreachable, plus per-layer loading indicators.
- **Mobile & Responsive Layout**:
  - Collapsible drawer/bottom-sheet for layer controls and feature details on mobile screens.

## 4. Security, Anti-Scraping & Traffic Scaling (Zero-Credit-Card Stack)
- **Range-Only PMTiles Proxy (`/api/tiles/[layer]`)**:
  - Keep `.pmtiles` hosted on Hugging Face Datasets (free, unlimited storage, no credit card).
  - Proxy tile requests through a Vercel Serverless Function that **only allows HTTP `Range` requests** (blocking full-file bulk downloads), **hides raw Hugging Face URLs** from the client, and **enforces `Origin` / `Referer` checks** so only Layerloom can stream tiles.
- **Edge Bot & Scraper Protection**:
  - Maintain Vercel Edge Middleware (`middleware.ts`), `robots.txt`, and strict CSP/security headers (`vercel.json`) to block automated scrapers (`curl`, `wget`, `scrapy`, AI bots).
- **Persistent Real-Time Traffic & Rate Limiting**:
  - Connect `/api/stats` to **Upstash Redis** (free tier, no credit card) for accurate live visitor counts, total unique visitors, and per-IP rate limiting during LinkedIn traffic spikes.

## 5. Additional High-Impact Updates (v2.1+)
- **Layer Comparison (Split-Screen Swipe)**: Side-by-side slider to compare two layers (e.g., 2011 vs. 2024 boundaries or land use vs. waterbodies).
- **Multi-Layer Legend & Style Presets**: Auto-generated color legends and quick thematic presets (e.g., *Flood Risk*, *Transport Network*, *Admin Hierarchy*).
- **Dataset Metadata & Citation Modal**: One-click copy for dataset attribution, source vintage, and citation for researchers/students.
- **Keyboard Shortcuts & Quick Tour**: `?` shortcut modal and a 3-step onboarding tooltip for first-time visitors from LinkedIn.
