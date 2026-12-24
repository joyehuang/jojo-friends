import type { Character, Palette } from './character'
import { bump, TAU } from './motion'
import { clamp, type Pose } from './pose'
import type { Pt } from './shapes'

/**
 * Gear: everything a character has besides shell, plate, eyes, mouth and dot —
 * ears, hats, glasses, a pencil between the teeth, a companion in the air.
 *
 * A part is a few flat paths in one drawing slot plus an `act`, the small
 * habit it performs. Acts read a shared clock and the character's activity,
 * never a business status directly: at rest (`t = 0`, no work) every status
 * draws the same gear, so status still never changes the character.
 */

export type GearSlot =
  /** under the shell */
  | 'back'
  /** on the shell, clipped to it, under the plate */
  | 'shell'
  /** on the plate, under the features */
  | 'plate'
  /** over the plate, moving with the eyes; may stick out */
  | 'eyes'
  /** in mouth space (0,0 = the mouth's centre), moving with the mouth; may stick out */
  | 'mouth'
  /** over shell and plate, under the status shapes */
  | 'front'

export interface GearLayer {
  d: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
}

export interface GearPart {
  slot: GearSlot
  layers: readonly GearLayer[]
  act?: ActId
  /** phase offset between sibling parts (steam puffs, notes) */
  i?: number
  /** point rotation and scale happen about */
  pivot?: Pt
  /** travel of the `drop` act, in the part's own units */
  drop?: number
  /** motion scale; set when the part is placed */
  k?: number
  /** too fine for ≤ 40 px */
  fine?: boolean
}

export const GEAR_IDS = [
  'cat', 'bunny', 'horns', 'puppy', 'helmet', 'headphones', 'goggles', 'buddy', 'coffee', 'propeller', 'halo',
  'nightcap', 'beret', 'straw', 'shades', 'specs', 'visor', 'patch', 'lashes', 'pencil', 'grass', 'gum', 'fang',
] as const
export type GearId = (typeof GEAR_IDS)[number]

/** Library gear that finds its own seat, or art drawn for one character in its source pixels. */
export type GearDesc = { id: GearId; tone?: string } | { id: 'art'; parts: readonly GearPart[] }

/* ------------------------------------------------------------------ */
/* Acts                                                                 */
/* ------------------------------------------------------------------ */

/** What drives the acts. Statics use GEAR_STILL plus the emotion's own weights. */
export interface GearClock {
  /** seconds; runs faster while working, stands still offline */
  t: number
  /** 0..1 working (animated only) */
  work: number
  /** 0..1 the `think` / `focus` faces */
  think: number
  focus: number
}
export const GEAR_STILL: GearClock = { t: 0, work: 0, think: 0, focus: 0 }

interface Move {
  x?: number
  y?: number
  rot?: number
  sx?: number
  sy?: number
  o?: number
}

const sin = (t: number, period: number, phase = 0) => Math.sin((t / period + phase) * TAU)
const frac = (v: number) => v - Math.floor(v)
/** a quick double flick, once per period */
const flick = (t: number, period: number, at: number) => bump(t % period, at, 0.22) + 0.7 * bump(t % period, at + 0.26, 0.2)
/** something rising and fading, one third of a cycle apart */
const rise = (t: number, i: number, period: number) => frac(t / period + 0.22 + i / 3)

interface Mood extends GearClock {
  /** 0..1 how startled the face is */
  startled: number
  /** 0..1 how far the mouth has left its resting line */
  mouthing: number
}

const ACTS = {
  sway: ({ t, work, think }, i) => ({ rot: 3 * sin(t, 3.6, i / 2) + 7 * work * sin(t, 1.1, i / 2) - 9 * think }),
  /** the tip runs in a circle while working */
  whirl: ({ t, work, think }) => ({ rot: (3 + 15 * work) * sin(t, 1.5), sy: 1 + (0.02 + 0.13 * work) * (Math.cos((t / 1.5) * TAU) - 1) / 2, y: -4 * think }),
  earL: ({ t, work, think, startled }) => ({ rot: -9 * flick(t, 4.3, 1.2) - 7 * work * Math.max(0, sin(t, 0.9)) - 6 * think, sy: 1 + 0.08 * startled }),
  earR: ({ t, work, think, startled }) => ({ rot: 9 * flick(t, 5.1, 3) + 7 * work * Math.max(0, -sin(t, 0.9)) + 20 * think, sy: 1 + 0.08 * startled }),
  /** ears hanging from the top of the head; they lift outwards to think */
  flopL: ({ t, work, think, startled }) => ({ rot: 7 * flick(t, 4.3, 1.2) + 5 * work * Math.max(0, sin(t, 0.9)) + 16 * think + 12 * startled }),
  flopR: ({ t, work, think, startled }) => ({ rot: -7 * flick(t, 5.1, 3) - 5 * work * Math.max(0, -sin(t, 0.9)) - 30 * think - 12 * startled }),
  wag: ({ t, work }) => ({ rot: (4 + 9 * work) * sin(t, 1.3) }),
  steam: ({ t, work }, i) => {
    const p = rise(t, i, 3)
    return { x: 9 * sin(p, 0.9, i / 3), y: -58 * p, sx: 0.7 + 0.5 * p, sy: 0.7 + 0.5 * p, o: Math.sin(Math.PI * p) * (0.8 + 0.2 * work) }
  },
  note: ({ t, work }, i) => {
    const p = rise(t, i, 2.6)
    return { x: 14 * sin(p, 1, i / 3), y: -(46 + 26 * work) * p, rot: 14 * sin(p, 0.8), sx: 0.75 + 0.3 * p, sy: 0.75 + 0.3 * p, o: Math.sin(Math.PI * p) }
  },
  /** nods to the beat */
  beat: ({ t, work }) => ({ y: 3 * work * Math.abs(sin(t, 1.2)), rot: 1.6 * work * sin(t, 1.2) }),
  float: ({ t, work, think }, i) => ({ x: 5 * sin(t, 4.7, i / 3) + 30 * work * sin(t, 2.4), y: -8 * Math.abs(sin(t, 3.4, i / 3)) - 14 * work * Math.abs(sin(t, 1.2)), rot: 4 * sin(t, 4.1) + 12 * think }),
  prop: ({ t }) => ({ sx: Math.cos((t / 0.9) * TAU) }),
  chew: ({ t, work, think }) => ({ rot: 2.5 * sin(t, 2.8) + 7 * work * sin(t, 0.7) - 8 * think }),
  puff: ({ t, think, mouthing }) => {
    const s = (1 + 0.1 * sin(t, 2.9) + 0.28 * think) * (1 - 0.72 * mouthing)
    return { sx: s, sy: s }
  },
  twinkle: ({ t, work, think }, i) => {
    const s = 1 + (0.16 + 0.14 * work) * sin(t, 1.9, i / 3) + 0.2 * think
    return { sx: s, sy: s, rot: 8 * sin(t, 3.7, i / 3) }
  },
  sweat: ({ t, work }) => {
    const p = frac(t / (2.8 - 0.6 * work) + 0.3)
    return { y: 62 * p * p, sx: 0.8 + 0.2 * p, sy: 0.8 + 0.3 * p, o: p < 0.12 ? p / 0.12 : p > 0.78 ? (1 - p) / 0.22 : 1 }
  },
  hop: ({ t, work, think }) => ({ y: -(3 + 20 * work) * Math.abs(sin(t, 1.7)), rot: 2 * sin(t, 3.4) + 9 * think }),
  /** slides down over the eyes for the `focus` face */
  drop: ({ t, focus, startled }, _i, drop) => ({ y: drop * focus - 10 * startled + 1.5 * (1 - focus) * sin(t, 3.6) }),
  /** slips down the nose to look over the rim */
  slip: ({ think, startled }, _i, drop) => ({ y: drop * Math.max(startled, 0.45 * think), rot: 5 * startled - 3 * think }),
  glint: ({ t }, i) => ({ o: 0.4 + 0.6 * bump(t % 3.6, 1.6 + 0.12 * i, 0.7) }),
  flap: ({ t, work, think }) => ({ sx: 1 - 0.1 * flick(t, 4.6, 1.4) - 0.14 * work * Math.abs(sin(t, 1)) - 0.12 * think, sy: 1 - 0.1 * flick(t, 4.6, 1.4) - 0.14 * work * Math.abs(sin(t, 1)) - 0.12 * think }),
  glow: ({ t, work, think }) => {
    const s = 1 + 0.03 * sin(t, 2.6) + 0.1 * think + 0.05 * work * sin(t, 0.8)
    return { sx: s, sy: s, o: 0.55 + 0.45 * Math.max(think, work) }
  },
  spin: ({ t }) => ({ rot: (t * 24) % 360 }),
  swim: ({ t }) => {
    // sx passes through 0 at both ends: the fish turns round
    const c = Math.cos((t / 5.2 + 0.09) * TAU)
    return { x: 92 * sin(t, 5.2, 0.09), y: 6 * sin(t, 1.7), sx: clamp(c * 3.2, -1, 1) }
  },
  /** only while working */
  rain: ({ t, work }, i) => {
    const p = frac(t / 0.9 + i / 3)
    return { y: 74 * p, o: work * Math.sin(Math.PI * p) }
  },
  caret: ({ t }) => ({ o: t % 1.1 < 0.62 ? 1 : 0 }),
  thump: ({ t, work }) => {
    const b = bump(t % 1.5, 0.3, 0.3) * work
    return { sx: 1 + 0.22 * b, sy: 1 + 0.22 * b, rot: -8 * b }
  },
  melt: ({ t }) => ({ y: 5 * (1 - Math.cos((t / 4.4) * TAU)) / 2, sy: 1 + 0.05 * (1 - Math.cos((t / 4.4) * TAU)) / 2 }),
} satisfies Record<string, (m: Mood, i: number, drop: number) => Move>

export type ActId = keyof typeof ACTS

const f = (n: number) => (Math.abs(n) < 1e-4 ? '0' : String(Math.round(n * 100) / 100))

/** SVG attributes of one part at this moment. `pose` is in shared units, before the rig. */
export function gearAttrs(part: GearPart, clock: GearClock, pose: Pose): Record<string, string> {
  if (!part.act) return {}
  const mood: Mood = {
    ...clock,
    startled: clamp((-pose.lBrowDy - 20) / 5, 0, 1) * clamp(pose.brow, 0, 1),
    mouthing: clamp((Math.max(Math.abs(pose.mU1), Math.abs(pose.mL1)) - 8) / 14, 0, 1),
  }
  const act = ACTS[part.act] as (m: Mood, i: number, drop: number) => Move
  const m = act(mood, part.i ?? 0, part.drop ?? 0)
  const k = part.k ?? 1
  const [px, py] = part.pivot ?? [0, 0]
  const x = (m.x ?? 0) * k, y = (m.y ?? 0) * k
  const out: Record<string, string> = {
    transform:
      `translate(${f(px + x)},${f(py + y)}) rotate(${f(m.rot ?? 0)}) scale(${f(m.sx ?? 1)},${f(m.sy ?? 1)}) translate(${f(-px)},${f(-py)})`,
  }
  if (m.o !== undefined) out.opacity = f(clamp(m.o, 0, 1))
  return out
}

/* ------------------------------------------------------------------ */
/* Eye and mouth glyphs                                                 */
/* ------------------------------------------------------------------ */

const polar = (r: number, deg: number) => `${f(r * Math.cos((deg * Math.PI) / 180))},${f(r * Math.sin((deg * Math.PI) / 180))}`
const burst = (n: number, inner: number) =>
  `M${Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? inner : 100, -90 + (i * 180) / n)).join(' L')} Z`

/** Eyes that are not capsules, in a ±100 box. Even-odd filled; a thin outline of the same colour rounds the corners. */
export const EYE_GLYPHS = {
  star: burst(5, 50),
  spark: 'M0,-100 C10,-34 34,-10 100,0 C34,10 10,34 0,100 C-10,34 -34,10 -100,0 C-34,-10 -10,-34 0,-100 Z',
  heart: 'M0,88 C-40,54 -98,18 -98,-32 C-98,-88 -30,-104 0,-52 C30,-104 98,-88 98,-32 C98,18 40,54 0,88 Z',
  ring: 'M-94,0 A94,94 0 1 1 94,0 A94,94 0 1 1 -94,0 Z M-54,0 A54,54 0 1 0 54,0 A54,54 0 1 0 -54,0 Z M-22,-4 A24,24 0 1 1 26,-4 A24,24 0 1 1 -22,-4 Z',
  pixel: 'M-50,-100 H50 V-50 H100 V50 H50 V100 H-50 V50 H-100 V-50 H-50 Z M0,-50 V0 H50 V-50 Z',
} as const
export type EyeGlyph = keyof typeof EYE_GLYPHS

/** Resting mouths that are not a bar, as strokes in a ±100 wide box. They give way as soon as the mouth curves or opens. */
export const MOUTH_GLYPHS = {
  cat: 'M-88,-26 C-84,34 -10,40 0,-22 C10,40 84,34 88,-26',
  wavy: 'M-92,8 C-70,-34 -48,-34 -30,2 C-14,34 10,34 28,0 C46,-34 70,-30 92,8',
} as const
export type MouthGlyph = keyof typeof MOUTH_GLYPHS

/* ------------------------------------------------------------------ */
/* Path helpers                                                         */
/* ------------------------------------------------------------------ */

export const ellipse = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${f(cx - rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 1 ${f(cx + rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 1 ${f(cx - rx)},${f(cy)} Z`

export const box = (x: number, y: number, w: number, h: number, r: number) => {
  const q = Math.min(r, w / 2, h / 2)
  const a = `A${f(q)},${f(q)} 0 0 1`
  return `M${f(x + q)},${f(y)} L${f(x + w - q)},${f(y)} ${a} ${f(x + w)},${f(y + q)} L${f(x + w)},${f(y + h - q)} ${a} ${f(x + w - q)},${f(y + h)} ` +
    `L${f(x + q)},${f(y + h)} ${a} ${f(x)},${f(y + h - q)} L${f(x)},${f(y + q)} ${a} ${f(x + q)},${f(y)} Z`
}

export interface Seat {
  x: number
  y: number
  /** tilt, deg */
  rot: number
  flip: boolean
}

const mover = (seat: Seat, k: number) => {
  const r = (seat.rot * Math.PI) / 180
  const sx = seat.flip ? -k : k
  const c = Math.cos(r), s = Math.sin(r)
  return (x: number, y: number): [number, number] => [x * sx * c - y * k * s + seat.x, x * sx * s + y * k * c + seat.y]
}

/** Moves path data written with absolute M/L/C/Q/H/V/A and relative `a` arcs onto the seat. */
export function place(d: string, seat: Seat, k: number) {
  const move = mover(seat, k)
  const r2 = (n: number) => String(Math.round(n * 100) / 100)
  const pt = (x: number, y: number) => move(x, y).map(r2).join(',')
  let x = 0, y = 0
  return d.replace(/([MLCQHVAaZ])([^MLCQHVAaZ]*)/g, (_, cmd: string, args: string) => {
    const n = (args.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
    if (cmd === 'Z') return 'Z '
    if (cmd === 'H' || cmd === 'V') {
      if (cmd === 'H') x = n[0]
      else y = n[0]
      return `L${pt(x, y)} `
    }
    if (cmd === 'A' || cmd === 'a') {
      let out = ''
      for (let i = 0; i < n.length; i += 7) {
        x = cmd === 'a' ? x + n[i + 5] : n[i + 5]
        y = cmd === 'a' ? y + n[i + 6] : n[i + 6]
        const sweep = seat.flip ? 1 - n[i + 4] : n[i + 4]
        out += `A${r2(n[i] * k)},${r2(n[i + 1] * k)} ${n[i] === n[i + 1] ? 0 : r2(seat.rot)} ${n[i + 3]} ${sweep} ${pt(x, y)} `
      }
      return out
    }
    const pts: string[] = []
    for (let i = 0; i < n.length; i += 2) {
      x = n[i]
      y = n[i + 1]
      pts.push(pt(x, y))
    }
    return `${cmd}${pts.join(' ')} `
  }).trim()
}

function placePart(p: GearPart, seat: Seat, k: number): GearPart {
  return {
    ...p,
    k,
    pivot: mover(seat, k)(...(p.pivot ?? [0, 0])),
    layers: p.layers.map((l) => ({ ...l, d: place(l.d, seat, k), ...(l.strokeWidth ? { strokeWidth: Math.round(l.strokeWidth * k * 100) / 100 } : {}) })),
  }
}

/* ------------------------------------------------------------------ */
/* Seats: where things sit on an outline nobody drew them for           */
/* ------------------------------------------------------------------ */

/** What seating needs to know about a character. */
export type Wearer = Pick<Character, 'shell' | 'face' | 'faceClip' | 'dot' | 'eyeL' | 'eyeR' | 'mouth' | 'palette'>

const outlines = (ch: Wearer) => (ch.faceClip ? [ch.shell.poly] : [ch.shell.poly, ch.face.poly])

/** Highest point of the outline at x (∞ when x misses it). */
function roofAt(poly: readonly Pt[], x: number) {
  let top = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xa, ya] = poly[j], [xb, yb] = poly[i]
    if (xa === xb || (xa - x) * (xb - x) > 0) continue
    top = Math.min(top, ya + ((yb - ya) * (x - xa)) / (xb - xa))
  }
  return top
}

/** Leftmost and rightmost point of the outline at height y. */
function spanAt(ch: Wearer, y: number): [number, number] {
  let x0 = Infinity, x1 = -Infinity
  for (const p of outlines(ch)) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xa, ya] = p[j], [xb, yb] = p[i]
      if (ya === yb || (ya - y) * (yb - y) > 0) continue
      const hit = xa + ((xb - xa) * (y - ya)) / (yb - ya)
      x0 = Math.min(x0, hit)
      x1 = Math.max(x1, hit)
    }
  }
  return [x0, x1]
}

/** Solid horizontal intervals of the outline(s) at height y, merged across polygons. */
function solidSpansAt(ch: Wearer, y: number): Array<[number, number]> {
  const segs: Array<[number, number]> = []
  for (const poly of outlines(ch)) {
    const xs: number[] = []
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xa, ya] = poly[j], [xb, yb] = poly[i]
      if ((ya <= y && yb > y) || (yb <= y && ya > y)) xs.push(xa + ((xb - xa) * (y - ya)) / (yb - ya))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) segs.push([xs[k], xs[k + 1]])
  }
  segs.sort((a, b) => a[0] - b[0])
  const merged: Array<[number, number]> = []
  for (const [a, b] of segs) {
    if (!merged.length || a > merged[merged.length - 1][1] + 1) merged.push([a, b])
    else merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], b)
  }
  return merged
}

export const SEAT_SCALE = 1.42
const HALF = 62

const boundsOf = (ch: Wearer) => {
  const pts = outlines(ch).flat()
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

/** The flattest, highest stretch of the outline that is clear of the signal dot. */
export function topSeat(ch: Wearer): Seat {
  const polys = outlines(ch)
  const roof = (x: number) => Math.min(...polys.map((p) => roofAt(p, x)))
  const { x0, x1 } = boundsOf(ch)
  let best: Seat = { x: (x0 + x1) / 2, y: roof((x0 + x1) / 2), rot: 0, flip: false }
  let score = Infinity
  for (let k = 0; k <= 40; k++) {
    const x = x0 + HALF + ((x1 - x0 - 2 * HALF) * k) / 40
    const a = roof(x - HALF * 0.7), b = roof(x + HALF * 0.7), y = roof(x)
    const gap = Math.hypot(x - ch.dot.cx, y - ch.dot.cy)
    const need = ch.dot.r * 2 + HALF * SEAT_SCALE + 6
    const crowd = Math.max(0, need - gap)
    const s = crowd * 6 + Math.abs(a - b) * 1.6 + (y - ch.shell.box.y0) * 0.5 + Math.abs(x - (x0 + x1) / 2) * 0.16
    if (s < score) {
      score = s
      const tilt = (Math.atan2(b - a, HALF * 1.4) * 180) / Math.PI
      best = { x, y, rot: Math.max(-24, Math.min(24, tilt)), flip: ch.dot.cx > x }
    }
  }
  return best
}

/** Halfway down the side away from the signal dot. */
export function sideSeat(ch: Wearer): Seat {
  const right = ch.dot.cx < (ch.shell.box.x0 + ch.shell.box.x1) / 2
  const y = (ch.face.box.y0 + ch.face.box.y1) / 2 - 10
  const [x0, x1] = spanAt(ch, y)
  return { x: right ? x1 : x0, y, rot: 0, flip: !right }
}

/** Two seats on the top edge for ears and horns: far apart, level, clear of the dot. The second one is mirrored. */
function pairSeats(ch: Wearer): [Seat, Seat] {
  const polys = outlines(ch)
  const roof = (x: number) => Math.min(...polys.map((p) => roofAt(p, x)))
  const { x0, x1, y0 } = boundsOf(ch)
  const w = x1 - x0, h = Math.min(HALF, w * 0.12)
  const spots = Array.from({ length: 33 }, (_, k) => {
    const x = x0 + w * (0.12 + (0.76 * k) / 32)
    const a = roof(x - h * 0.6), b = roof(x + h * 0.6), y = Math.max(roof(x), Math.min(a, b))
    const crowd = Math.max(0, ch.dot.r * 1.5 + h - Math.hypot(x - ch.dot.cx, y - ch.dot.cy))
    return { x, y, tilt: (Math.atan2(b - a, h * 1.2) * 180) / Math.PI, cost: crowd * 5 + (y - y0) * 1.3 + Math.abs(b - a) * 0.6 }
  }).filter((s) => Number.isFinite(s.cost))
  const mid = (x0 + x1) / 2
  let pick = [spots[0], spots[spots.length - 1]]
  let score = Infinity
  for (const l of spots) for (const r of spots) {
    if (r.x - l.x < w * 0.3) continue
    const s = l.cost + r.cost + Math.abs((l.x + r.x) / 2 - mid) * 0.9 + Math.abs(r.x - l.x - w * 0.6) * 0.7 + Math.abs(l.y - r.y) * 0.5
    if (s < score) {
      score = s
      pick = [l, r]
    }
  }
  return pick.map((s, n) => ({ x: s.x, y: s.y + 8, rot: clamp(s.tilt, -26, 26), flip: n === 1 })) as [Seat, Seat]
}

/* ------------------------------------------------------------------ */
/* The wardrobe                                                         */
/* ------------------------------------------------------------------ */

type Cut = (ch: Wearer, C: Palette, tone: string | undefined) => GearPart[]

const GOLD = '#f5bd3d'
const CORAL = '#fe6a4a'
const NIGHT = '#23243a'

const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const A = p(a), B = p(b)
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

const top = (ch: Wearer, parts: GearPart[]) => {
  const s = topSeat(ch)
  return parts.map((p) => placePart(p, s, SEAT_SCALE))
}
const pair = (ch: Wearer, l: GearPart, r: GearPart = l, acts: readonly [ActId, ActId] = ['earL', 'earR']) => {
  const [a, b] = pairSeats(ch)
  return [placePart({ ...l, act: acts[0] }, a, SEAT_SCALE), placePart({ ...r, act: acts[1] }, b, SEAT_SCALE)]
}

const CAT = 'M-56,44 L-50,-60 Q-46,-84 -26,-70 L58,-10 L60,44 Z'
const CAT_IN = 'M-34,30 L-32,-34 Q-30,-46 -20,-40 L30,-4 L30,30 Z'
const LONG = 'M-36,44 C-54,-40 -52,-150 -12,-156 C32,-156 40,-40 36,44 Z'
const LONG_IN = 'M-14,30 C-28,-40 -28,-122 -10,-126 C10,-124 18,-40 14,30 Z'
const FOLD = 'M-34,44 C-48,-26 -44,-78 -8,-88 C28,-94 40,-20 36,44 Z'
const FOLD_TIP = 'M-32,-66 C-20,-104 34,-108 66,-76 C96,-46 96,-4 76,4 C50,10 22,-34 -26,-44 C-36,-48 -36,-56 -32,-66 Z'

/** Glasses geometry shared by everything worn on the eyes, in plate space. */
function eyewear(ch: Wearer) {
  const { eyeL: l, eyeR: r, face } = ch
  const dx = (r.cx - l.cx) / 2
  const stacked = Math.abs(dx) < 40
  const R = clamp(Math.max(l.h, r.h, l.w, r.w) * 0.62, 44, Math.max(44, Math.min(Math.abs(dx) * 0.92, 92)))
  return { l, r, dx, R, cx: (l.cx + r.cx) / 2, cy: (l.cy + r.cy) / 2, stacked, face: face.box }
}

const plateWidth = (ch: Wearer) => ch.face.box.x1 - ch.face.box.x0

const WARDROBE: Record<GearId, Cut> = {
  /* ---- on the outline ---- */
  cat: (ch, C, tone = '#ffb3a6') => pair(ch, { slot: 'back', layers: [{ d: CAT, fill: C.shell }, { d: CAT_IN, fill: tone }] }),
  bunny: (ch, C, tone = '#ffc2cb') => pair(
    ch,
    { slot: 'back', layers: [{ d: LONG, fill: C.shell }, { d: LONG_IN, fill: tone }] },
    { slot: 'back', layers: [{ d: FOLD, fill: mix(C.shell, '#000000', 0.07) }, { d: FOLD_TIP, fill: C.shell }] },
  ),
  horns: (ch, _C, tone = '#ff7d5c') => pair(ch, {
    slot: 'back',
    layers: [{ d: 'M-36,40 C-40,-14 -38,-48 -64,-78 C-8,-80 38,-34 36,40 Z', fill: tone }, { d: 'M-34,2 C-12,-14 12,-12 34,0 L36,24 C10,8 -14,8 -36,24 Z', fill: mix(tone, '#000000', 0.14) }],
  }),
  puppy: (ch, C, tone = mix(C.shell, '#3a1f14', 0.34)) => pair(ch, {
    slot: 'front',
    layers: [{ d: 'M26,-16 C-10,-44 -62,-30 -74,30 C-82,76 -72,112 -48,112 C-20,112 -18,66 2,40 C14,24 34,8 26,-16 Z', fill: tone }],
  }, undefined, ['flopL', 'flopR']),
  helmet: (ch, _C, tone = '#eef4ff') => {
    const pts = outlines(ch).flat()
    const b = boundsOf(ch)
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2
    const R = Math.max(...pts.map(([x, y]) => Math.hypot(x - cx, y - cy))) + 20
    const w = R * 1.1
    return [
      { slot: 'back', layers: [{ d: ellipse(cx, cy, R), fill: '#a9cdf5', opacity: 0.4 }] },
      { slot: 'front', layers: [
        { d: ellipse(cx, cy, R), stroke: tone, strokeWidth: 26 },
        { d: ellipse(cx, cy, R + 13), stroke: '#8fa3cf', strokeWidth: 6 },
        { d: box(cx - w / 2, cy + R - 40, w, 62, 31), fill: tone, stroke: '#8fa3cf', strokeWidth: 6 },
        { d: ellipse(cx - w * 0.3, cy + R - 9, 11), fill: CORAL },
        { d: ellipse(cx - w * 0.17, cy + R - 9, 11), fill: '#5fc4a6' },
      ] },
      { slot: 'front', act: 'glint', layers: [{ d: `M${f(cx + R * 0.5)},${f(cy - R * 0.68)} A${f(R * 0.85)},${f(R * 0.85)} 0 0 1 ${f(cx + R * 0.8)},${f(cy - R * 0.22)}`, stroke: '#ffffff', strokeWidth: 22 }] },
    ]
  },
  headphones: (ch, _C, tone = CORAL) => {
    const y = (ch.face.box.y0 + ch.face.box.y1) / 2 - 10
    const [x0, x1] = spanAt(ch, y)
    const roof = boundsOf(ch).y0 - 34
    const rx = (x1 - x0) / 2 + 6
    const cup = (x: number, flip: boolean): GearPart => placePart({
      slot: 'front', act: 'beat',
      layers: [{ d: box(-34, -62, 62, 124, 28), fill: tone }, { d: box(-34, -46, 26, 92, 13), fill: mix(tone, '#000000', 0.18) }],
    }, { x, y, rot: 0, flip }, SEAT_SCALE)
    const note = (i: number): GearPart => placePart({
      slot: 'front', act: 'note', i, fine: true,
      layers: [{ d: `${ellipse(-8, 6, 11, 9)} M0,6 L0,-28 L20,-34 L20,-22 L6,-18 L6,6 Z`, fill: tone }],
    }, { x: (x0 + x1) / 2 + rx * (i === 0 ? 0.62 : i === 1 ? 0.86 : 0.4), y: roof - 4, rot: 0, flip: false }, 1.3)
    return [
      { slot: 'back', layers: [{ d: `M${f(x0 - 4)},${f(y)} L${f(x0 - 4)},${f((roof + y) / 2)} C${f(x0 - 4)},${f(roof - 14)} ${f(x1 + 4)},${f(roof - 14)} ${f(x1 + 4)},${f((roof + y) / 2)} L${f(x1 + 4)},${f(y)}`, stroke: NIGHT, strokeWidth: 30 }] },
      cup(x0, true), cup(x1, false), note(0), note(1),
    ]
  },
  goggles: (ch, _C, tone = '#ffb84a') => {
    const e = eyewear(ch)
    const idealR = clamp(e.R * 1.02, 58, 82)
    const dot = ch.dot
    const away = dot.cx < e.cx ? 1 : -1
    const yTop = boundsOf(ch).y0
    let fit: { cx: number; y: number; R: number; dx: number; span: [number, number] } | null = null
    search: for (const scale of [1, 0.88, 0.78, 0.68, 0.58]) {
      const R = Math.max(42, idealR * scale)
      const rimR = R + 10
      const dx = clamp(Math.abs(e.dx), R * 1.04, R * 1.28)
      const yStart = yTop + R * 0.62
      const yEnd = e.cy + 4
      for (let step = 0; step <= 24; step++) {
        const y = yStart + ((yEnd - yStart) * step) / 24
        const spans = solidSpansAt(ch, y)
        for (const shift of [0, 20, 40, 60, -20, -40]) {
          const cx = e.cx + away * shift
          const l1 = cx - dx, l2 = cx + dx
          if (l1 - rimR < 210 || l2 + rimR > 1070 || y - rimR < 180 || y + rimR > 1040) continue
          const d1 = Math.hypot(dot.cx - l1, dot.cy - y)
          const d2 = Math.hypot(dot.cx - l2, dot.cy - y)
          const db = Math.hypot(dot.cx - clamp(dot.cx, l1, l2), dot.cy - y)
          if (d1 < rimR + dot.r + 12 || d2 < rimR + dot.r + 12 || db < 16 + dot.r + 10) continue
          const span = spans.find(([a, b]) => a <= l1 + R * 0.35 && b >= l2 - R * 0.35)
          if (!span) continue
          fit = { cx, y, R, dx, span }
          break search
        }
      }
    }
    const { cx, y, R, dx, span } = fit ?? {
      cx: e.cx, y: e.cy, R: Math.max(42, idealR * 0.65), dx: Math.max(44, Math.min(Math.abs(e.dx), 56)),
      span: [e.cx - Math.abs(e.dx), e.cx + Math.abs(e.dx)] as [number, number],
    }
    const l1 = cx - dx, l2 = cx + dx
    const nearDot = Math.abs(dot.cy - y) < dot.r + 24
    let leftEnd = span[0] + 12
    let rightEnd = span[1] - 12
    if (nearDot && dot.cx < l1) leftEnd = Math.max(leftEnd, dot.cx + dot.r + 16)
    if (nearDot && dot.cx > l2) rightEnd = Math.min(rightEnd, dot.cx - dot.r - 16)
    const straps: GearLayer[] = []
    if (leftEnd < l1 - R + 6) straps.push({ d: `M${f(leftEnd)},${f(y)} L${f(l1 - R + 6)},${f(y)}`, stroke: NIGHT, strokeWidth: 26 })
    if (rightEnd > l2 + R - 6) straps.push({ d: `M${f(l2 + R - 6)},${f(y)} L${f(rightEnd)},${f(y)}`, stroke: NIGHT, strokeWidth: 26 })
    const lens = (x: number): GearLayer[] => [
      { d: ellipse(x, y, R), fill: '#bfe9ff', opacity: 0.62 }, { d: ellipse(x, y, R), stroke: tone, strokeWidth: 20 },
      { d: `M${f(x - R * 0.5)},${f(y - R * 0.12)} A${f(R * 0.55)},${f(R * 0.55)} 0 0 1 ${f(x - R * 0.1)},${f(y - R * 0.52)}`, stroke: '#ffffff', strokeWidth: 12 },
    ]
    return [
      { slot: 'front', act: 'drop', drop: Math.max(0, e.cy - y), pivot: [cx, y], layers: [
        ...straps,
        ...lens(l1), ...lens(l2),
        { d: box(cx - Math.max(14, dx - R + 6), y - 10, Math.max(28, (dx - R + 6) * 2), 20, 10), fill: tone },
      ] },
    ]
  },
  buddy: (ch, C, tone = C.face) => {
    const b = boundsOf(ch)
    const right = ch.dot.cx < (b.x0 + b.x1) / 2
    const ink = tone === C.face ? C.ink : NIGHT
    return [placePart({
      slot: 'front', act: 'float', pivot: [0, 0],
      layers: [
        { d: 'M-34,30 C-28,48 28,48 34,30 Z', fill: mix(tone, '#000000', 0.12) },
        { d: box(-44, -40, 88, 78, 32), fill: tone, stroke: C.shell, strokeWidth: 7 },
        { d: `${ellipse(-15, -4, 6.5, 10)} ${ellipse(15, -4, 6.5, 10)}`, fill: ink },
        { d: 'M-7,15 Q0,22 7,15', stroke: ink, strokeWidth: 5 },
        { d: ellipse(0, -48, 9), fill: C.dot },
      ],
    }, { x: right ? b.x1 + 6 : b.x0 - 6, y: b.y0 - 26, rot: right ? 8 : -8, flip: false }, SEAT_SCALE)]
  },
  coffee: (ch, _C, tone = '#ffffff') => {
    const b = boundsOf(ch)
    const right = ch.dot.cx < (b.x0 + b.x1) / 2
    const seat: Seat = { x: right ? b.x1 - 6 : b.x0 + 6, y: b.y1 - 78, rot: 0, flip: !right }
    const puff = (i: number): GearPart => placePart({ slot: 'front', act: 'steam', i, fine: true, pivot: [i * 14 - 14, -46], layers: [{ d: `M${i * 14 - 14},-40 C${i * 14 - 28},-54 ${i * 14},-62 ${i * 14 - 14},-78`, stroke: '#b9b3c9', strokeWidth: 8 }] }, seat, SEAT_SCALE)
    return [
      placePart({ slot: 'front', act: 'beat', layers: [
        { d: 'M34,-18 C66,-22 66,30 30,26', stroke: '#d9d2c3', strokeWidth: 11 },
        { d: 'M-42,-34 L42,-34 L36,38 Q34,52 20,52 L-20,52 Q-34,52 -36,38 Z', fill: tone, stroke: '#d9d2c3', strokeWidth: 5 },
        { d: ellipse(0, -34, 40, 9), fill: '#6b3f2a' },
        { d: 'M0,24 C-10,14 -20,8 -18,-4 C-16,-14 -4,-14 0,-4 C4,-14 16,-14 18,-4 C20,8 10,14 0,24 Z', fill: CORAL },
      ] }, seat, SEAT_SCALE),
      puff(0), puff(1), puff(2),
    ]
  },
  propeller: (ch, _C, tone = '#3f8fe0') => top(ch, [
    { slot: 'back', layers: [{ d: 'M-62,20 C-62,-50 62,-50 62,20 Z', fill: tone }, { d: 'M-20,20 C-22,-24 -10,-34 0,-34 C10,-34 22,-24 20,20 Z', fill: GOLD }, { d: 'M0,-30 L0,-60', stroke: NIGHT, strokeWidth: 9 }] },
    { slot: 'back', act: 'prop', pivot: [0, -62], layers: [{ d: 'M0,-62 C-20,-84 -72,-80 -74,-62 C-72,-46 -20,-44 0,-62 Z', fill: CORAL }, { d: 'M0,-62 C20,-84 72,-80 74,-62 C72,-46 20,-44 0,-62 Z', fill: '#5fc4a6' }, { d: ellipse(0, -62, 9), fill: NIGHT }] },
  ]),
  halo: (ch, _C, tone = '#ffc93c') => {
    const b = boundsOf(ch)
    const x = clamp((b.x0 + b.x1) / 2 + (ch.dot.cx < (b.x0 + b.x1) / 2 ? 60 : -60), b.x0 + 120, b.x1 - 120)
    return [placePart({ slot: 'front', act: 'float', i: 1, layers: [{ d: ellipse(0, 0, 74, 21), stroke: tone, strokeWidth: 15 }, { d: 'M-56,-12 C-30,-22 10,-24 34,-18', stroke: '#fff3c4', strokeWidth: 5 }] }, { x, y: b.y0 - 66, rot: 0, flip: false }, SEAT_SCALE)]
  },
  nightcap: (ch, _C, tone = '#6d7fe0') => top(ch, [
    { slot: 'front', act: 'sway', pivot: [0, 6], layers: [
      { d: 'M-66,8 C-60,-54 -8,-96 48,-78 C82,-66 104,-34 104,2 C84,-22 66,-30 54,-24 C64,-10 66,0 66,8 Z', fill: tone },
      { d: 'M-40,-38 C-24,-58 -8,-68 8,-72 C24,-50 34,-20 34,6 L8,6 C2,-16 -16,-32 -40,-38 Z', fill: mix(tone, '#ffffff', 0.28) },
      { d: ellipse(104, 8, 17), fill: '#ffffff' },
    ] },
    { slot: 'front', layers: [{ d: box(-76, -8, 152, 30, 15), fill: '#ffffff' }] },
  ]),
  beret: (ch, _C, tone = '#e14b4b') => top(ch, [
    { slot: 'front', act: 'sway', pivot: [0, 10], layers: [
      { d: 'M6,-46 L14,-66', stroke: mix(tone, '#000000', 0.25), strokeWidth: 11 },
      { d: 'M-88,-4 C-92,-52 -20,-62 24,-54 C70,-48 82,-18 66,8 C40,22 -72,24 -88,-4 Z', fill: tone },
      { d: 'M-52,10 C-20,18 30,18 62,8 C60,20 54,24 46,26 C20,32 -20,32 -42,26 C-50,24 -52,18 -52,10 Z', fill: mix(tone, '#000000', 0.25) },
    ] },
  ]),
  straw: (ch, _C, tone = '#f0cd7c') => top(ch, [
    { slot: 'front', act: 'sway', pivot: [0, 10], layers: [
      { d: 'M-52,8 C-56,-62 -30,-74 0,-74 C30,-74 56,-62 52,8 Z', fill: tone },
      { d: 'M-54,-14 C-20,-2 20,-2 54,-14 L54,8 L-54,8 Z', fill: CORAL },
      { d: 'M-104,8 C-70,-10 70,-10 104,8 C108,22 60,32 0,32 C-60,32 -108,22 -104,8 Z', fill: mix(tone, '#a86a1c', 0.12) },
      { d: 'M-76,12 C-30,2 30,2 76,12', stroke: mix(tone, '#a86a1c', 0.4), strokeWidth: 4 },
    ] },
  ]),

  /* ---- on the eyes ---- */
  shades: (ch, _C, tone = NIGHT) => {
    const { l, r, R, cy, face, cx } = eyewear(ch)
    const h = R * 1.16, w = R * 1.16
    const lens = (x: number) => `M${f(x - w)},${f(cy - h * 0.62)} L${f(x + w)},${f(cy - h * 0.62)} L${f(x + w * 0.9)},${f(cy + h * 0.2)} C${f(x + w * 0.8)},${f(cy + h * 0.86)} ${f(x - w * 0.8)},${f(cy + h * 0.86)} ${f(x - w * 0.9)},${f(cy + h * 0.2)} Z`
    const glint = (x: number): GearLayer => ({ d: `M${f(x - w * 0.5)},${f(cy + h * 0.24)} L${f(x - w * 0.02)},${f(cy - h * 0.34)}`, stroke: '#ffffff', strokeWidth: 13, opacity: 0.85 })
    return [{
      slot: 'eyes', act: 'slip', drop: h * 0.95, pivot: [cx, cy],
      layers: [
        { d: `M${f(face.x0 + 4)},${f(cy - h * 0.5)} L${f(face.x1 - 4)},${f(cy - h * 0.5)}`, stroke: tone, strokeWidth: 20 },
        { d: `${lens(l.cx)} ${lens(r.cx)}`, fill: tone, stroke: tone, strokeWidth: 14 },
        glint(l.cx), glint(r.cx),
      ],
    }]
  },
  specs: (ch, C, tone = mix(C.ink, C.face, 0.12)) => {
    const { l, r, R, cy, face, cx } = eyewear(ch)
    const q = R * 1.06
    return [{ slot: 'eyes', act: 'slip', drop: R * 0.5, pivot: [cx, cy], layers: [
      { d: `${ellipse(l.cx, cy, q)} ${ellipse(r.cx, cy, q)}`, fill: '#ffffff', opacity: 0.26 },
      { d: `M${f(face.x0 + 6)},${f(cy - 8)} L${f(l.cx - q)},${f(cy - 4)} M${f(r.cx + q)},${f(cy - 4)} L${f(face.x1 - 6)},${f(cy - 8)} M${f(l.cx + q)},${f(cy - 6)} Q${f(cx)},${f(cy - 22)} ${f(r.cx - q)},${f(cy - 6)}`, stroke: tone, strokeWidth: 13 },
      { d: `${ellipse(l.cx, cy, q)} ${ellipse(r.cx, cy, q)}`, stroke: tone, strokeWidth: 15 },
    ] }]
  },
  visor: (ch, C, tone = NIGHT) => {
    const { l, r, R, cy } = eyewear(ch)
    const led = C.dot
    const h = R * 1.02
    // behind the features would hide nothing: the band is drawn over the eyes and lights its own
    return [
      { slot: 'eyes', layers: [{ d: box(l.cx - R * 1.3, cy - h, r.cx - l.cx + R * 2.6, h * 2, h * 0.8), fill: tone }] },
      ...[l.cx, r.cx].map((x, i): GearPart => ({ slot: 'eyes', act: 'glint', i: i * 3, layers: [{ d: box(x - R * 0.42, cy - h * 0.42, R * 0.84, h * 0.84, R * 0.28), fill: led }, { d: box(x - R * 0.24, cy - h * 0.24, R * 0.3, h * 0.3, R * 0.12), fill: '#ffffff', opacity: 0.85 }] })),
    ]
  },
  patch: (ch, _C, tone = NIGHT) => {
    const { r, R, cy, face } = eyewear(ch)
    const q = R * 1.02
    return [{ slot: 'eyes', layers: [
      { d: `M${f(face.x0 + 6)},${f(cy - q * 1.05)} L${f(r.cx)},${f(cy - q * 0.5)} L${f(face.x1 - 6)},${f(cy - q * 0.86)}`, stroke: tone, strokeWidth: 13 },
      { d: `M${f(r.cx - q)},${f(cy - q * 0.72)} L${f(r.cx + q)},${f(cy - q * 0.72)} C${f(r.cx + q * 1.02)},${f(cy + q * 0.5)} ${f(r.cx + q * 0.4)},${f(cy + q)} ${f(r.cx)},${f(cy + q)} C${f(r.cx - q * 0.4)},${f(cy + q)} ${f(r.cx - q * 1.02)},${f(cy + q * 0.5)} ${f(r.cx - q)},${f(cy - q * 0.72)} Z`, fill: tone, stroke: tone, strokeWidth: 10 },
    ] }]
  },
  lashes: (ch, C, tone = C.ink) => {
    const { l, r, R } = eyewear(ch)
    const lash = (e: typeof l, s: 1 | -1) => {
      const x = e.cx + s * e.w * 0.3, y = e.cy - e.h / 2 + e.w * 0.24, q = Math.max(24, R * 0.42)
      return `M${f(x)},${f(y)} L${f(x + s * q)},${f(y - q * 0.62)} M${f(x + s * e.w * 0.12)},${f(y + q * 0.42)} L${f(x + s * q * 1.2)},${f(y + q * 0.16)}`
    }
    return [{ slot: 'eyes', fine: true, layers: [{ d: `${lash(l, -1)} ${lash(r, 1)}`, stroke: tone, strokeWidth: 13 }] }]
  },

  /* ---- on the mouth: drawn around (0,0) ---- */
  pencil: (ch, _C, tone = '#ffc23c') => {
    const k = clamp(plateWidth(ch) / 318, 0.8, 1.6)
    const s: Seat = { x: 0, y: 0, rot: -9, flip: false }
    return [placePart({ slot: 'mouth', act: 'chew', layers: [
      { d: 'M-128,-15 L92,-15 L92,15 L-128,15 Z', fill: tone },
      { d: 'M-128,-15 L92,-15 L92,-5 L-128,-5 Z', fill: mix(tone, '#ffffff', 0.35) },
      { d: 'M92,-15 L132,0 L92,15 Z', fill: '#f6dcb4' }, { d: 'M118,-5.500 L132,0 L118,5.500 Z', fill: NIGHT },
      { d: 'M-146,-15 L-126,-15 L-126,15 L-146,15 Z', fill: '#c9cbd8' }, { d: 'M-162,-15 L-146,-15 L-146,15 L-162,15 Q-170,15 -170,6 L-170,-6 Q-170,-15 -162,-15 Z', fill: '#ff8fa0' },
    ] }, s, k)]
  },
  grass: (ch, _C, tone = '#4ea865') => {
    const k = clamp(plateWidth(ch) / 300, 0.9, 1.6)
    return [placePart({ slot: 'mouth', act: 'sway', pivot: [10, 4], layers: [
      { d: 'M8,4 C60,10 112,-14 150,-66', stroke: tone, strokeWidth: 11 },
      { d: 'M150,-66 C140,-96 158,-120 180,-126 C192,-104 182,-76 150,-66 Z', fill: GOLD },
      { d: 'M132,-48 C108,-62 106,-84 114,-100 C136,-94 144,-70 132,-48 Z', fill: '#ffd97a' },
      { d: 'M140,-52 C164,-42 184,-52 194,-68 C176,-82 152,-74 140,-52 Z', fill: '#ffd97a' },
    ] }, { x: 0, y: 0, rot: 0, flip: false }, k)]
  },
  gum: (ch, _C, tone = '#ff8fb8') => {
    const k = clamp(plateWidth(ch) / 390, 0.7, 1.25)
    return [placePart({ slot: 'mouth', act: 'puff', pivot: [0, 0], layers: [
      { d: ellipse(0, 34, 66), fill: tone }, { d: ellipse(0, 34, 66), stroke: mix(tone, '#7a1040', 0.16), strokeWidth: 6 },
      { d: 'M-40,18 C-36,-2 -24,-12 -10,-16', stroke: '#ffffff', strokeWidth: 12, opacity: 0.85 },
    ] }, { x: 0, y: 0, rot: 0, flip: false }, k)]
  },
  fang: (ch, C) => {
    const h = ch.mouth.h, q = Math.max(17, h * 0.6), x = ch.mouth.w * 0.14
    const light = C.ink === '#ffffff' || parseInt(C.ink.slice(1, 3), 16) > 150
    return [{ slot: 'mouth', layers: [{ d: `M${f(x)},${f(h * 0.3)} L${f(x + q * 1.6)},${f(h * 0.3)} L${f(x + q * 0.8)},${f(h * 0.3 + q * 1.8)} Z`, fill: '#ffffff', stroke: light ? '#ffffff' : C.ink, strokeWidth: light ? 4 : 7 }] }]
  },
}

/** Room an item needs around the body: a size cap and a nudge down and away from the item (canvas units). */
export const GEAR_ROOM: Partial<Record<GearId, { size: number; dy: number; dx?: number }>> = {
  cat: { size: 0.84, dy: 52 }, bunny: { size: 0.7, dy: 104 }, horns: { size: 0.84, dy: 56 }, puppy: { size: 0.84, dy: 14 },
  helmet: { size: 0.7, dy: -4 }, headphones: { size: 0.78, dy: 44 }, buddy: { size: 0.78, dy: 66, dx: 34 },
  coffee: { size: 0.84, dy: 0, dx: 30 }, propeller: { size: 0.82, dy: 58 }, halo: { size: 0.8, dy: 62 }, nightcap: { size: 0.82, dy: 56 },
  beret: { size: 0.86, dy: 44 }, straw: { size: 0.82, dy: 52 }, grass: { size: 0.94, dy: 0 },
}

/** Resolves gear onto a built character. `toCanvas` maps source pixels for hand-drawn art. */
export function dress(ch: Wearer, gear: readonly GearDesc[], toCanvas: { s: number; tx: number; ty: number }): GearPart[] {
  return gear.flatMap((g) => {
    if (g.id !== 'art') return WARDROBE[g.id](ch, ch.palette, g.tone)
    return g.parts.map((p) => placePart(p, p.slot === 'mouth' ? { x: 0, y: 0, rot: 0, flip: false } : { x: toCanvas.tx, y: toCanvas.ty, rot: 0, flip: false }, toCanvas.s))
  })
}
