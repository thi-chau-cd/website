// Draws the 3D icons of the career page into public/icons. Run it after changing components/scene/icons.tsx.
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
const out = await build({ entryPoints: ['preview/icons.tsx'], bundle: true, write: false, format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}' }, target: 'es2022' })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 480, height: 480 }, deviceScaleFactor: 2 })
page.on('pageerror', (e) => console.log(e.message))
await page.setContent('<body style="margin:0;background:transparent"><div id="root"></div>')
await page.addScriptTag({ content: out.outputFiles[0].text })
await page.waitForFunction(() => window.names)
mkdirSync('public/icons', { recursive: true })
for (const name of [...(await page.evaluate(() => window.names)), 'thi-wave', 'thi-check', 'thi-wave-tet', 'thi-check-tet']) {
  // Her outfit follows the date (lib/season.ts).
  await page.clock.setFixedTime(new Date(name.endsWith('-tet') ? '2027-02-06' : '2027-03-01'))
  await page.evaluate((n) => window.show(n), name)
  await page.waitForTimeout(name.startsWith('thi-') ? 4000 : 700)
  const shot = sharp(await page.screenshot({ omitBackground: true }))
  // The character is cut out tightly; the icons all keep the same square frame.
  await (name.startsWith('thi-') ? shot.trim() : shot.resize(240)).webp({ quality: 88 }).toFile(`public/icons/${name}.webp`)
}
await browser.close()
