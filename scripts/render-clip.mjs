// Films the clip into public/clip.mp4 with the music of public/clip.mp3 (needs ffmpeg).
// Run it after changing components/scene/clipMoves.ts.
// With times as arguments it only saves those moments as pictures: node scripts/render-clip.mjs 2.1 9.5
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const times = process.argv.slice(2).map(Number), FPS = 24, WORKERS = 4
const [width, height] = times.length ? (process.env.SIZE ?? '960x540').split('x').map(Number) : [1280, 720]
const out = await build({ entryPoints: ['preview/clip.tsx'], bundle: true, write: false, outdir: 'x', format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' }, loader: { '.woff2': 'dataurl', '.woff': 'empty' }, target: 'es2022' })
const file = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
const dir = mkdtempSync(join(tmpdir(), 'clip-'))
let total = times.length
await Promise.all(Array.from({ length: Math.min(WORKERS, times.length || WORKERS) }, async (_, w) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }) // one each: pages of one browser wait for the same renderer
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.log(e.message))
  await page.setContent('<div id="root"></div>')
  await page.addStyleTag({ content: file('.css') })
  await page.addScriptTag({ content: file('.js') })
  await page.waitForFunction(() => window.ready)
  total ||= Math.round((await page.evaluate(() => window.LENGTH)) * FPS)
  for (let i = w; i < total; i += WORKERS) {
    await page.evaluate((t) => window.seek(t), times.length ? times[i] : i / FPS)
    await page.screenshot({ path: times.length ? `${tmpdir()}/clip-${times[i]}.png` : join(dir, `${String(i).padStart(4, '0')}.jpg`), ...(times.length ? {} : { type: 'jpeg', quality: 95 }) })
  }
  await browser.close()
}))
if (!times.length) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', `${FPS}`, '-i', join(dir, '%04d.jpg'), '-i', 'public/clip.mp3', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', 'public/clip.mp4'])
