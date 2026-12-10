# QA Test Report — LayerLoom (India Geospatial Data Explorer v2.0)

**Test Date:** 2026-12-09  
**Build Check:** `tsc -b && vite build` — **PASSED** (0 TypeScript errors, all chunks built cleanly)

---

## 1. Navigation & Header Tabs
| Item | Status | Notes |
| :--- | :--- | :--- |
| **Explore** tab | PASS | Opens the India Geospatial Data Catalog and MapView. |
| **Converter** tab | PASS | Lazy-loads `FormatConverterView` with no blocking on initial load. |
| **High-Res Imagery** tab | PASS | Lazy-loads `WaybackImageryView` with Esri Wayback tile stream. |

---

## 2. Boundary Filter Sidebar & Restricted Downloads (`MapView` + `LayerDetailDrawer`)
| Item | Status | Notes |
| :--- | :--- | :--- |
| **UI Layout (No Overlap)** | PASS | Moved `BoundaryFilterSidebar` inside the `Layer manager` panel so it no longer overlaps the layer list. |
| **All 36 States & UTs** | PASS | `indiaBoundaries.ts` now includes all 36 Indian States & Union Territories with bounding boxes, Districts, and Sub-Districts/Tehsils. |
| **Map `fitBounds` & Boundary Highlight** | PASS | Selecting any State, District, or Tehsil smoothly zooms to its bounding box and draws a dashed cyan highlight polygon. |
| **Full-India Download Restriction** | PASS | Download buttons remain disabled with an amber notice until a **District** or **Tehsil** is selected. |
| **District / Tehsil Export** | PASS | Once a District or Tehsil is selected, clicking `GeoJSON`, `KML`, `CSV`, or `GPX` triggers an immediate browser download. |

---

## 3. Universal Vector Format Converter & Real-Time Visualizer (`FormatConverterView`)
| Item | Status | Notes |
| :--- | :--- | :--- |
| **Shapefile (`.zip`) Import & Export** | PASS | Added `shpjs` for reading `.zip` Shapefiles and `@mapbox/shp-write` for exporting `.zip` Shapefiles. |
| **All Vector Formats** | PASS | Supports **Shapefile (`.zip`), GeoJSON, KML, GPX, CSV (lat/lng), and TopoJSON** for both input and output. |
| **Real-Time MapLibre GL Preview** | PASS | Renders points, lines, and polygons immediately and auto-fits bounds over Carto Dark, Carto Light, OSM, and Esri Satellite. |

---

## 4. Latest High-Resolution Satellite Imagery (`WaybackImageryView`)
| Item | Status | Notes |
| :--- | :--- | :--- |
| **Search by Location (India)** | PASS | Added free OpenStreetMap Nominatim search (`countrycodes=in`) to search any village, city, or landmark and `flyTo` it. |
| **Boundary Filter Integration** | PASS | Added the same `BoundaryFilterSidebar` (State → District → Tehsil) to jump directly to administrative boundaries on high-res imagery. |
| **Esri Wayback Tile Stream & Tilemap** | PASS | Loads high-resolution Esri World Imagery Wayback tiles and verifies `wayback-b.maptiles.arcgis.com` tilemap endpoint. |
