// Contact sheet of generated avatars, straight from the engine's own output.
//   pnpm exec tsx scripts/variant-sheet.tsx out.png [axis: wall|body|eyes|mouth|trim|palette|state] [size]
import { writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { breed } from '../src/engine/breed'
import { PROTOCOLS, type Genes } from '../src/engine/genes'
import { BODIES, EYES, MOODS, MOUTHS, PALETTES, TRIMS } from '../src/engine/traits'
import { toMarkup } from '../src/engine/markup'
import { resolveConfig } from '../src/library/config'
import { staticFrame } from '../src/library/engine'
import { JojoSvg, makeIds } from '../src/library/JojoSvg'
import { STATUS_IDS } from '../src/library/status'

const { genesAt } = PROTOCOLS[2]
const [out = 'out/variants.png', axis = 'wall', sizeArg = '130'] = process.argv.slice(2)
const size = Number(sizeArg)
const base: Genes = { mood: 0, eyes: 0, mouth: 0, body: 0, trim: 0, palette: 0 }
const cells: Array<{ g: Genes; status?: (typeof STATUS_IDS)[number] }> = []
let cols = 12
if (axis === 'wall') for (let j = 0; j < 9; j++) for (let i = 0; i < cols; i++) cells.push({ g: genesAt(i, j) })
if (axis === 'body') BODIES.forEach((_, body) => cells.push({ g: { ...base, body, palette: body % PALETTES.length } }))
if (axis === 'eyes') { cols = 8; EYES.forEach((_, eyes) => MOODS.forEach((_, mood) => cells.push({ g: { ...base, eyes, mood, body: 13 } }))) }
if (axis === 'mouth') { cols = 8; MOUTHS.forEach((_, mouth) => MOODS.forEach((_, mood) => cells.push({ g: { ...base, mouth, mood, body: 13 } }))) }
if (axis === 'trim') { cols = 13; [0, 3, 4, 7, 9, 12, 14].forEach((body) => TRIMS.forEach((_, trim) => cells.push({ g: { ...base, trim, body, palette: body } }))) }
if (axis === 'palette') { cols = 13; PALETTES.forEach((_, palette) => TRIMS.forEach((_, trim) => cells.push({ g: { ...base, trim, palette, body: 13 } }))) }
if (axis === 'sidemouth') { cols = 11; BODIES.slice(0, 25).filter((_, b) => b % 2 === 0).forEach((_, b) => EYES.forEach((_, eyes) => cells.push({ g: { ...base, eyes, mouth: 2, body: b * 2, palette: b } }))) }
if (axis === 'state') { cols = 12; for (let k = 0; k < 12; k++) for (const status of STATUS_IDS) cells.push({ g: genesAt(k * 7, k * 5 + 1), status }) }

const rows = Math.ceil(cells.length / cols)
const tiles = cells.map(({ g, status }, n) => {
  const cfg = resolveConfig({ character: breed(g), emotion: MOODS[g.mood].emotion, status, size, motion: 'static' }, true)
  const svg = toMarkup(JojoSvg({ frame: staticFrame(cfg), cfg, ids: makeIds(`s${n}`), decorative: true }))
  return svg.replace('<svg', `<svg x="${(n % cols) * size}" y="${Math.floor(n / cols) * size}"`).replace('overflow="visible"', 'overflow="hidden"').replace(/ style="[^"]*"/, '')
})
const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * size}" height="${rows * size}"><rect width="100%" height="100%" fill="#f6f3ec"/>${tiles.join('')}</svg>`
writeFileSync(out, new Resvg(doc).render().asPng())
console.log(out, cells.length)
