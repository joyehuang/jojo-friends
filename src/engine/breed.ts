import { buildCharacter, type Character, type CharacterSpec } from '../library/character'
import { buildShape } from '../library/shapes'
import { WEAR_FIT, wear } from './accessories'
import { encodeGenes, type Genes } from './genes'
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

export function specOf(g: Genes): CharacterSpec {
  const body = BODIES[g.body]
  const eyes = EYES[g.eyes]
  const mouth = MOUTHS[g.mouth]
  const trim = TRIMS[g.trim]
  const { zh: _zh, en: _en, ...colours } = PALETTES[g.palette]
  const s = seatsOf(body)
  const e = s.u * eyeScale(s, eyes, mouth)
  const own = body.spec
  const size = own.fit?.size ?? 1
  return {
    id: encodeGenes(g),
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
      { cx: s.xl, cy: s.y, w: eyes.l.w * e, h: eyes.l.h * e, rot: eyes.l.rot },
      { cx: s.xr, cy: s.y, w: eyes.r.w * e, h: eyes.r.h * e, rot: eyes.r.rot },
    ],
    mouth: { cx: s.mouth.x + ((s.xr - s.xl) / 2) * mouth.side, cy: s.mouth.y, w: mouth.w * s.u, h: mouth.h * s.u },
    dot: own.dot,
    notchDir: own.notchDir,
    gaugeHalfSpan: own.gaugeHalfSpan,
    rig: { mouthCurve: TIGHT[body.from]?.mouthCurve ?? own.rig?.mouthCurve, feat: own.rig?.feat, gaze: own.rig?.gaze, arc: eyes.arc, mouthW: mouth.gain },
    fit: trim.wear
      ? { size: Math.min(size, WEAR_FIT.size), dx: own.fit?.dx, dy: Math.max(own.fit?.dy ?? 0, WEAR_FIT.dy) }
      : own.fit,
    palette: { ...colours, dot: trim.dot },
  }
}

/**
 * The character of a set of genes. `signals: false` is the cheap build for
 * drawing above 40 px without a status shape (see `buildCharacter`).
 */
export function breed(g: Genes, opts: { signals?: boolean } = {}): Character {
  const ch = buildCharacter(specOf(g), opts)
  const worn = TRIMS[g.trim].wear
  return worn ? { ...ch, accessory: wear(ch, worn) } : ch
}
