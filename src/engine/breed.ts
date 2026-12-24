import { buildCharacter, type Character, type CharacterSpec } from '../library/character'
import { buildShape } from '../library/shapes'
import { WEAR_FIT, wear } from './accessories'
import { GEAR_ROOM, type GearDesc, type GearId } from '../library/gear'
import type { Genes } from './genes'
import { BODIES, EYES, MOUTHS, PALETTES, TRIMS, type Body, type EyePair, type MouthShape } from './traits'

/**
 * Where a face goes on an outline: the donor's own eye line and mouth line,
 * and `u`, the length of a tall eye on this plate. Every eye and mouth shape
 * is a multiple of `u`.
 */
export interface Seats {
  xl: number
  xr: number
  y: number
  mouth: { x: number; y: number }
  u: number
}

/** Tight plates: smaller eyes / a smaller open mouth, so the widest expressions stay inside. */
const TIGHT: Record<string, { u?: number; mouthCurve?: number }> = {
  o12: { mouthCurve: 0.75 },
  o13: { u: 0.8 },
}

const seatCache = new Map<Body, Seats>()
export function seatsOf(b: Body): Seats {
  let s = seatCache.get(b)
  if (!s) {
    const [l, r] = b.spec.eyes
    const box = buildShape(b.face).box
    const tall = Math.max(...[l, r].map((e) => (Math.abs(e.rot ?? 0) > 45 ? 0 : e.h)))
    const plate = Math.min(box.x1 - box.x0, box.y1 - box.y0)
    const u = Math.min(tall || plate * 0.36, Math.abs(r.cx - l.cx) * 0.95, plate * 0.42) * (TIGHT[b.from]?.u ?? 1)
    s = { xl: l.cx, xr: r.cx, y: (l.cy + r.cy) / 2, mouth: { x: (l.cx + r.cx) / 2, y: b.spec.mouth.cy }, u }
    seatCache.set(b, s)
  }
  return s
}

/** Eye scale that keeps both eyes clear above a mouth reaching under them. */
function eyeScale(s: Seats, eyes: EyePair, mouth: MouthShape) {
  const mx = ((s.xr - s.xl) / 2) * mouth.side
  const roof = s.mouth.y - (mouth.h / 2 + 0.17) * s.u - s.y
  let k = 1
  for (const [e, x] of [[eyes.l, (s.xl - s.xr) / 2], [eyes.r, (s.xr - s.xl) / 2]] as const) {
    const flat = Math.abs(e.rot ?? 0) > 45
    const halfW = ((flat ? e.h : e.w) / 2) * s.u, halfH = ((flat ? e.w : e.h) / 2) * s.u
    const beside = Math.abs(x - mx) - halfW - (mouth.w / 2) * s.u
    if (beside < 0.04 * s.u) k = Math.min(k, roof / halfH)
  }
  return Math.max(0.55, k)
}

/** What this set of genes puts on, beyond the first generation's accessories. */
const gearOf = (body: Body, ...ids: Array<GearId | undefined>): GearDesc[] =>
  [...(body.gear ?? []), ...ids.flatMap((id) => (id ? [{ id }] : []))]

/** −1 when companions sit on the right (the dot is on the left), so the body moves left. */
const gapSide = (b: Body) => {
  const { x0, x1 } = buildShape(b.shell).box
  return b.spec.dot.cx < (x0 + x1) / 2 ? -1 : 1
}

/** `code` names the result; it plays no part in the look. */
export function specOf(g: Genes, code = ''): CharacterSpec {
  const body = BODIES[g.body]
  const eyes = EYES[g.eyes]
  const mouth = MOUTHS[g.mouth]
  const trim = TRIMS[g.trim]
  const { zh: _zh, en: _en, ...colours } = PALETTES[g.palette]
  const s = seatsOf(body)
  const e = s.u * eyeScale(s, eyes, mouth)
  const own = body.spec
  const gear = gearOf(body, trim.gear, eyes.wear, mouth.wear)
  // room for whatever sticks out furthest
  const rooms = [trim.wear && WEAR_FIT, trim.gear && GEAR_ROOM[trim.gear], mouth.wear && GEAR_ROOM[mouth.wear]].filter((r) => !!r)
  return {
    id: code,
    no: 0,
    name: { zh: 'Jojo 分身', en: 'Jojo variant' },
    persona: { zh: '', en: '' },
    source: own.source,
    form: '',
    shell: body.shell,
    face: body.face,
    faceClip: own.faceClip,
    faceRotate: own.faceRotate,
    silhouette: own.silhouette,
    eyes: [
      { cx: s.xl, cy: s.y, w: eyes.l.w * e, h: eyes.l.h * e, rot: eyes.l.rot, glyph: eyes.glyph },
      { cx: s.xr, cy: s.y, w: eyes.r.w * e, h: eyes.r.h * e, rot: eyes.r.rot, glyph: eyes.glyph },
    ],
    mouth: { cx: s.mouth.x + ((s.xr - s.xl) / 2) * mouth.side, cy: s.mouth.y, w: mouth.w * s.u, h: mouth.h * s.u, glyph: mouth.glyph },
    dot: own.dot,
    notchDir: own.notchDir,
    gaugeHalfSpan: own.gaugeHalfSpan,
    rig: { mouthCurve: TIGHT[body.from]?.mouthCurve ?? own.rig?.mouthCurve, feat: own.rig?.feat, gaze: own.rig?.gaze, arc: eyes.arc, mouthW: mouth.gain, rest: eyes.rest },
    gear: gear.length ? gear : undefined,
    fit: rooms.length
      ? {
        ...own.fit,
        size: Math.min(own.fit?.size ?? 1, ...rooms.map((r) => r.size)),
        dx: (own.fit?.dx ?? 0) + (gapSide(body) * Math.max(0, ...rooms.map((r) => r.dx ?? 0))),
        dy: Math.max(own.fit?.dy ?? -Infinity, ...rooms.map((r) => r.dy)),
      }
      : own.fit,
    palette: { ...colours, dot: trim.dot },
  }
}

/**
 * The character of a set of genes. `signals: false` is the cheap build for
 * drawing above 40 px without a status shape (see `buildCharacter`).
 */
export function breed(g: Genes, opts: { signals?: boolean; code?: string } = {}): Character {
  const ch = buildCharacter(specOf(g, opts.code), opts)
  const worn = TRIMS[g.trim].wear
  return worn ? { ...ch, accessory: wear(ch, worn) } : ch
}
