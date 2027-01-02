import * as THREE from 'three'
import type { Drive, Pose } from './Character'
import type { V3 } from './kit'

/* The story of the clip as a function of time: same second, same picture. */
export const YEARS = [
  { name: '2024', x: 0, top: 0, w: 1.8, c: '#4f9fd6', at: 0 },
  { name: '2025', x: 3.6, top: 0.45, w: 1.8, c: '#eaa93a', at: 2.5 },
  { name: '2026', x: 7.2, top: 0.9, w: 1.8, c: '#4fb89f', at: 5 },
  { name: '2027', x: 11.95, top: 1.9, w: 2.7, c: '#9c7be3', at: 16.2 },
]
export const CATCH = 8.5, LENGTH = 19
const HIP = 0.6
const last = YEARS[3], EDGE = last.x - last.w / 2
/** Where her left and right hands hold the ledge. */
const GRIP_L: V3 = [EDGE + 0.1, last.top + 0.06, -0.28], GRIP_R: V3 = [EDGE + 0.1, last.top + 0.06, 0.36]

const { smoothstep, lerp } = THREE.MathUtils
type Key = [time: number, value: number]
/** Eases from one key to the next. */
function at(t: number, keys: Key[]) {
  const i = keys.findIndex(([k]) => k > t)
  if (i === 0) return keys[0][1]
  if (i < 0) return keys[keys.length - 1][1]
  const [t0, a] = keys[i - 1], [t1, b] = keys[i]
  return lerp(a, b, smoothstep(t, t0, t1))
}
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI))

/* Jumps: take-off and landing time, from, to, height of the arc */
type Jump = { a: number; b: number; from: [number, number]; to: [number, number]; h: number }
const stand = (i: number): [number, number] => [YEARS[i].x, YEARS[i].top + HIP]
/** Hips while she hangs by one hand, swinging like a pendulum. */
function hang(t: number) {
  const s = Math.max(t - CATCH, 0)
  const a = -0.08 - 0.3 * Math.exp(-0.75 * s) * Math.cos(4.3 * s) + 0.045 * Math.sin(3.1 * s) * Math.min(s, 1)
  const x = -0.6, y = -1.78
  return { x: GRIP_L[0] + x * Math.cos(a) - y * Math.sin(a), y: GRIP_L[1] + x * Math.sin(a) + y * Math.cos(a), a }
}
const first = hang(CATCH)
const JUMPS: Jump[] = [
  { a: 1.7, b: 2.5, from: stand(0), to: stand(1), h: 0.9 },
  { a: 4.2, b: 5, from: stand(1), to: stand(2), h: 0.9 },
  { a: 7.3, b: CATCH, from: [YEARS[2].x + 0.45, YEARS[2].top + HIP], to: [first.x, first.y], h: 1.05 },
]

const LINES: [number, number, string][] = [
  [0.3, 1.4, 'Ready? Jump!'], [2.75, 3.8, '2025, done!'], [5.25, 6.1, '2026, done!'], [6.2, 7.1, 'That one is far…'],
  [CATCH + 0.35, 10, 'Whoa!!'], [10.1, 11.5, 'One hand still counts!'], [12.2, 13.4, 'Nnngh…'], [16.7, LENGTH, 'Made it! Hello 2027!'],
]
export const sayAt = (t: number) => LINES.find(([a, b]) => t >= a && t < b)?.[2] ?? ''

const REST_L: V3 = [0.42, 0.02, 0.1], REST_R: V3 = [-0.42, 0.02, 0.1]
const flip = ([x, y, z]: V3): V3 => [-x, y, z]
const S = Math.sin

export function moves(t: number): Drive {
  const pose: Pose = { l: REST_L, r: REST_R, head: [0, 0, 0], lean: [0, 0, 0], drop: 0, hop: 0, stomp: 0, face: {}, prop: null }
  const d: Drive = { pose, hips: [0, HIP, 0], yaw: 0.5, pitch: 0, roll: 0, legs: [0, 0], squash: 1, grabL: null, grabR: null, holdL: 0, holdR: 0, say: !!sayAt(t) }
  if (t % 3.1 < 0.13) pose.face.open = 0

  if (t < CATCH) {
    /* On the ground or in the air */
    const jump = JUMPS.find((j) => t >= j.a && t < j.b)
    const next = JUMPS.find((j) => t < j.a)
    const landed = [...JUMPS].reverse().find((j) => t >= j.b)
    const since = landed ? t - landed.b : 9
    // Before every jump she crouches and swings her arms back.
    const wind = next ? smoothstep(t, next.a - (next === JUMPS[2] ? 0.75 : 0.5), next.a - 0.12) * (1 - smoothstep(t, next.a - 0.1, next.a)) : 0
    const cheer = landed ? smoothstep(since, 0.25, 0.5) * (1 - smoothstep(since, 1.0, 1.25)) : 0
    const thud = landed ? Math.exp(-since * 9) : 0
    d.yaw = at(t, [[0.9, 0.35], [1.3, 0.95], [2.5, 0.95], [2.9, 0.3], [3.6, 0.3], [3.9, 0.95], [5, 0.95], [5.4, 0.3], [6, 0.3], [6.3, 0.95], [8, 0.95], [CATCH, 0.45]])
    if (jump) {
      const u = (t - jump.a) / (jump.b - jump.a), up = smoothstep(u, 0, 0.25)
      d.hips = [lerp(jump.from[0], jump.to[0], u), lerp(jump.from[1], jump.to[1], u) + 4 * jump.h * u * (1 - u), 0]
      const down = smoothstep(u, 0.7, 1)
      const far = jump === JUMPS[2]
      d.legs = far ? [lerp(0.95 * up, 0.2, down) + S(t * 20) * 0.35 * down, lerp(-0.8 * up, -0.2, down) - S(t * 20) * 0.35 * down] : [0.95 * up * (1 - down), -0.75 * up * (1 - down)]
      d.pitch = 0.16 * up * (1 - down)
      d.squash = 1 + 0.07 * bump(u, 0, 0.45)
      const w = far ? S(t * 24) * 0.14 * smoothstep(u, 0.45, 0.7) : 0
      pose.l = mix([0.5, 0.1, -0.3], [0.72, 0.86 + w, 0.28], up)
      pose.r = mix([-0.5, 0.1, -0.3], [-0.72, 0.86 - w, 0.28], up)
      pose.face = far && u > 0.5 ? { mouth: 'open', size: 0.9, brow: 1 } : { mouth: 'grin', brow: 0.5 }
      if (far) {
        d.roll = lerp(0, 0.45 + first.a, smoothstep(u, 0.6, 1))
        d.grabL = GRIP_L; d.holdL = smoothstep(u, 0.82, 1)
      }
    } else {
      const i = landed ? JUMPS.indexOf(landed) + 1 : 0
      const [x, y] = stand(i)
      // Two small steps to the very edge before the long jump
      const step = i === 2 ? smoothstep(t, 6.05, 6.5) : 0
      pose.drop = 0.17 * wind + 0.15 * thud
      d.hips = [x + 0.45 * step, y - pose.drop + Math.abs(S(since * 11)) * 0.1 * cheer, 0]
      d.legs = [S(t * 14) * 0.35 * bump(t, 6.05, 6.5), -S(t * 14) * 0.35 * bump(t, 6.05, 6.5)]
      d.squash = 1 - 0.07 * thud - 0.03 * wind
      d.pitch = 0.18 * wind
      const wave = landed ? 0 : smoothstep(t, 0.1, 0.4) * (1 - smoothstep(t, 0.95, 1.2))
      pose.l = mix(mix(REST_L, [0.6, 0.94, 0.34], cheer), [0.5, 0.1, -0.3], wind)
      pose.r = mix(mix(mix(REST_R, [-0.6, 0.94, 0.34], cheer), [-0.55 + S(t * 11) * 0.09, 0.86, 0.36], wave), [-0.5, 0.1, -0.3], wind)
      pose.face = { ...pose.face, mouth: cheer > 0.3 || wave > 0.3 ? 'grin' : 'smile', brow: 0.4 * cheer }
      if (i === 2 && t > 6.1) { // sizing up the long gap
        pose.face = { mouth: 'flat', brow: 1, lookX: 0.8 }
        pose.head = [0.05, 0.1, S(t * 9) * 0.03]
        if (wind > 0.3) pose.face = { mouth: 'flat', brow: -0.6, lookX: 0.8 }
      }
    }
    return d
  }

  /* Hanging by one hand, then the climb */
  const h = hang(t)
  const sec = Math.min(t, 20)
  const E = (x: number) => EDGE + x, T = (y: number) => last.top + y
  const go = smoothstep(t, 11.5, 11.9)
  const x = at(t, [[11.9, E(-0.66)], [12.6, E(-0.74)], [13.0, E(-0.74)], [13.7, E(-0.56)], [14.3, E(0.1)], [15.5, E(1.05)], [16.2, E(1.35)]])
  const y = at(t, [[11.9, T(-1.4)], [12.6, T(-0.95)], [13.0, T(-1.2)], [13.7, T(-0.3)], [14.3, T(0.4)], [15.5, T(0.42)], [16.2, T(HIP)]])
  const arrive = smoothstep(t, 16.3, 16.6)
  d.hips = [lerp(h.x, x, go), lerp(h.y, y, go) + Math.abs(S((t - 16.5) * 8)) * 0.13 * arrive, 0]
  d.roll = lerp(0.45 + h.a, at(t, [[11.9, 0.12], [13, 0]]), go) + S(t * 9) * 0.05 * bump(t, 12, 14)
  d.pitch = at(t, [[13, 0], [13.7, 0.45], [14.3, 1.02], [15.5, 1.02], [16.2, 0]])
  d.yaw = at(t, [[CATCH, 0.45], [9.2, 0.3], [11.3, 0.3], [11.9, 1.12], [15.5, 1.12], [16.3, 0.15]])
  const kick = at(t, [[CATCH, 1], [9.6, 0.55], [11.2, 0.35], [11.9, 0.7], [14.2, 0.7], [14.5, 0.3], [15.5, 0.3], [15.9, 0]])
  const k = S(sec * (t < 11.5 ? 8 : 11)) * 0.75 * kick
  const tuck = at(t, [[13.2, 0], [13.8, 0.35], [14.4, 0], [15.5, 0], [15.8, 0.75], [16.2, 0]])
  d.legs = [k + tuck, -k + tuck * 0.6]
  // Left hand never lets go until she is up. The right one only joins for the climb.
  const crawl = smoothstep(t, 14.1, 14.4), up = smoothstep(t, 15.5, 15.9)
  const pace = (side: number): V3 => {
    const a = S(t * 7) * side
    return [d.hips[0] + 0.86 + a * 0.16, last.top + 0.06 + Math.max(0, Math.cos(t * 7) * side) * 0.09, side * -0.3]
  }
  d.grabL = mix(GRIP_L, pace(1), crawl); d.holdL = 1 - up
  d.grabR = mix(GRIP_R, pace(-1), crawl); d.holdR = smoothstep(t, 11.45, 11.85) * (1 - up)
  pose.l = mix(REST_L, [0.6, 0.94, 0.34], arrive)
  const flail: V3 = [-0.62 + S(t * 7) * 0.08, 0.5 + S(t * 9) * 0.22, 0.25]
  pose.r = t < 12 ? flail : mix(REST_R, flip([0.6, 0.94, 0.34]), arrive)
  pose.head = [-d.pitch * 0.72 + 0.12 * bump(t, 9, 11), 0.15 * bump(t, 9.2, 11.4) - 0.25 * smoothstep(t, 11.7, 12) * (1 - up), -d.roll * 0.45 + S(t * 6) * 0.04 * (1 - arrive)]
  pose.face = t < 10.1 ? { mouth: 'open', size: 0.95, brow: 1, open: 1, lookY: t > 9.2 ? -0.8 : 0.6 }
    : t < 11.5 ? { ...pose.face, mouth: 'grin', brow: 1, lookX: 0.5 }
    : t < 14.2 ? { mouth: 'frown', brow: -1, red: 1, open: S(t * 5) > 0.5 ? 0 : 0.75 }
    : t < 15.9 ? { mouth: 'open', size: 0.45, brow: 0.6, red: 0.8, open: 0.7 }
    : { ...pose.face, mouth: 'grin', brow: 0.5, red: 0.3 }
  return d
}

/** Where the camera looks, and how much height it shows. */
export const shot = (t: number) => ({
  x: at(t, [[1.3, 1.5], [2.7, 3.9], [3.9, 4.4], [5.2, 7.3], [6, 7.9], [6.6, 9.1], [7.3, 9.1], [8.7, 10.1], [11.4, 10.2], [14, 10.9], [16.2, 11.95]]),
  y: -0.2 + at(t, [[1.3, 1.15], [2, 1.75], [2.8, 1.5], [3.8, 1.55], [4.6, 2.2], [5.4, 1.95], [7.2, 2.1], [7.8, 2.3], [8.9, 1.35], [11.6, 1.45], [14, 2.6], [16.2, 2.95]]),
  h: 0.35 + at(t, [[1.2, 5.3], [2, 5.9], [2.9, 5.3], [3.8, 5.3], [4.6, 5.9], [5.6, 5.5], [6.6, 6.2], [7.8, 6.2], [9, 4.9], [11.5, 4.6], [14, 4.8], [16.2, 5.2]]),
})
