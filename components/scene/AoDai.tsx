'use client'
import { useMemo } from 'react'
import * as THREE from 'three'
import { SKIN } from './head'
import { Ball, Cyl, Lathe, Torus, Tube, type V3 } from './kit'

/* The Tết outfit: a red áo dài with yellow apricot blossom, over cream silk trousers. */
export const RED = '#d3273e'
const GOLD = '#f0b93a', SILK = '#fff1c4'

const BODY: [number, number][] = [[0.264, -0.06], [0.262, 0], [0.254, 0.1], [0.252, 0.18], [0.272, 0.3], [0.268, 0.44], [0.222, 0.57], [0.128, 0.645]]
const curve = new THREE.SplineCurve(BODY.map(([x, y]) => new THREE.Vector2(x, y)))
export const bodyOutline = curve.getPoints(40)
export const bodyRadius = (y: number) => {
  const i = Math.max(bodyOutline.findIndex((p) => p.y >= y), 1), a = bodyOutline[i - 1], b = bodyOutline[i]
  return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)
}
/** A point resting on the front of the bodice. */
export const onAoDai = (x: number, y: number, out = 0.012): V3 => [x, y, 0.82 * Math.sqrt(bodyRadius(y) ** 2 - x * x) + out]

function blossom(g: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number, squeeze = 1) {
  g.save()
  g.translate(x, y); g.scale(squeeze, 1); g.rotate(turn)
  for (let i = 0; i < 5; i++) {
    g.rotate((Math.PI * 2) / 5)
    g.fillStyle = i % 2 ? '#ffd54f' : '#ffdf73'
    g.beginPath(); g.ellipse(0, -r * 0.56, r * 0.4, r * 0.48, 0, 0, 7); g.fill()
  }
  g.fillStyle = '#e8862e'
  g.beginPath(); g.arc(0, 0, r * 0.2, 0, 7); g.fill()
  for (let i = 0; i < 5; i++) { g.rotate((Math.PI * 2) / 5); g.beginPath(); g.arc(0, -r * 0.36, r * 0.06, 0, 7); g.fill() }
  g.restore()
}
function cloth(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = RED; g.fillRect(0, 0, w, h)
  draw(g)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** A blossoming branch climbing from the hem. */
const panelCloth = () => cloth(768, 768, (g) => {
  g.strokeStyle = '#7c3a22'; g.lineCap = 'round'
  const twig = (w: number, ...p: number[]) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke() }
  twig(13, 250, 768, 300, 600, 420, 500); twig(9, 420, 500, 500, 420, 470, 300); twig(8, 315, 612, 250, 520, 285, 420); twig(7, 420, 500, 520, 500, 560, 580)
  for (const [x, y, r, a] of [[300, 660, 58, 0.2], [420, 500, 66, 0.9], [285, 425, 46, 0.4], [475, 390, 48, 1.3], [560, 590, 54, 0.6], [470, 290, 36, 0.1], [430, 650, 40, 1], [250, 540, 34, 0.7], [380, 330, 24, 0.3], [520, 480, 28, 0.2]]) blossom(g, x, y, r, a)
  g.fillStyle = GOLD; g.fillRect(0, 744, 768, 24)
})
const bodyCloth = () => cloth(1536, 512, (g) => {
  // The seam of the lathe is at the front, so the pattern is laid out from there both ways.
  for (const [x, y, r, a] of [[130, 330, 34, 0.3], [70, 420, 26, 1], [1420, 390, 30, 0.6], [1330, 270, 26, 0.2], [250, 420, 26, 0.8], [330, 250, 28, 0], [520, 360, 30, 0.5], [700, 230, 28, 1.1], [820, 400, 30, 0.4], [1000, 280, 28, 0.9], [1180, 400, 28, 0.1]]) blossom(g, x, y, r, a, 0.95)
})

export function AoDaiTop() {
  const { map, body } = useMemo(() => ({ map: bodyCloth(), body: new THREE.LatheGeometry(bodyOutline, 72) }), [])
  // The buttoned opening runs from the collar round to her right side.
  const seam = useMemo(() => [[-0.01, 0.635], [-0.06, 0.585], [-0.13, 0.52], [-0.2, 0.42], [-0.24, 0.32]].map(([x, y]) => onAoDai(x, y, 0.004)), [])
  return (
    <>
      <mesh geometry={body} scale={[1, 1, 0.82]} castShadow receiveShadow><meshStandardMaterial map={map} roughness={0.55} side={THREE.DoubleSide} /></mesh>
      <Tube rad={0.0055} c={GOLD} r={0.4} pts={seam} />
      {seam.slice(1, 4).map((p, i) => <Ball key={i} s={0.0125} position={p} c={GOLD} r={0.35} />)}
      {/* The high standing collar */}
      <Cyl a={[0.121, 0.13, 0.1]} open position={[0, 0.685, 0]} c={RED} r={0.55} side={THREE.DoubleSide} />
      <Torus a={[0.121, 0.0075]} position={[0, 0.735, 0]} rotation={[Math.PI / 2, 0, 0]} c={GOLD} r={0.4} />
    </>
  )
}
/** Sleeve end, a little wider at the wrist. */
export function AoDaiCuff() {
  return (
    <group position={[0, -0.245, 0]}>
      <Cyl a={[0.084, 0.1, 0.13]} open c={RED} r={0.55} side={THREE.DoubleSide} />
      <Torus a={[0.1, 0.007]} position={[0, -0.065, 0]} rotation={[Math.PI / 2, 0, 0]} c={GOLD} r={0.4} />
      <Cyl a={[0.045, 0.045, 0.16]} position={[0, -0.02, 0]} c={SKIN} />
    </group>
  )
}
export function AoDaiLeg({ s }: { s: number }) {
  return (
    <group>
      <Lathe c={SILK} r={0.6} side={THREE.DoubleSide} pts={[[0.146, -0.545], [0.14, -0.45], [0.128, -0.25], [0.13, -0.04], [0.115, 0.05], [0.001, 0.07]]} />
      <group position={[s * 0.012, -0.6, 0.03]} rotation={[0, s * 0.2, 0]}>
        <Cyl a={[0.062, 0.062, 0.12]} position={[0, 0.09, -0.03]} c={SKIN} />
        <Cyl a={[0.075, 0.078, 0.024]} position={[0, 0.012, 0.025]} scale={[1, 1, 1.75]} c={GOLD} r={0.5} />
        <Ball s={[0.073, 0.05, 0.13]} position={[0, 0.034, 0.03]} c={RED} r={0.45} />
        <Ball s={0.018} position={[0, 0.077, 0.095]} c={GOLD} r={0.35} />
      </group>
    </group>
  )
}

/* The two long panels, open at the sides from the waist. */
const F = { U: 32, V: 24, len: 0.525 }
export function panels() {
  return [1, -1].map((side) => {
    const { U, V } = F, uv: number[] = [], idx: number[] = []
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      uv.push(i / U, 1 - j / V)
      if (i < U && j < V) { const c = j * (U + 1) + i; idx.push(c, c + U + 1, c + 1, c + 1, c + U + 1, c + U + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((V + 1) * (U + 1) * 3), 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    hang(g, side, 0, 0)
    return { side, g }
  })
}
/** `bend` is how far forward this panel is carried by her legs; `sit` flattens it when both legs are up. */
export function hang(g: THREE.BufferGeometry, side: number, bend: number, sit: number) {
  const { U, V, len } = F, p = g.attributes.position
  let y = 0.04, z = 0
  for (let j = 0; j <= V; j++) {
    const v = j / V, a = bend * (1.12 - 0.12 * sit) * THREE.MathUtils.smoothstep(v, -0.12, 0.2)
    if (j > 0) { y -= Math.cos(a) * (len / V); z += Math.sin(a) * (len / V) }
    const r = 0.253 + 0.082 * v, depth = THREE.MathUtils.lerp(0.84, 0.56, sit * THREE.MathUtils.smoothstep(v, 0.05, 0.4))
    const half = THREE.MathUtils.degToRad(92 - 24 * THREE.MathUtils.smoothstep(v, 0.12, 0.6))
    for (let i = 0; i <= U; i++) {
      const t = ((i / U) * 2 - 1) * half, rr = r * (1 + 0.03 * v * Math.cos(t * 7))
      const n = side * Math.cos(t) * rr * depth
      p.setXYZ(j * (U + 1) + i, side * Math.sin(t) * rr, y + Math.sin(a) * n, z + Math.cos(a) * n)
    }
  }
  p.needsUpdate = true
  g.computeVertexNormals()
  g.computeBoundingSphere()
}
export function Panels({ list }: { list: ReturnType<typeof panels> }) {
  const map = useMemo(panelCloth, [])
  return <>{list.map(({ g, side }) => <mesh key={side} geometry={g} castShadow receiveShadow><meshStandardMaterial map={map} roughness={0.55} side={THREE.DoubleSide} /></mesh>)}</>
}
