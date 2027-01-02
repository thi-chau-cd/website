import * as THREE from 'three'
import type { Drive, Pose } from './Character'
import type { V3 } from './kit'

/* The story of the clip as a function of time: same second, same picture.
   Everything is counted in beats of the music (scripts/make-music.mjs). */
const BEAT = 60 / 69
export const LENGTH = 41 * BEAT
export const YEARS = [
  { name: '2024', x: 0, top: 0, w: 1.8, c: '#4f9fd6', at: 0 },
  { name: '2025', x: 3.6, top: 0.45, w: 1.8, c: '#eaa93a', at: 2 * BEAT },
  { name: '2026', x: 7.2, top: 0.9, w: 1.8, c: '#4fb89f', at: 9.5 * BEAT },
  { name: '2027', x: 11.95, top: 1.9, w: 2.7, c: '#9c7be3', at: 34.2 * BEAT },
]
/** When her hand catches the ledge, in the dark. */
const CATCH = 25.4 * BEAT
/** Her size in the clip, next to the mountains. */
export const SMALL = 0.82
const HIP = 0.6 * SMALL
const last = YEARS[3], EDGE = last.x - last.w / 2
/** Where her left and right hands hold the ledge. */
const GRIP_L: V3 = [EDGE + 0.1, last.top + 0.05, -0.28 * SMALL], GRIP_R: V3 = [EDGE + 0.1, last.top + 0.05, 0.36 * SMALL]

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

/** Hips while she hangs by one hand, swinging like a pendulum. */
function hang(t: number) {
  const s = Math.max(t - CATCH, 0)
  const a = -0.08 - 0.3 * Math.exp(-0.75 * s) * Math.cos(4.3 * s) + 0.045 * Math.sin(3.1 * s) * Math.min(s, 1)
  const x = -0.6 * SMALL, y = -1.78 * SMALL
  return { x: GRIP_L[0] + x * Math.cos(a) - y * Math.sin(a), y: GRIP_L[1] + x * Math.sin(a) + y * Math.cos(a), a }
}
/* Jumps, in beats: take-off, landing, from, to, height of the arc */
type Jump = { a: number; b: number; from: [number, number]; to: [number, number]; h: number }
const stand = (i: number): [number, number] => [YEARS[i].x, YEARS[i].top + HIP]
const first = hang(CATCH)
const JUMPS: Jump[] = [
  { a: 1.05, b: 2, from: stand(0), to: stand(1), h: 0.9 },
  { a: 8.5, b: 9.5, from: stand(1), to: stand(2), h: 0.9 },
  { a: 22.9, b: 25.4, from: [YEARS[2].x + 0.45, YEARS[2].top + HIP], to: [first.x, first.y], h: 1.3 },
]

/* What her face does, and where she looks. Each entry holds until the next one. */
type Look = [beat: number, face: Pose['face'], head?: V3]
const LOOKS: Look[] = [
  [0, { mouth: 'smile', lookX: 0.6 }],
  [2, { mouth: 'open', size: 0.2, brow: 0.6, lookX: 0.7 }, [0, 0.1, 0.03]],
  [3, { mouth: 'grin', brow: 0.4, lookX: 0.3 }, [-0.04, 0, -0.08]],
  [4, { mouth: 'smile', lookX: 0.8 }, [0, 0.15, 0]],
  [6, { mouth: 'open', size: 0.15, lookX: 0.8 }, [0, 0.1, 0]],
  [6.7, { mouth: 'flat', brow: 0.3, lookX: 0.9, lookY: 0.6, open: 0.85 }, [-0.08, 0.06, 0.12]],
  [8, { mouth: 'flat', brow: -0.4, lookX: 0.8 }],
  [9.5, { mouth: 'open', size: 0.25, brow: 0.7, lookX: 0.8 }, [0, 0.1, 0.04]],
  [10.5, { mouth: 'smile', brow: 0.3, lookX: 0.4 }, [-0.03, 0, -0.08]],
  [11.5, { mouth: 'smile', lookX: 0.9 }, [0, 0.1, 0]],
  [13, { mouth: 'open', size: 0.55, brow: 1, lookX: 0.6, lookY: -0.7 }, [0.1, 0.08, 0]],
  [14.5, { mouth: 'open', size: 0.3, brow: 0.8, lookX: 0.9 }, [0.02, 0, 0]],
  [18.4, { mouth: 'open', size: 0.4, brow: 1, lookX: 0.7, lookY: -1 }, [0.14, 0.14, 0]],
  [19.2, { mouth: 'flat', brow: 0.6, lookX: -0.7, open: 0.8 }, [0.02, -0.12, 0.05]],
  [20, { mouth: 'frown', brow: 0.3, open: 0 }, [0.1, 0, 0]],
  [21.2, { mouth: 'flat', brow: -0.8, lookX: 0.8 }, [-0.02, 0.14, 0]],
  [22.9, { mouth: 'grin', brow: 0.4, lookX: 0.8 }],
  [23.9, { mouth: 'open', size: 1, brow: 1, lookX: 0.3, lookY: -0.7 }],
  [26, { mouth: 'open', size: 0.5, brow: 1, lookX: 0.7, lookY: 1 }],
  [27.4, { mouth: 'flat', brow: 0.9, lookY: -0.9 }],
  [28.3, { mouth: 'frown', brow: -0.8, lookX: 0.7, lookY: 0.6 }],
  [29, { mouth: 'frown', brow: -1, red: 1, open: 0.75 }],
  [32.2, { mouth: 'open', size: 0.45, brow: 0.6, red: 0.8, open: 0.7 }],
  [34.2, { mouth: 'open', size: 0.15, lookX: -0.9, red: 0.5 }, [0, -0.2, 0.03]],
  [35.2, { mouth: 'open', size: 0.15, lookX: 0.9, red: 0.4 }, [0, 0.2, -0.03]],
  [36.2, { mouth: 'smile', brow: 0.3, open: 0, red: 0.4 }, [0.03, 0, 0.06]],
  [37.1, { mouth: 'grin', brow: 0.4, lookY: 0.5, red: 0.3 }, [-0.06, 0, -0.04]],
  [38, { mouth: 'grin', brow: 0.5, red: 0.3 }],
]

const REST_L: V3 = [0.42, 0.02, 0.1], REST_R: V3 = [-0.42, 0.02, 0.1]
const UP_L: V3 = [0.6, 0.94, 0.34], UP_R: V3 = [-0.6, 0.94, 0.34], BACK_L: V3 = [0.5, 0.1, -0.3], BACK_R: V3 = [-0.5, 0.1, -0.3]
const S = Math.sin

export function moves(t: number): Drive {
  const b = t / BEAT
  const pose: Pose = { l: REST_L, r: REST_R, head: [0, 0, 0], lean: [0, 0, 0], drop: 0, hop: 0, stomp: 0, face: {}, prop: null }
  const d: Drive = { pose, hips: [0, HIP, 0], yaw: 0.5, pitch: 0, roll: 0, legs: [0, 0], squash: 1, size: SMALL, grabL: null, grabR: null, holdL: 0, holdR: 0 }

  const i = Math.max(LOOKS.findLastIndex(([k]) => k <= b), 0), ease = smoothstep(b, LOOKS[i][0], LOOKS[i][0] + 0.35)
  const turn = mix(LOOKS[Math.max(i - 1, 0)][2] ?? [0, 0, 0], LOOKS[i][2] ?? [0, 0, 0], ease)
  pose.face = { ...LOOKS[i][1] }
  if (t % 2.9 < 0.13) pose.face.open = 0
  if (b >= 14.9 && b < 18.4) { // her eyes follow the bugs across and down
    const f = ((b - 15.1) / 0.7) % 1
    pose.face.lookX = lerp(-0.9, 0.9, smoothstep(f, 0, 0.5)); pose.face.lookY = -smoothstep(f, 0.5, 1)
  }

  if (b < 25.4) {
    /* On a mountain or in the air */
    const jump = JUMPS.find((j) => b >= j.a && b < j.b)
    const next = JUMPS.find((j) => b < j.a)
    const landed = JUMPS.findLast((j) => b >= j.b)
    const since = landed ? (b - landed.b) * BEAT : 9
    // Before every jump she crouches and swings her arms back.
    const wind = next ? smoothstep(b, next.a - (next === JUMPS[2] ? 0.8 : 0.6), next.a - 0.14) * (1 - smoothstep(b, next.a - 0.12, next.a)) : 0
    const thud = landed ? Math.exp(-since * 9) : 0
    d.yaw = at(b, [[0.3, 0.5], [0.8, 0.95], [1.9, 0.95], [2, 0.3], [3.9, 0.25], [4.6, 0.85], [5.9, 0.85], [6, 0.35], [7.9, 0.35], [8.2, 0.95], [9.4, 0.95], [9.5, 0.3], [11.4, 0.25], [11.6, 0.85], [12.9, 0.85], [13, 0.3],
      [14.4, 0.3], [14.5, 0.7], [18.3, 0.7], [18.4, 0.35], [21.9, 0.35], [22.1, 0.95], [23.9, 0.95], [24, 0.4], [25.4, 0.45]])
    if (jump) {
      const u = (b - jump.a) / (jump.b - jump.a), up = smoothstep(u, 0, 0.25), far = jump === JUMPS[2]
      d.hips = [lerp(jump.from[0], jump.to[0], u), lerp(jump.from[1], jump.to[1], u) + 4 * jump.h * u * (1 - u), 0]
      const down = smoothstep(u, 0.7, 1)
      const run = far ? S(t * 17) * 0.4 * smoothstep(u, 0.35, 0.6) : 0
      d.legs = far ? [0.95 * up * (1 - down) + run, -0.8 * up * (1 - down) - run] : [0.95 * up * (1 - down), -0.75 * up * (1 - down)]
      d.pitch = 0.16 * up * (1 - down)
      d.squash = 1 + 0.07 * bump(u, 0, 0.45)
      const w = far ? S(t * 20) * 0.14 * smoothstep(u, 0.35, 0.55) : 0
      pose.l = mix(BACK_L, [0.72, 0.86 + w, 0.28], up)
      pose.r = mix(BACK_R, [-0.72, 0.86 - w, 0.28], up)
      if (far) {
        d.roll = lerp(0, 0.45 + first.a, smoothstep(u, 0.6, 1))
        d.grabL = GRIP_L; d.holdL = smoothstep(u, 0.82, 1)
      }
    } else {
      const n = landed ? JUMPS.indexOf(landed) + 1 : 0, [x, y] = stand(n)
      // A few small steps to the very edge, to look down before the long jump
      const step = n === 2 ? smoothstep(b, 11.7, 12.6) : 0, pace = n === 2 ? S(t * 12) * 0.35 * bump(b, 11.7, 12.6) : 0
      pose.drop = 0.17 * wind + 0.15 * thud
      d.hips = [x + 0.45 * step, y - pose.drop * SMALL, 0]
      d.legs = [pace, -pace]
      d.squash = 1 - 0.07 * thud - 0.03 * wind
      d.pitch = 0.18 * wind
      // Hand to her chin while she thinks; both hands to her cheeks when she sees the drop
      const think = smoothstep(b, 6.6, 6.9) * (1 - smoothstep(b, 7.8, 8)), gasp = smoothstep(b, 13, 13.25) * (1 - smoothstep(b, 14.3, 14.5))
      const fists = smoothstep(b, 21.2, 21.5) * (1 - smoothstep(b, 22, 22.2)), sigh = bump(b, 19.9, 21.2)
      pose.l = mix(mix(mix(mix(REST_L, [0.16 + S(t * 7) * 0.02, 0.72, 0.64], think), [0.46, 0.82, 0.52], gasp), [0.3, 0.4, 0.46], fists), BACK_L, wind)
      pose.r = mix(mix(mix(REST_R, [-0.46, 0.82, 0.52], gasp), [-0.3, 0.4, 0.46], fists), BACK_R, wind)
      pose.lean = [-0.05 * sigh + 0.06 * bump(b, 12.5, 13), 0, 0]
      pose.head = turn
    }
    return d
  }

  /* Hanging by one hand, then the climb. `c` counts seconds since the catch. */
  const c = t - CATCH, h = hang(t)
  const E = (x: number) => EDGE + x * SMALL, T = (y: number) => last.top + y * SMALL
  const go = smoothstep(c, 3, 3.4)
  const x = at(c, [[3.4, E(-0.66)], [4.1, E(-0.74)], [4.5, E(-0.74)], [5.2, E(-0.56)], [5.8, E(0.1)], [6.9, E(1.05)], [7.5, last.x]])
  const y = at(c, [[3.4, T(-1.4)], [4.1, T(-0.95)], [4.5, T(-1.2)], [5.2, T(-0.3)], [5.8, T(0.4)], [6.9, T(0.42)], [7.5, last.top + HIP]])
  const cheer = smoothstep(b, 38, 38.3)
  d.hips = [lerp(h.x, x, go), lerp(h.y, y, go) + Math.abs(S((b - 38) * Math.PI)) * 0.16 * cheer, 0]
  d.roll = lerp(0.45 + h.a, at(c, [[3.4, 0.12], [4.5, 0]]), go) + S(t * 9) * 0.05 * bump(c, 3.5, 5.5)
  d.pitch = at(c, [[4.5, 0], [5.2, 0.45], [5.8, 1.02], [6.9, 1.02], [7.5, 0]])
  d.yaw = at(c, [[0, 0.45], [0.7, 0.3], [2.8, 0.3], [3.4, 1.12], [6.9, 1.12], [7.6, 0.1]])
  const kick = at(c, [[0, 1], [1.1, 0.55], [2.7, 0.35], [3.4, 0.7], [5.7, 0.7], [6, 0.3], [6.9, 0.3], [7.3, 0]])
  const k = S(t * (c < 3 ? 8 : 11)) * 0.75 * kick
  const tuck = at(c, [[4.7, 0], [5.3, 0.35], [5.9, 0], [6.9, 0], [7.2, 0.75], [7.5, 0]])
  d.legs = [k + tuck, -k + tuck * 0.6]
  // Left hand never lets go until she is up. The right one only joins for the climb.
  const crawl = smoothstep(c, 5.6, 5.9), up = smoothstep(c, 6.9, 7.3)
  const pace = (side: number): V3 => {
    const a = S(t * 7) * side
    return [d.hips[0] + (0.86 + a * 0.16) * SMALL, last.top + 0.05 + Math.max(0, Math.cos(t * 7) * side) * 0.09, side * -0.3 * SMALL]
  }
  d.grabL = mix(GRIP_L, pace(1), crawl); d.holdL = 1 - up
  d.grabR = mix(GRIP_R, pace(-1), crawl); d.holdR = smoothstep(c, 2.95, 3.35) * (1 - up)
  const flail: V3 = [-0.62 + S(t * 7) * 0.08, 0.5 + S(t * 9) * 0.22, 0.25]
  pose.l = mix(REST_L, UP_L, cheer)
  pose.r = c < 3.5 ? flail : mix(REST_R, UP_R, cheer)
  const climb = [-d.pitch * 0.72 - 0.14 * bump(b, 26, 27.4) + 0.14 * bump(b, 27.3, 28.4), -0.25 * smoothstep(c, 3.2, 3.5) * (1 - up), -d.roll * 0.45 + S(t * 6) * 0.04 * (1 - up)]
  pose.head = b < 34.2 ? climb as V3 : turn
  return d
}

/** The screen goes dark when she falls, until we see where she is. */
export const darkness = (t: number) => { const b = t / BEAT; return b < 25 || b > 26.3 ? 0 : b < 26 ? 1 : 1 - (b - 26) / 0.3 }

/* Three bugs who try it first: they scuttle past her, leap, and drop into the clouds. */
const HOPS: [number, number, number][] = [[4.9, -0.9, 0.9], [6.75, 1.0, 0.75], [7.75, 1.0, 0.75]]
export const SPLASH = [0, 1, 2].map((i) => ({ at: (16.95 + i * 0.7) * BEAT, x: 10.2 }))
export function bugAt(i: number, t: number) {
  const s = t / BEAT - 14.4 - i * 0.7 // beats since this one appeared
  const hop = (n: number, u: number, h: number) => HOPS[n].map((v, k) => lerp(v, HOPS[n + 1][k], u) + (k === 1 ? 4 * h * u * (1 - u) : 0)) as V3
  const on = s > 0 && s < 2.55
  if (s < 0.6) return { on, p: hop(0, Math.max(s, 0) / 0.6, 0.7), turn: 0 }
  if (s < 1) return { on, p: hop(1, (s - 0.6) / 0.4, 0.25), turn: 0 }
  const u = (s - 1) * BEAT, [x, y, z] = HOPS[2]
  return { on, p: [x + 1.85 * u, y + 3.1 * u - 4.1 * u * u, z] as V3, turn: -Math.max(u - 0.35, 0) * 5 }
}

/** Where the camera looks, and the least width and height it shows. Every entry is a cut. */
type Shot = { x: number; y: number; w: number; h: number }
const wide = (a: number, c: number): Shot => ({ x: (YEARS[a].x + YEARS[c].x) / 2, y: (YEARS[a].top + YEARS[c].top) / 2 + 0.55, w: YEARS[c].x - YEARS[a].x + 2.9, h: 6.3 })
const close = (n: number, dx = 0, w = 1.95): Shot => ({ x: stand(n)[0] + dx, y: stand(n)[1] + 1.02, w, h: w * 1.6 })
const CUTS: [number, (b: number) => Shot][] = [
  [0, () => wide(0, 1)], [2.25, () => close(1)], [4, () => wide(1, 2)], [6, () => close(1)], [8, () => wide(1, 2)], [9.75, () => close(2)],
  [11.5, () => wide(2, 3)], [13, (b) => close(2, 0.45, 2 - 0.14 * (b - 13))], [14.5, () => wide(2, 3)], [18.4, () => close(2, 0.45)], [22, () => wide(2, 3)],
  [24, (b) => { const [x, y] = moves(b * BEAT).hips; return { x: x - 0.1, y: y + 0.85, w: 2.3, h: 3.1 } }],
  [26, (b) => ({ x: lerp(10.75, 11.1, smoothstep(b, 31, 33)), y: lerp(1.35, 2.75, smoothstep(b, 29.5, 32.5)), w: 4.3, h: 4.5 })],
  [34.4, () => ({ ...close(3, 0, 2.3), h: 3.1 })], [38, (b) => ({ x: last.x, y: last.top + 0.85, w: 4.6 + (b - 38) * 0.25, h: 5.2 + (b - 38) * 0.25 })],
]
export const shot = (t: number) => { const b = t / BEAT; return CUTS.findLast(([k]) => k <= b)![1](b) }

/** Fireworks at the end: time, place */
export const FIREWORKS = ([[35.5, -1.15, 2.9], [36.3, 1.2, 3.2], [37, -0.5, 3.5], [38, 1.5, 3.2], [38.6, -1.6, 3.6], [39.4, 0.3, 4.1]] as const).map(([b, x, y]) => ({ at: b * BEAT, x: last.x + x, y: last.top + y }))
