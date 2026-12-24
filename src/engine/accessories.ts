import { shade, type Accessory, type AccessoryLayer, type Character } from '../library/character'
import type { AccessoryId } from './traits'

/**
 * Things worn on the shell. Each is drawn around its own seat (0,0 = the point
 * where it touches the outline, up = -y) and then placed on the character, so
 * one drawing fits every outline.
 */

const f = (n: number) => String(Math.round(n * 100) / 100)

type Art = (ink: string, dot: string) => { behind?: AccessoryLayer[]; front?: AccessoryLayer[] }

const petal = (a: number) => {
  const c = Math.cos(a), s = Math.sin(a)
  const x = c * 29, y = -30 + s * 29
  return `M${f(x - 21)},${f(y)} a21,21 0 1 0 42,0 a21,21 0 1 0 -42,0 Z`
}

const ART: Record<AccessoryId, Art> = {
  sprout: () => ({
    behind: [
      { d: 'M0,24 C2,-8 -2,-30 -4,-52', stroke: '#3f8f57', strokeWidth: 15 },
      { d: 'M-4,-46 C-14,-86 -58,-94 -80,-82 C-74,-50 -38,-34 -4,-46 Z', fill: '#6fbf73' },
      { d: 'M-4,-46 C0,-92 44,-112 76,-102 C76,-62 38,-36 -4,-46 Z', fill: '#4ea865' },
    ],
  }),
  antenna: (ink, dot) => ({
    behind: [
      { d: 'M0,26 C-2,-20 26,-36 22,-76', stroke: ink, strokeWidth: 15 },
      { d: 'M-5,-88 a27,27 0 1 0 54,0 a27,27 0 1 0 -54,0 Z', fill: dot },
    ],
  }),
  bow: () => ({
    front: [
      { d: 'M0,2 C-22,-42 -66,-54 -78,-38 C-88,-18 -88,28 -76,42 C-62,56 -22,40 0,2 Z', fill: '#ee5d73' },
      { d: 'M0,2 C22,-42 66,-54 78,-38 C88,-18 88,28 76,42 C62,56 22,40 0,2 Z', fill: '#ee5d73' },
      { d: 'M-24,-4 C-40,-14 -52,-16 -60,-14 M24,-4 C40,-14 52,-16 60,-14', stroke: '#c93f58', strokeWidth: 8 },
      { d: 'M-20,-14 Q0,-24 20,-14 Q26,2 20,18 Q0,28 -20,18 Q-26,2 -20,-14 Z', fill: '#c93f58' },
    ],
  }),
  party: () => ({
    behind: [
      { d: 'M-56,26 L-7,-78 Q0,-90 7,-78 L56,26 Z', fill: '#5fc4a6' },
      { d: 'M-43,-2 L27,-36 L40,-8 L-16,26 L-56,26 Z', fill: '#ffd36b' },
      { d: 'M-20,-86 a20,20 0 1 0 40,0 a20,20 0 1 0 -40,0 Z', fill: '#fe6a4a' },
    ],
  }),
  crown: () => ({
    behind: [
      { d: 'M-66,26 L-72,-52 Q-72,-62 -62,-56 L-34,-28 L-7,-76 Q0,-86 7,-76 L34,-28 L62,-56 Q72,-62 72,-52 L66,26 Z', fill: '#f5bd3d' },
      { d: 'M-11,-20 a11,11 0 1 0 22,0 a11,11 0 1 0 -22,0 Z', fill: '#fe6a4a' },
    ],
  }),
  // seated on the side of the shell; +x points away from it
  headset: () => ({
    front: [
      { d: 'M6,40 C4,104 -34,128 -74,124', stroke: '#454a63', strokeWidth: 13 },
      { d: 'M-90,124 a16,16 0 1 0 32,0 a16,16 0 1 0 -32,0 Z', fill: '#454a63' },
      { d: 'M-14,-62 H10 A26,26 0 0 1 36,-36 V36 A26,26 0 0 1 10,62 H-14 A22,22 0 0 1 -36,40 V-40 A22,22 0 0 1 -14,-62 Z', fill: '#454a63' },
      { d: 'M-10,-34 a14,14 0 0 1 14,14 V20 a14,14 0 0 1 -28,0 V-20 a14,14 0 0 1 14,-14 Z', fill: '#7fdcc0' },
    ],
  }),
  flower: () => ({
    front: [
      { d: [0, 1, 2, 3, 4].map((k) => petal(-Math.PI / 2 + (k * Math.PI * 2) / 5)).join(' '), fill: '#ffffff', stroke: '#e2d9c4', strokeWidth: 5 },
      { d: 'M-17,-30 a17,17 0 1 0 34,0 a17,17 0 1 0 -34,0 Z', fill: '#f5bd3d' },
    ],
  }),
}

/** Size and room above the outline each item needs, in canvas units at scale 1. */
export const WEAR_FIT = { size: 0.84, dy: 46 }

/** Highest point of the outline at x (or its lowest y ≥ -∞ when x misses it). */
function roofAt(poly: Character['shell']['poly'], x: number) {
  let top = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xa, ya] = poly[j], [xb, yb] = poly[i]
    if (xa === xb || (xa - x) * (xb - x) > 0) continue
    top = Math.min(top, ya + ((yb - ya) * (x - xa)) / (xb - xa))
  }
  return top
}

interface Seat {
  x: number
  y: number
  /** tilt, deg */
  rot: number
  flip: boolean
}

const SCALE = 1.42
const HALF = 62

/** The flattest, highest stretch of the outline that is clear of the signal dot. */
function topSeat(ch: Character): Seat {
  const polys = ch.faceClip ? [ch.shell.poly] : [ch.shell.poly, ch.face.poly]
  const roof = (x: number) => Math.min(...polys.map((p) => roofAt(p, x)))
  const x0 = Math.min(...polys.flatMap((p) => p.map((q) => q[0])))
  const x1 = Math.max(...polys.flatMap((p) => p.map((q) => q[0])))
  let best: Seat = { x: (x0 + x1) / 2, y: roof((x0 + x1) / 2), rot: 0, flip: false }
  let score = Infinity
  for (let k = 0; k <= 40; k++) {
    const x = x0 + HALF + ((x1 - x0 - 2 * HALF) * k) / 40
    const a = roof(x - HALF * 0.7), b = roof(x + HALF * 0.7), y = roof(x)
    const gap = Math.hypot(x - ch.dot.cx, y - ch.dot.cy)
    const need = ch.dot.r * 2 + HALF * SCALE + 6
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
function sideSeat(ch: Character): Seat {
  const right = ch.dot.cx < (ch.shell.box.x0 + ch.shell.box.x1) / 2
  const y = (ch.face.box.y0 + ch.face.box.y1) / 2 - 10
  let x = right ? -Infinity : Infinity
  for (const p of ch.faceClip ? [ch.shell.poly] : [ch.shell.poly, ch.face.poly]) {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xa, ya] = p[j], [xb, yb] = p[i]
      if (ya === yb || (ya - y) * (yb - y) > 0) continue
      const hit = xa + ((xb - xa) * (y - ya)) / (yb - ya)
      x = right ? Math.max(x, hit) : Math.min(x, hit)
    }
  }
  return { x, y, rot: 0, flip: !right }
}

/** Moves path data written with absolute M/L/C/Q/H/V/A and relative `a` arcs onto the seat. */
function place(d: string, seat: Seat, k: number) {
  const r = (seat.rot * Math.PI) / 180
  const sx = seat.flip ? -k : k
  const c = Math.cos(r), s = Math.sin(r)
  const vec = (x: number, y: number) => [x * sx * c - y * k * s, x * sx * s + y * k * c]
  const pt = (x: number, y: number) => {
    const [a, b] = vec(x, y)
    return `${f(a + seat.x)},${f(b + seat.y)}`
  }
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
        out += `A${f(n[i] * k)},${f(n[i + 1] * k)} 0 ${n[i + 3]} ${sweep} ${pt(x, y)} `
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

export function wear(ch: Character, id: AccessoryId): Accessory {
  const seat = id === 'headset' ? sideSeat(ch) : topSeat(ch)
  const shell = ch.palette.shell
  const art = ART[id](shade(shell, -0.12), ch.palette.dot)
  const k = SCALE
  const move = (l: AccessoryLayer): AccessoryLayer => ({ ...l, d: place(l.d, seat, k), strokeWidth: l.strokeWidth && l.strokeWidth * k })
  return { id, behind: (art.behind ?? []).map(move), front: (art.front ?? []).map(move) }
}
