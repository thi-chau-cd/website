// The page that scripts/render-icons.mjs photographs.
import { Environment, Lightformer } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { useStore } from '../lib/store'
import { Character } from '../components/scene/Character'
import { ICONS } from '../components/scene/icons'
import { PODIUM, WIDE } from '../components/scene/items'

function App() {
  const [name, setName] = useState('')
  Object.assign(window, { names: Object.keys(ICONS), show: (n: string) => { setName(n); if (n.startsWith('thi-')) useStore.getState().play(n.startsWith('thi-wave') ? 'wave' : 'checklist') } })
  const thi = name.startsWith('thi-')
  return (
    <Canvas key={thi ? name : 'icon'} shadows="percentage" dpr={2} style={{ width: 480, height: 480 }}
      camera={{ fov: 20, position: thi ? [0, 2.05, 11.4] : [0, 1.2, 7.4], near: 1, far: 40 }}
      onCreated={({ camera }) => camera.lookAt(0, thi ? 1.8 : 0, 0)}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92 }}>
      <hemisphereLight args={['#ffffff', '#fbe6e4', 1]} />
      <directionalLight position={[-3, 5, 6]} intensity={2.2} color="#fffdf8" castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.02} shadow-radius={5}
        shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={4} shadow-camera-bottom={-3} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#dcdfe2']} />
        <Lightformer intensity={3} position={[0, 6, 3]} rotation-x={-Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer intensity={2} position={[-7, 2, 3]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
      </Environment>
      {thi ? <group position={[0, -PODIUM.h, 0]}><Character layout={{ ...WIDE, podium: [0, 0], stand: { ...WIDE.stand, checklist: [0, 0, 0] } }} still /></group> : ICONS[name]}
    </Canvas>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
