import { shade, type Accessory, type AccessoryLayer, type Character } from '../library/character'
import { place, SEAT_SCALE, sideSeat, topSeat } from '../library/gear'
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
export const WEAR_FIT: { size: number; dy: number; dx?: number } = { size: 0.84, dy: 46 }

export function wear(ch: Character, id: AccessoryId): Accessory {
  const seat = id === 'headset' ? sideSeat(ch) : topSeat(ch)
  const shell = ch.palette.shell
  const art = ART[id](shade(shell, -0.12), ch.palette.dot)
  const k = SEAT_SCALE
  const move = (l: AccessoryLayer): AccessoryLayer => ({ ...l, d: place(l.d, seat, k), strokeWidth: l.strokeWidth && l.strokeWidth * k })
  return { id, behind: (art.behind ?? []).map(move), front: (art.front ?? []).map(move) }
}
