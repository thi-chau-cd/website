// Builds the showcase as one HTML file, with no server or database.
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const out = await build({
  entryPoints: ['preview/main.tsx'], bundle: true, minify: true, write: false, outdir: 'preview/dist', format: 'iife', charset: 'utf8',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_CAREER_URL': '"#career"', 'process.env.NEXT_PUBLIC_SITE_URL': '"#home"' }, loader: { '.woff2': 'dataurl', '.woff': 'empty' }, target: 'es2022',
})
const text = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text
const inline = (js) => js.replaceAll('/clip.mp3', () => `data:audio/mpeg;base64,${readFileSync('public/clip.mp3').toString('base64')}`).replace(/\/(?:icons\/)?[a-z-]+\.webp/g, (p) => `data:image/webp;base64,${readFileSync(`public${p}`).toString('base64')}`)
mkdirSync('preview/dist', { recursive: true })
writeFileSync('preview/dist/index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Thi Chau 3D portfolio</title>
<meta name="claude:search" content="An interactive 3D portfolio for a senior QA engineer. A cartoon character with glasses stands on a round white and sky-blue studio stage; visitors click a laptop, server, bug spray, shield and other objects to colour them in and read about the engineer’s work. Clicking the clipboard opens a career page: a full CV on a pink clipboard with 3D icons. Also a personal website, résumé and showcase preview.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${text('.css')}</style></head>
<body><div id="root"></div><script>${inline(text('.js')).replaceAll('</script', '<\\/script')}</script></body></html>`)
