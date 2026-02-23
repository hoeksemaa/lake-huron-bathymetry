import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Suspense } from 'react'
import BathymetryTerrain from './components/BathymetryTerrain'

function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshStandardMaterial color="#1a4a6e" wireframe />
    </mesh>
  )
}

export default function App() {
  return (
    <>
      <Canvas
        camera={{ position: [0, 7, 6], fov: 45 }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 2]}
      >
        <color attach="background" args={['#060614']} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 8, 3]} intensity={0.5} />
        <directionalLight position={[-3, 6, -2]} intensity={0.2} />
        <Suspense fallback={<LoadingFallback />}>
          <BathymetryTerrain />
        </Suspense>
        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={2}
          maxDistance={18}
          maxPolarAngle={Math.PI / 2.05}
          target={[0, 0, 0]}
        />
      </Canvas>

      {/* Title overlay */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: '24px 28px',
        pointerEvents: 'none',
        userSelect: 'none',
      }}>
        <h1 style={{
          fontSize: 16,
          fontWeight: 500,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: '#7ec8e3',
          fontFamily: "'SF Mono', 'JetBrains Mono', 'Fira Code', monospace",
          margin: 0,
        }}>
          Lake Huron
        </h1>
        <p style={{
          fontSize: 10,
          letterSpacing: 1.5,
          color: '#7ec8e3',
          opacity: 0.5,
          fontFamily: "'SF Mono', 'JetBrains Mono', 'Fira Code', monospace",
          marginTop: 4,
          textTransform: 'uppercase',
        }}>
          Les Cheneaux Islands &middot; Bathymetry
        </p>
      </div>

      {/* Depth legend */}
      <div style={{
        position: 'absolute',
        bottom: 24,
        right: 28,
        pointerEvents: 'none',
        userSelect: 'none',
        fontFamily: "'SF Mono', 'JetBrains Mono', monospace",
        fontSize: 9,
        color: '#7ec8e3',
        opacity: 0.5,
        letterSpacing: 1,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>0m</span>
          <div style={{
            width: 80,
            height: 4,
            borderRadius: 2,
            background: 'linear-gradient(to right, #1a5a7e, #061022)',
          }} />
          <span>−62m</span>
        </div>
        <div style={{ marginTop: 6, textAlign: 'right' }}>
          NOAA NCEI · 3 arc-sec
        </div>
      </div>
    </>
  )
}
