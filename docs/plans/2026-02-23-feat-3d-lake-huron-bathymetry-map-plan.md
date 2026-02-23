---
title: "feat: 3D Lake Huron Bathymetry Map"
type: feat
status: completed
date: 2026-02-23
---

# feat: 3D Lake Huron Bathymetry Map

## Overview

Interactive 3D bathymetry visualization of Lake Huron focused on the Les Cheneaux Islands. Uses a displacement-mapped plane with shader-based contour lines, rendered via react-three-fiber. NOAA NCEI Great Lakes data processed offline with GDAL into a PNG heightmap.

MVP proof of concept. Ship it ugly, ship it fast.

## Problem Statement / Motivation

No accessible, interactive 3D view of Lake Huron's underwater topography exists for casual exploration. The Les Cheneaux archipelago is particularly interesting bathymetrically but hard to visualize from flat charts.

## Proposed Solution

**Displacement map on a PlaneGeometry + shader-based contour lines.**

Core loop:
1. NOAA GeoTIFF → GDAL → PNG heightmap (offline, once)
2. Heightmap loads as Three.js texture → displaces a high-segment PlaneGeometry downward (bathymetry = negative displacement)
3. Custom ShaderMaterial renders contour lines via `fract()`/`smoothstep()` in the fragment shader — no GeoJSON, no extra geometry
4. `<OrbitControls>` for click-drag rotation/zoom
5. Camera defaults to a viewpoint centered on Les Cheneaux Islands

This is the exact architecture validated by the Mars altimeter project (see `mars-altimeter-data/docs/plans/`), adapted from sphere → flat plane (simpler — no spherical coordinate transforms).

### Why this approach over alternatives

| Considered | Rejected because |
|---|---|
| CesiumJS | 4MB bundle, enterprise complexity, overkill for one lake |
| Deck.gl TerrainLayer | GeoTIFF support experimental, tile-server assumptions |
| MapLibre/Mapbox 3D terrain | Limited rotation (2.5D not true 3D), API key costs |
| d3-contour in-browser | Extra pipeline complexity; shader contours are simpler for MVP |
| Pre-baked contour texture | Fixed resolution, less dynamic, separate GDAL step |

## Technical Approach

### Phase 1: Data Acquisition & Processing

**Goal:** Get a usable PNG heightmap from NOAA data.

- [x] Install GDAL (`brew install gdal`)
- [x] Download Lake Huron bathymetry GeoTIFF from [NOAA NCEI](https://www.ngdc.noaa.gov/mgg/greatlakes/huron/data/geotiff/)
- [x] Inspect with `gdalinfo -mm` to get elevation range and CRS
- [x] Clip to Les Cheneaux bounding box + surrounding water:
  ```
  West: -84.55, East: -84.15
  South: 45.88, North: 46.05
  ```
- [x] Convert to 1024x497 PNG heightmap (actual aspect ratio):
  ```bash
  gdalwarp -te -84.55 45.88 -84.15 46.05 source.tif clipped.tif
  gdal_translate -of PNG -ot UInt16 -scale <min> <max> 0 65535 \
    -outsize 1024 1024 clipped.tif public/heightmap.png
  ```
- [x] Verify heightmap visually (should see island outlines as lighter areas)

**Data notes:**
- NOAA Lake Huron grid is ~3-arc-second (~90m) resolution, nearshore 200-600m tracklines
- Data from 1999 survey (DOI: 10.7289/V5G15XS5) — fine for PoC
- Les Cheneaux center: 45.9557 N, -84.3215 W
- 8-bit vs 16-bit: use 16-bit (UInt16) for better depth precision. Lake Huron max depth ~229m; 8-bit gives <1m per level which is marginal

### Phase 2: Project Scaffold

- [x] `npm create vite@latest . -- --template react-ts`
- [x] Install deps:
  ```
  npm i three @react-three/fiber @react-three/drei
  npm i -D @types/three
  ```
- [x] Pin Node LTS in `.node-version`
- [x] Create `.env.example` (empty for now — no API keys needed)
- [x] Gitignore `.env`, `node_modules/`, `dist/`
- [x] Verify `npm run dev` works

### Phase 3: Core 3D Scene

**Files:**

```
src/
  App.tsx                    -- Canvas + lighting + controls
  components/
    BathymetryTerrain.tsx    -- PlaneGeometry + ShaderMaterial
  shaders/
    bathymetry.vert.glsl     -- vertex displacement from heightmap
    bathymetry.frag.glsl     -- contour lines + depth coloring
public/
  heightmap.png              -- pre-processed NOAA data
```

**`BathymetryTerrain.tsx`** — the whole show:
- Load `heightmap.png` as a Three.js texture via `useLoader(TextureLoader, ...)`
- `<planeGeometry args={[width, height, 512, 512]}/>` — high segment count for smooth displacement
- Custom `<shaderMaterial>` with uniforms:
  - `heightmap`: the texture
  - `displacementScale`: controls vertical exaggeration (tune for visual impact)
  - `contourInterval`: meters between contour lines
  - `contourWidth`: line thickness
  - `deepColor` / `shallowColor`: depth gradient endpoints
  - `contourColor`: line color
- Vertex shader: sample heightmap, displace vertex Y position
- Fragment shader: `fract(elevation / interval)` + `smoothstep()` for anti-aliased contour lines, depth-based color gradient

**`App.tsx`:**
- `<Canvas camera={{ position: [0, 5, 8], fov: 60 }}>` — angled view looking down at terrain
- `<OrbitControls>` — click-drag rotate, scroll zoom, touch support
- `<ambientLight>` + `<directionalLight>` for depth shading
- Optional: dark background (`<color attach="background" args={['#0a0a1a']} />`)

**Key shader logic (fragment):**
```glsl
// Contour lines
float f = abs(fract(vElevation / uContourInterval) - 0.5);
float line = 1.0 - smoothstep(0.0, uContourWidth, f);

// Major contours every 5th line (thicker)
float fMajor = abs(fract(vElevation / (uContourInterval * 5.0)) - 0.5);
float majorLine = 1.0 - smoothstep(0.0, uContourWidth * 2.0, fMajor);
line = max(line, majorLine);

// Depth gradient
vec3 base = mix(uShallowColor, uDeepColor, clamp(-vElevation / maxDepth, 0.0, 1.0));
vec3 final = mix(base, uContourColor, line * 0.7);
```

### Phase 4: Visual Polish (MVP-grade)

- [x] Tune displacement scale for pleasing vertical exaggeration
- [x] Adjust contour interval (try 2m, 5m, 10m) for visual density
- [x] Color palette: dark navy bg, cyan-to-deep-blue depth gradient, white/light-blue contour lines
- [x] Camera default position centered on Les Cheneaux
- [x] Basic HTML overlay: title text, maybe depth legend
- [x] Responsive canvas sizing

### Phase 5: Deploy

- [x] `public/_redirects` with `/* /index.html 200`
- [x] `npm run build` — verify clean build
- [x] `netlify deploy --create-site lake-huron-bathymetry --dir=dist --prod`
- [x] Verify live site works
- [x] Report URL: https://lake-huron-bathymetry.netlify.app

## Acceptance Criteria

- [ ] 3D terrain mesh visible, clearly showing underwater topography
- [ ] Contour lines rendered at regular depth intervals
- [ ] Les Cheneaux Islands clearly identifiable (islands = raised areas near water surface)
- [ ] Click-drag rotates the view
- [ ] Scroll zooms in/out
- [ ] Deployed and accessible at a public URL
- [ ] Loads in <5s on broadband (heightmap PNG should be <500KB)

## Dependencies & Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| NOAA data too coarse near Les Cheneaux — islands look blobby | Medium | Try higher-res extract first; supplement with USGS elevation for above-water if needed |
| GDAL installation issues | Low | `brew install gdal` is well-tested on macOS |
| Shader contour lines look bad at extreme zoom | Low | Tune `contourWidth` dynamically based on camera distance, or accept for MVP |
| Heightmap 16-bit PNG loading in Three.js | Low-Medium | Three.js `TextureLoader` handles 16-bit PNG; if issues, fall back to 8-bit or use `DataTexture` with raw float array |

## References & Research

### Internal
- Mars altimeter project: `/Users/john/Dev/mars-altimeter-data/docs/plans/2026-02-23-feat-3d-mars-contour-globe-plan.md` — near-identical architecture on a sphere
- Greenfield React/Netlify pitfalls: `/Users/john/Dev/drug-interactions/docs/solutions/integration-issues/greenfield-react-netlify-claude-poc-pitfalls.md`

### External
- [NOAA NCEI Great Lakes Bathymetry](https://www.ncei.noaa.gov/products/great-lakes-bathymetry)
- [NOAA Lake Huron Data](https://www.ngdc.noaa.gov/mgg/greatlakes/huron/)
- [R3F Displacement Map Tutorial](https://sbcode.net/react-three-fiber/displacement-map/)
- [Three.js Isoline Shaders](https://discourse.threejs.org/t/drawing-isolines-using-shaders/54382)
- [GDAL Heightmap Conversion](https://johnflower.org/tutorial/heightmap-conversion-gdal)
- [Contours.org.uk Loch Ness 3D](http://contours.org.uk/bathymetry/ness/3d/) — Three.js reference implementation
