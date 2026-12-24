import { BODIES, EYES, GEN1, MOODS, MOUTHS, PALETTES, TRIMS } from './traits'

/**
 * Identity protocols. Names, short codes and wall cells are three spellings of
 * the same thing, six gene indices, so each converts to the others exactly.
 *
 * Both versions are frozen: changing a list's length or order, the hash or the
 * packing changes who every agent is, and needs a new prefix. Version 2 lists
 * start with the version 1 lists, so genes of either version index the same
 * traits and every version 1 look is also a version 2 look.
 */
export interface Genes {
  mood: number
  eyes: number
  mouth: number
  body: number
  trim: number
  palette: number
}

export type Generation = 1 | 2

const mod = (v: number, m: number) => ((v % m) + m) % m

/** The x in 0..∏m with x ≡ rᵢ (mod mᵢ), for pairwise coprime mᵢ. */
function crt(pairs: ReadonlyArray<readonly [r: number, m: number]>) {
  let x = 0
  let step = 1
  for (const [r, m] of pairs) {
    while (x % m !== r) x += step
    step *= m
  }
  return x
}

/** x with a·x ≡ v (mod m), a coprime to m */
const divide = (v: number, a: number, m: number) => {
  let x = 0
  while (mod(a * x - v, m) !== 0) x++
  return x
}

/* ---------------- agent id → genes ---------------- */

/** 53-bit string hash (cyrb53) over UTF-16 units. */
export function hashId(s: string, seed = 0) {
  let a = 0xdeadbeef ^ seed
  let b = 0x41c6ce57 ^ seed
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return 4294967296 * (2097151 & b) + (a >>> 0)
}

/** Ids that look the same are the same: Unicode NFC, outer spaces ignored. Case counts. */
export const normalizeId = (id: string) => id.normalize('NFC').trim()

// Crockford base32: no i, l, o, u, so a code survives being read aloud
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'
const checkDigit = (payload: string) => ALPHABET[hashId(payload, 1) % 32]

interface Rules {
  prefix: string
  /** list lengths; pairwise coprime within the face axis and within the look axis */
  sizes: Genes
  /** how far one cell down / sideways moves a gene. Face genes ignore rows, bodies ignore columns. */
  stride: { eyes: number; mouth: number; body: number; trim: readonly [row: number, col: number]; palette: readonly [row: number, col: number] }
  /** base32 digits before the check digit */
  digits: number
  /** odd multiplier and its inverse mod 32^digits: neighbouring cells get unrelated codes */
  mul: number
  inv: number
}

export interface Protocol {
  prefix: string
  cols: number
  rows: number
  variants: number
  genesAt(col: number, row: number): Genes
  /** inverse of `genesAt`, with 0 ≤ col < cols and 0 ≤ row < rows */
  cellOf(g: Genes): [col: number, row: number]
  ofId(id: string): Genes
  encode(g: Genes): string
  /** genes of a short code, or null when it is not one (wrong shape, typo, out of range) */
  decode(code: string): Genes | null
}

function protocol({ prefix, sizes: n, stride: s, digits, mul, inv }: Rules): Protocol {
  const cols = n.mood * n.eyes * n.mouth
  const rows = n.body * n.trim * n.palette
  const variants = cols * rows
  const space = 32 ** digits
  const mulMod = (a: number, b: number) => Number((BigInt(a) * BigInt(b)) % BigInt(space))
  const shape = new RegExp(`^${prefix}([0-9a-hjkmnp-tv-z]{${digits}})([0-9a-hjkmnp-tv-z])$`)

  const genesAt = (col: number, row: number): Genes => {
    const i = mod(col, cols)
    const j = mod(row, rows)
    return {
      mood: i % n.mood,
      eyes: (i * s.eyes) % n.eyes,
      mouth: (i * s.mouth) % n.mouth,
      body: (j * s.body) % n.body,
      trim: (j * s.trim[0] + i * s.trim[1]) % n.trim,
      palette: (j * s.palette[0] + i * s.palette[1]) % n.palette,
    }
  }
  const cellOf = (g: Genes): [number, number] => {
    const i = crt([[g.mood, n.mood], [divide(g.eyes, s.eyes, n.eyes), n.eyes], [divide(g.mouth, s.mouth, n.mouth), n.mouth]])
    const j = crt([
      [divide(g.body, s.body, n.body), n.body],
      [divide(g.trim - i * s.trim[1], s.trim[0], n.trim), n.trim],
      [divide(g.palette - i * s.palette[1], s.palette[0], n.palette), n.palette],
    ])
    return [i, j]
  }
  const nth = (k: number) => genesAt(Math.floor(k / rows), k % rows)

  return {
    prefix, cols, rows, variants, genesAt, cellOf,
    ofId: (id) => nth(hashId(normalizeId(id)) % variants),
    encode(g) {
      const [i, j] = cellOf(g)
      let v = mulMod(i * rows + j, mul)
      let out = ''
      for (let k = 0; k < digits; k++) {
        out = ALPHABET[v % 32] + out
        v = Math.floor(v / 32)
      }
      return prefix + out + checkDigit(out)
    },
    decode(code) {
      const m = shape.exec(code.trim().toLowerCase())
      if (!m || checkDigit(m[1]) !== m[2]) return null
      let v = 0
      for (const c of m[1]) v = v * 32 + ALPHABET.indexOf(c)
      const k = mulMod(v, inv)
      return k < variants ? nth(k) : null
    },
  }
}

export const PROTOCOLS: Record<Generation, Protocol> = {
  1: protocol({
    prefix: 'jj1-',
    sizes: GEN1,
    stride: { eyes: 1, mouth: 1, body: 1, trim: [1, 4], palette: [1, 5] },
    digits: 5, mul: 20588653, inv: 20455781,
  }),
  // the strides scatter what version 2 added all over the wall instead of at the far end of each list
  2: protocol({
    prefix: 'jj2-',
    sizes: { mood: MOODS.length, eyes: EYES.length, mouth: MOUTHS.length, body: BODIES.length, trim: TRIMS.length, palette: PALETTES.length },
    stride: { eyes: 7, mouth: 4, body: 25, trim: [8, 11], palette: [12, 5] },
    digits: 6, mul: 758734117, inv: 84506285,
  }),
}
