// Writes the music of the clip into public/clip.mp3 (needs ffmpeg). An original little piece, made from sine waves:
// slow, soft and a bit wistful. The beat is shared with components/scene/clipMoves.ts.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BEAT = 60 / 69, LENGTH = 41 * BEAT, SR = 44100, N = Math.ceil(LENGTH * SR)
const L = new Float32Array(N), R = new Float32Array(N), sendL = new Float32Array(N), sendR = new Float32Array(N)
const hz = (m) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2
/** Adds one voice: `f(seconds since start, phase)` gives the sample. */
function voice(beat, seconds, midi, gain, pan, wet, f, glide = 0) {
  const from = Math.round(beat * BEAT * SR), n = Math.min(Math.round(seconds * SR), N - from)
  const l = gain * Math.cos((pan + 1) * Math.PI / 4), r = gain * Math.sin((pan + 1) * Math.PI / 4)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    ph += TAU * hz(midi + glide * (t / seconds) ** 2) * (1 + (f.vib ? f.vib(t) : 0)) / SR
    const s = f(t, ph, seconds)
    L[from + i] += s * l; R[from + i] += s * r; sendL[from + i] += s * l * wet; sendR[from + i] += s * r * wet
  }
}
const edge = (t, d, a, z) => Math.min(1, t / a) * Math.min(1, Math.max(0, (d - t) / z))
// A piano with felt on the hammers, a warm pad, a low note, a hummed line and small bells
const felt = (t, p, d) => edge(t, d, 0.006, 0.25) * (Math.sin(p) * Math.exp(-t * 1.5) + 0.38 * Math.sin(2 * p) * Math.exp(-t * 2.6) + 0.13 * Math.sin(3 * p) * Math.exp(-t * 4) + 0.05 * Math.sin(4.01 * p) * Math.exp(-t * 7))
const pad = (t, p, d) => edge(t, d, 0.5, 0.7) * (Math.sin(p) + 0.5 * Math.sin(p * 1.004 + 1) + 0.16 * Math.sin(2 * p)) * (0.9 + 0.1 * Math.sin(t * 2.2))
const low = (t, p, d) => edge(t, d, 0.03, 0.3) * (Math.sin(p) + 0.2 * Math.sin(2 * p)) * Math.exp(-t * 0.5)
const hum = (t, p, d) => edge(t, d, 0.09, 0.2) * (Math.sin(p) + 0.28 * Math.sin(2 * p) + 0.1 * Math.sin(3 * p))
hum.vib = (t) => 0.006 * Math.sin(TAU * 5.1 * t) * Math.min(1, t / 0.5)
const bell = (t, p, d) => edge(t, d, 0.003, 0.3) * (Math.sin(p) + 0.35 * Math.sin(2.76 * p) * Math.exp(-t * 5)) * Math.exp(-t * 2.4)

// One chord every two beats: bass, then the notes above it
const C = {
  F: [41, 57, 60, 64, 67], CE: [40, 55, 60, 64, 67], Dm: [38, 57, 60, 65, 69], Bb: [34, 58, 62, 65, 69],
  Gm: [43, 58, 62, 65, 70], Am: [45, 57, 60, 64, 67], Bbm: [34, 58, 61, 65, 68], Csus: [36, 58, 60, 65, 67], Fend: [41, 60, 65, 69, 72],
}
const SONG = ['F', 'CE', 'Dm', 'Bb', 'Gm', 'Am', 'Bb', 'Csus', 'Dm', 'Am', 'Bb', 'Csus', /* the long jump, silence */ null, 'Bbm', 'F', 'Dm', 'Gm', 'Csus', 'F', 'Bb']
SONG.forEach((name, i) => {
  if (!name) return
  const [bass, ...top] = C[name], b = i * 2, climb = i >= 14 && i < 18, bright = i >= 17, hush = i === 13
  if (!hush) voice(b, BEAT * 2.3, bass, bright ? 0.2 : 0.15, 0, 0.1, low)
  top.forEach((m, k) => {
    voice(b, BEAT * 2.5, m, hush ? 0.018 : bright ? 0.05 : 0.034, (k - 1.5) * 0.4, 0.5, pad)
    voice(b + k * 0.03, 2.6, m, hush ? 0.05 : 0.085, (k - 1.5) * 0.25, 0.35, felt)
  })
  // Broken chords between the beats; twice as many while she climbs
  const steps = hush ? [] : climb ? [0.5, 0.75, 1, 1.25, 1.5, 1.75] : [0.5, 1, 1.5]
  steps.forEach((s, k) => voice(b + s, 1.8, top[(k + 1 + i) % 4] + (climb && k > 2 ? 12 : 0), 0.06 + (climb ? (i - 13) * 0.007 : 0), k % 2 ? 0.45 : -0.45, 0.5, felt))
})
// The tune: beat, length in beats, note
const TUNE = [
  [0.5, 0.5, 72], [1, 1.2, 77], [2.5, 0.5, 76], [3, 1.4, 72], [4.5, 0.5, 74], [5, 0.5, 77], [5.5, 1.8, 69], [8, 0.5, 70], [8.5, 0.5, 74], [9, 1.6, 79], [11, 0.9, 76],
  [12, 0.5, 74], [12.5, 1.3, 70], [14, 1.6, 72], [16, 0.9, 69], [17, 1.1, 65], [18.5, 0.5, 67], [19, 1, 64], [20.5, 0.5, 69], [21, 1, 74], [22, 0.5, 72], [22.5, 1.6, 79],
  [28, 0.5, 72], [28.5, 1.4, 69], [30, 0.5, 69], [30.5, 1.3, 77], [32, 0.5, 74], [32.5, 1.3, 79], [34, 0.5, 77], [34.5, 1.6, 79], [36, 0.5, 81], [36.5, 1.4, 84], [38, 0.5, 82], [38.5, 1.4, 81],
]
for (const [b, d, m] of TUNE) voice(b, d * BEAT + 0.12, m, b >= 34 ? 0.085 : 0.07, 0.08, 0.6, hum)
// Falling: the last note of the jump slides down and everything stops
voice(24, BEAT * 1.0, 79, 0.06, 0, 0.5, hum, -19)
// Three little falls, one for each bug
for (const b of [15.7, 16.4, 17.1]) voice(b, 0.75, 88, 0.03, 0.3, 0.6, hum, -24)
// Dangling: single drops of sound. Then bells for the fireworks.
for (const [b, m] of [[26, 77], [26.75, 72], [27.5, 73]]) voice(b, 2, m, 0.09, b % 1 ? 0.4 : -0.3, 0.9, bell)
for (const [b, m] of [[35.5, 89], [36.3, 93], [37, 96], [38, 89], [38.6, 91], [39.4, 96]]) { voice(b, 2, m, 0.045, b % 1 - 0.3, 0.9, bell); voice(b + 0.12, 2, m + 4, 0.03, 0.4, 0.9, bell) }
for (const [k, m] of [53, 60, 65, 69, 76].entries()) voice(40 + k * 0.06, BEAT, m, 0.08, k * 0.2 - 0.4, 0.5, felt)

// A small room: four echoes feeding back into themselves on each side
function room(x, times) {
  const out = new Float32Array(N)
  for (const s of times) {
    const d = Math.round(s * SR), buf = new Float32Array(N)
    let lp = 0
    for (let i = 0; i < N; i++) { const back = i >= d ? buf[i - d] : 0; lp += (back - lp) * 0.35; buf[i] = x[i] + lp * 0.78; out[i] += back * 0.2 }
  }
  return out
}
const wl = room(sendL, [0.0297, 0.0371, 0.0411, 0.0547]), wr = room(sendR, [0.0311, 0.0353, 0.0437, 0.0523])
let peak = 0
for (let i = 0; i < N; i++) { L[i] += wl[i]; R[i] += wr[i]; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])) }
const wav = Buffer.alloc(44 + N * 4)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) {
  const k = (0.8 / peak) * Math.min(1, (N - i) / (SR * 0.9)) * 32767
  wav.writeInt16LE(Math.round(L[i] * k), 44 + i * 4); wav.writeInt16LE(Math.round(R[i] * k), 46 + i * 4)
}
const file = join(mkdtempSync(join(tmpdir(), 'music-')), 'clip.wav')
writeFileSync(file, wav)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-b:a', '128k', 'public/clip.mp3'])
