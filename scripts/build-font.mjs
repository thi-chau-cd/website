// Turns the few Anton glyphs the 3D lettering needs into three.js "typeface" JSON.
import { readFileSync, writeFileSync } from 'node:fs'
import * as ot from 'opentype.js'
const parse = ot.parse ?? ot.default.parse
const buf = readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff')
const font = parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const glyphs = {}
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ his0123456789-!?+.') {
  const g = font.charToGlyph(ch)
  const o = []
  for (const c of g.path.commands) {
    const r = Math.round
    if (c.type === 'M') o.push('m', r(c.x), r(c.y))
    if (c.type === 'L') o.push('l', r(c.x), r(c.y))
    if (c.type === 'Q') o.push('q', r(c.x), r(c.y), r(c.x1), r(c.y1))
    if (c.type === 'C') o.push('b', r(c.x), r(c.y), r(c.x1), r(c.y1), r(c.x2), r(c.y2))
  }
  glyphs[ch] = { ha: Math.round(g.advanceWidth), o: o.join(' ') }
}
const H = font.charToGlyph('H').getBoundingBox()
writeFileSync('lib/anton.json', JSON.stringify({
  familyName: 'Anton', resolution: font.unitsPerEm, capHeight: H.y2,
  boundingBox: { yMin: 0, yMax: H.y2, xMin: 0, xMax: 1000 }, underlineThickness: 50, glyphs,
}))
