import { BODIES, EYES, MOODS, MOUTHS, PALETTES, TRIMS } from './traits'

/**
 * Identity protocol, version 1. Names, short codes and wall cells are three
 * spellings of the same thing — six gene indices — so each converts to the
 * others exactly.
 *
 * The version is frozen: changing a trait list's length or order, the hash or
 * the packing changes who every agent is, and needs a new prefix (`jj2-`).
 */
export const CODE_PREFIX = 'jj1-'

export interface Genes {
  mood: number
  eyes: number
  mouth: number
  body: number
  trim: number
  palette: number
}

const mod = (v: number, m: number) => ((v % m) + m) % m

// One step sideways moves every face gene by one, one step down every look
// gene. The sizes on an axis are pairwise coprime, so walking an axis visits
// each combination exactly once before it repeats.
export const COLS = MOODS.length * EYES.length * MOUTHS.length
export const ROWS = BODIES.length * TRIMS.length * PALETTES.length
export const VARIANTS = COLS * ROWS

/** Sideways drift of colour and trim, so a row is one outline in many outfits. */
const PALETTE_SKEW = 5
const TRIM_SKEW = 4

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

export function genesAt(col: number, row: number): Genes {
  const i = mod(col, COLS)
  const j = mod(row, ROWS)
  return {
    mood: i % MOODS.length,
    eyes: i % EYES.length,
    mouth: i % MOUTHS.length,
    body: j % BODIES.length,
    trim: (j + i * TRIM_SKEW) % TRIMS.length,
    palette: (j + i * PALETTE_SKEW) % PALETTES.length,
  }
}

/** Inverse of `genesAt`, with 0 ≤ col < COLS and 0 ≤ row < ROWS. */
export function cellOfGenes(g: Genes): [col: number, row: number] {
  const i = crt([[g.mood, MOODS.length], [g.eyes, EYES.length], [g.mouth, MOUTHS.length]])
  const j = crt([
    [g.body, BODIES.length],
    [mod(g.trim - i * TRIM_SKEW, TRIMS.length), TRIMS.length],
    [mod(g.palette - i * PALETTE_SKEW, PALETTES.length), PALETTES.length],
  ])
  return [i, j]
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

export function genesOfId(id: string): Genes {
  const n = hashId(normalizeId(id)) % VARIANTS
  return genesAt(Math.floor(n / ROWS), n % ROWS)
}

/* ---------------- short codes ---------------- */

// Crockford base32: no i, l, o, u, so a code survives being read aloud
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz'
const SPACE = 2 ** 25
// odd multiplier and its inverse mod 2^25: neighbouring cells get unrelated codes
const MUL = 20588653
const INV = 20455781
const mulMod = (a: number, b: number) => Number((BigInt(a) * BigInt(b)) % BigInt(SPACE))

const checkDigit = (payload: string) => ALPHABET[hashId(payload, 1) % 32]

export function encodeGenes(g: Genes) {
  const [i, j] = cellOfGenes(g)
  let v = mulMod(i * ROWS + j, MUL)
  let s = ''
  for (let k = 0; k < 5; k++) {
    s = ALPHABET[v % 32] + s
    v = Math.floor(v / 32)
  }
  return CODE_PREFIX + s + checkDigit(s)
}

/** Genes of a short code, or null when it is not one (wrong shape, typo, out of range). */
export function decodeGenes(code: string): Genes | null {
  const m = /^jj1-([0-9a-hjkmnp-tv-z]{5})([0-9a-hjkmnp-tv-z])$/.exec(code.trim().toLowerCase())
  if (!m || checkDigit(m[1]) !== m[2]) return null
  let v = 0
  for (const c of m[1]) v = v * 32 + ALPHABET.indexOf(c)
  const n = mulMod(v, INV)
  return n < VARIANTS ? genesAt(Math.floor(n / ROWS), n % ROWS) : null
}
