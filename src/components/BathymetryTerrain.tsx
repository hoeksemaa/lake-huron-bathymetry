import { useRef, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import vertexShader from '../shaders/bathymetry.vert.glsl?raw'
import fragmentShader from '../shaders/bathymetry.frag.glsl?raw'

// Real data from NOAA NCEI clipped GeoTIFF
// gdalinfo: Min=-61.517, Max=81.974
// GDAL scale: -61.517..81.974 → 0..255
// So pixel 0 = -61.517m, pixel 255 = 81.974m
const ELEVATION_MIN = -61.517
const ELEVATION_RANGE = 81.974 - ELEVATION_MIN // 143.491
const MAX_DEPTH = 61.517

export default function BathymetryTerrain() {
  const meshRef = useRef<THREE.Mesh>(null)

  const heightmap = useLoader(THREE.TextureLoader, '/heightmap.png')

  const uniforms = useMemo(() => ({
    heightmap: { value: heightmap },
    displacementScale: { value: 3.0 },
    elevationMin: { value: ELEVATION_MIN },
    elevationRange: { value: ELEVATION_RANGE },
    contourInterval: { value: 5.0 },
    contourWidth: { value: 0.06 },
    majorContourEvery: { value: 5.0 },
    deepColor: { value: new THREE.Color(0x061022) },
    shallowColor: { value: new THREE.Color(0x1a5a7e) },
    contourColor: { value: new THREE.Color(0x7ec8e3) },
    landColor: { value: new THREE.Color(0x1a2e1a) },
    maxDepth: { value: MAX_DEPTH },
  }), [heightmap])

  // Bounding box: W -84.50, E -84.15, S 45.88, N 46.05
  // Lon range: 0.35°, Lat range: 0.17°
  // At lat 45.96°: 1° lon ≈ cos(45.96° × π/180) × 111.32km ≈ 77.4km
  // 1° lat ≈ 111.32km
  // Real width: 0.35 × 77.4 = 27.1km
  // Real height: 0.17 × 111.32 = 18.9km
  // Aspect ratio: 27.1 / 18.9 ≈ 1.43
  const width = 10
  const height = width / 1.43

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, height, 512, 512]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
