// Contact sheet of chosen members: one row each, calm plus the faces and
// statuses that move gear, or a frame strip of an act.
//   pnpm exec tsx scripts/member-sheet.tsx out.png [ids|new|all] [big|faces|small]
import { writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { renderToStaticMarkup } from 'react-dom/server'
import { AvatarStatic, CHARACTER_LIST, type EmotionId, type StatusId } from '../src/library'
import { SECOND_WAVE } from '../src/library/characters'

const [out = 'out/members.png', who = 'new', mode = 'big'] = process.argv.slice(2)
const list = who === 'all' ? CHARACTER_LIST : who === 'new' ? SECOND_WAVE : CHARACTER_LIST.filter((c) => who.split(',').includes(c.id))
type Cell = { id: string; emotion?: EmotionId; status?: StatusId; px: number }
const FACES: EmotionId[] = ['calm', 'focus', 'think', 'curious', 'happy', 'laugh', 'surprised', 'angry', 'sleepy', 'aggrieved', 'sob']
const cells: Cell[][] = mode === 'faces'
  ? list.map((c) => [...FACES.map((emotion) => ({ id: c.id, emotion, px: 130 })), ...(['working', 'needs-input', 'success'] as const).map((status) => ({ id: c.id, status, px: 130 }))])
  : mode === 'small'
    ? list.map((c) => [64, 48, 40, 32, 24].map((px) => ({ id: c.id, px })))
    : Array.from({ length: Math.ceil(list.length / 7) }, (_, r) => list.slice(r * 7, r * 7 + 7).map((c) => ({ id: c.id, px: 230 })))
const W = Math.max(...cells.map((r) => r.reduce((s, c) => s + c.px, 0)))
let y = 0
const rows = cells.map((row) => {
  let x = 0
  const g = row.map((c) => {
    const svg = renderToStaticMarkup(<AvatarStatic character={c.id} emotion={c.emotion} status={c.status} size={c.px} decorative />)
      .replace('<svg ', `<svg x="${x}" y="${y}" `).replace(/ style="[^"]*"/, '').replaceAll('jojo-R', `j${y}-${x}`).replaceAll('jojo-', `j${y}-${x}-`)
    x += c.px
    return svg
  }).join('')
  y += Math.max(...row.map((c) => c.px))
  return g
})
writeFileSync(out, new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}"><rect width="100%" height="100%" fill="#f6f3ec"/>${rows.join('')}</svg>`).render().asPng())
console.log(out, list.length)
