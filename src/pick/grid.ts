import { resolveClassic, resolveGenes, type Resolved } from '../engine/core'
import { PROTOCOLS } from '../engine/genes'
import { CHARACTER_LIST, FIRST_WAVE, SECOND_WAVE } from '../library/characters'

const { genesAt, cellOf: cellOfGenes, cols: COLS, rows: ROWS } = PROTOCOLS[2]

/**
 * The board: a staggered grid of every generation 2 variant, repeating every
 * COLS × ROWS cells, with the family sitting on the cells around the origin.
 */
export type Cell = readonly [i: number, j: number]

export const ROW_H = Math.sqrt(3) / 2
/** Centre of a cell in wall units (1 = distance between neighbours). */
export const home = (i: number, j: number): [number, number] => [i + (j & 1 ? 0.5 : 0), j * ROW_H]

const key = (i: number, j: number) => `${i},${j}`

/** Both waves mixed, Jojo first, so every view near the middle has some of each. */
const SEATED = [...FIRST_WAVE.flatMap((c, k) => (SECOND_WAVE[k] ? [c, SECOND_WAVE[k]] : [c])), ...SECOND_WAVE.slice(FIRST_WAVE.length)]

const MEMBER_CELLS: Cell[] = (() => {
  const all: Cell[] = []
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) all.push([i, j])
  const rank = ([i, j]: Cell) => {
    const [x, y] = home(i, j)
    return Math.hypot(x, y) + (Math.atan2(y, x) + Math.PI) / 1000
  }
  return all.sort((a, b) => rank(a) - rank(b)).slice(0, CHARACTER_LIST.length)
})()
const memberAt = new Map(MEMBER_CELLS.map(([i, j], n) => [key(i, j), SEATED[n]]))

export function at(i: number, j: number): Resolved {
  const c = memberAt.get(key(i, j))
  return c ? resolveClassic(c) : resolveGenes(genesAt(i, j), 2)
}

const centred = (v: number, period: number) => (v >= period / 2 ? v - period : v)

/**
 * The cell an avatar lives on: the copy nearest the origin that no family
 * member covers. Generation 1 variants live here too, under their generation 2 code.
 */
export function cellOf(r: Pick<Resolved, 'classic' | 'genes'>): Cell {
  if (r.classic) return MEMBER_CELLS[SEATED.indexOf(r.classic)]
  const [i, j] = cellOfGenes(r.genes!)
  const c: Cell = [centred(i, COLS), centred(j, ROWS)]
  return memberAt.has(key(...c)) ? [c[0] + COLS, c[1]] : c
}

export function nearest(x: number, y: number): Cell {
  const j0 = Math.round(y / ROW_H)
  let best = Infinity
  let cell: Cell = [0, 0]
  for (let j = j0 - 1; j <= j0 + 1; j++) {
    const i = Math.round(x - (j & 1 ? 0.5 : 0))
    const [hx, hy] = home(i, j)
    const d = (hx - x) ** 2 + (hy - y) ** 2
    if (d < best - 1e-9) {
      best = d
      cell = [i, j]
    }
  }
  return cell
}
