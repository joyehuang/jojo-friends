import type { CharacterSpec, PaletteDesc } from '../library/character'
import { CHARACTERS } from '../library/characters'
import type { EmotionId } from '../library/emotions'
import type { ShapeDesc } from '../library/shapes'

/**
 * The gene lists. A variant is one entry from each: outlines come from the
 * family itself, everything else is recombined on top.
 *
 * Append-free by contract: see the version note in genes.ts.
 */

export interface Label {
  zh: string
  en: string
}

/* ---------------- resting mood ---------------- */

export interface Mood extends Label {
  emotion: EmotionId
}

export const MOODS: readonly Mood[] = [
  { emotion: 'calm', zh: '平静', en: 'calm' },
  { emotion: 'happy', zh: '开心', en: 'happy' },
  { emotion: 'curious', zh: '好奇', en: 'curious' },
  { emotion: 'smug', zh: '得意', en: 'smug' },
  { emotion: 'shy', zh: '害羞', en: 'shy' },
  { emotion: 'sleepy', zh: '困倦', en: 'sleepy' },
  { emotion: 'surprised', zh: '惊讶', en: 'surprised' },
  { emotion: 'puzzled', zh: '疑惑', en: 'puzzled' },
]

/* ---------------- eyes ---------------- */

/** Width, length and tilt of one eye; lengths are multiples of the body's eye size. */
export interface EyeShape {
  w: number
  h: number
  rot?: number
}

export interface EyePair extends Label {
  l: EyeShape
  r: EyeShape
  /** arc size of the happy / laughing eyes, for eyes too small to be bent as they are */
  arc?: number
}

export const EYES: readonly EyePair[] = [
  { zh: '一细一粗', en: 'thin and wide', l: { w: 0.34, h: 0.94 }, r: { w: 0.52, h: 1 } },
  { zh: '圆豆眼', en: 'round dots', l: { w: 0.46, h: 0.46 }, r: { w: 0.46, h: 0.46 } },
  { zh: '一对竖眼', en: 'tall twins', l: { w: 0.38, h: 0.98 }, r: { w: 0.38, h: 0.98 } },
  { zh: '眯眯眼', en: 'sleepy dashes', l: { w: 0.24, h: 0.6, rot: 90 }, r: { w: 0.24, h: 0.6, rot: 90 }, arc: 1.3 },
  { zh: '豆豆眼', en: 'beans', l: { w: 0.48, h: 0.72 }, r: { w: 0.48, h: 0.72 } },
  { zh: '眨一只眼', en: 'wink', l: { w: 0.38, h: 0.94 }, r: { w: 0.24, h: 0.6, rot: 90 } },
  { zh: '内八眼', en: 'leaning in', l: { w: 0.36, h: 0.92, rot: 11 }, r: { w: 0.36, h: 0.92, rot: -11 } },
  { zh: '一长一圆', en: 'long and round', l: { w: 0.38, h: 0.92 }, r: { w: 0.46, h: 0.46 } },
  { zh: '大圆眼', en: 'big rounds', l: { w: 0.62, h: 0.68 }, r: { w: 0.62, h: 0.68 } },
  { zh: '外八眼', en: 'leaning out', l: { w: 0.36, h: 0.92, rot: -11 }, r: { w: 0.36, h: 0.92, rot: 11 } },
  { zh: '细长眼', en: 'slim', l: { w: 0.26, h: 1 }, r: { w: 0.26, h: 1 } },
]

/* ---------------- mouth ---------------- */

export interface MouthShape extends Label {
  w: number
  h: number
  /** 0 = centred between the eyes, 1 = under the second eye */
  side: number
  /** width gain for mouths too narrow to smile as they are */
  gain?: number
}

export const MOUTHS: readonly MouthShape[] = [
  { zh: '一字嘴', en: 'dash', w: 0.7, h: 0.23, side: 0 },
  { zh: '小圆嘴', en: 'dot', w: 0.25, h: 0.24, side: 0, gain: 3 },
  { zh: '偏嘴', en: 'side dash', w: 0.7, h: 0.22, side: 0.85 },
  { zh: '嘟嘟嘴', en: 'pout', w: 0.42, h: 0.4, side: 0, gain: 2 },
  { zh: '宽嘴', en: 'wide bar', w: 1.05, h: 0.23, side: 0 },
]

/* ---------------- outline ---------------- */

export interface Body extends Label {
  /** the family member whose outline this is */
  from: string
  mirrored: boolean
  shell: ShapeDesc
  face: ShapeDesc
  spec: CharacterSpec
}

// Jojo's own outline is a frozen path; this is the same silhouette as a descriptor
const JOJO_OUTLINE: Pick<CharacterSpec, 'shell' | 'face'> = {
  shell: { type: 'rect', x: 260, y: 258, w: 735, h: 700, r: [105, 120, 120, 120], notches: [{ cx: 501, cy: 300, r: 82, fillet: 34 }] },
  face: { type: 'rect', x: 418, y: 452, w: 577, h: 506, r: [130, 70, 120, 80] },
}

/** Tiki's plate is a single-file column and cannot take a pair of eyes, so it lends no outline. */
const DONORS = [
  'jojo', 'h06', 'o03', 'o16', 'h02', 'o18', 'o07', 'h04', 'o05', 'o12', 'o01', 'h03', 'o17', 'o02', 'o04',
  'o19', 'o14', 'o20', 'h05', 'o15', 'o06', 'o13', 'o10', 'o09', 'o08',
] as const

const bodyOf = (id: string, mirrored: boolean): Body => {
  const ch = CHARACTERS[id]
  const own = id === 'jojo' ? { ...ch.spec, ...JOJO_OUTLINE } : ch.spec
  const spec = mirrored ? mirrorSpec(own) : own
  return {
    from: id, mirrored, spec, shell: spec.shell, face: spec.face,
    ...ch.name,
  }
}

/** Mirrors an outline left-right about x = 0; features keep viewer order (left eye first). */
export function mirrorSpec(s: CharacterSpec): CharacterSpec {
  const shape = (d: ShapeDesc): ShapeDesc => {
    if (d.type === 'circle') return { ...d, cx: -d.cx }
    if (d.type === 'path') throw new Error('path outlines cannot be mirrored')
    const notches = d.notches?.map((n) => ({ ...n, cx: -n.cx }))
    if (d.type === 'poly') return { ...d, pts: d.pts.map(([x, y, r]) => [-x, y, r] as const).reverse(), notches }
    const r = typeof d.r === 'number' ? d.r : ([d.r[1], d.r[0], d.r[3], d.r[2]] as const)
    return { ...d, x: -d.x - d.w, r, notches }
  }
  const eye = (e: CharacterSpec['eyes'][0]) => ({ ...e, cx: -e.cx, rot: e.rot && -e.rot })
  const turn = 180 - s.notchDir
  return {
    ...s,
    shell: shape(s.shell),
    face: shape(s.face),
    faceRotate: s.faceRotate && -s.faceRotate,
    eyes: [eye(s.eyes[1]), eye(s.eyes[0])],
    mouth: { ...s.mouth, cx: -s.mouth.cx },
    dot: { ...s.dot, cx: -s.dot.cx },
    notchDir: turn > 180 ? turn - 360 : turn,
    fit: s.fit && { ...s.fit, dx: s.fit.dx && -s.fit.dx },
  }
}

// Mino is symmetric, so it has no mirror twin. Twins sit half the list apart.
export const BODIES: readonly Body[] = [
  ...DONORS.map((id) => bodyOf(id, false)),
  ...DONORS.filter((id) => id !== 'o16').map((id) => bodyOf(id, true)),
]

/* ---------------- signal dot colour / something worn ---------------- */

export const ACCESSORY_IDS = ['sprout', 'antenna', 'bow', 'party', 'crown', 'headset', 'flower'] as const
export type AccessoryId = (typeof ACCESSORY_IDS)[number]

export interface Trim extends Label {
  dot: string
  wear?: AccessoryId
}

const CORAL = '#fe6a4a'

export const TRIMS: readonly Trim[] = [
  { zh: '珊瑚信号点', en: 'coral dot', dot: CORAL },
  { zh: '小芽', en: 'sprout', dot: CORAL, wear: 'sprout' },
  { zh: '琥珀信号点', en: 'amber dot', dot: '#eea02f' },
  { zh: '蝴蝶结', en: 'bow', dot: '#eea02f', wear: 'bow' },
  { zh: '青绿信号点', en: 'jade dot', dot: '#35ad86' },
  { zh: '天线', en: 'antenna', dot: CORAL, wear: 'antenna' },
  { zh: '桃色信号点', en: 'peach dot', dot: '#f99a86' },
  { zh: '派对帽', en: 'party hat', dot: CORAL, wear: 'party' },
  { zh: '湖蓝信号点', en: 'azure dot', dot: '#3f8fe0' },
  { zh: '耳麦', en: 'headset', dot: CORAL, wear: 'headset' },
  { zh: '紫藤信号点', en: 'wisteria dot', dot: '#9273dd' },
  { zh: '小花', en: 'flower', dot: '#eea02f', wear: 'flower' },
  { zh: '小皇冠', en: 'crown', dot: CORAL, wear: 'crown' },
]

/* ---------------- colour ---------------- */

export type Palette = Label & Omit<PaletteDesc, 'dot'>

export const PALETTES: readonly Palette[] = [
  { zh: '靛蓝薄荷', en: 'indigo & mint', shell: '#2d3272', face: '#cff0e6', ink: '#2d3272' },
  { zh: '奶油靛蓝', en: 'cream & indigo', shell: '#f4ead5', face: '#2b3274', ink: '#cef2e8' },
  { zh: '天蓝奶油', en: 'sky & cream', shell: '#93c4ee', face: '#f5ebd6', ink: '#2c3371' },
  { zh: '松绿奶黄', en: 'pine & custard', shell: '#1f5a4c', face: '#f6e6ae', ink: '#1f5a4c' },
  { zh: '淡紫薄荷', en: 'lavender & mint', shell: '#b3aedb', face: '#d0f2e8', ink: '#2b3274' },
  { zh: '樱粉梅紫', en: 'blush & plum', shell: '#f3bcc4', face: '#57285a', ink: '#fbe3e4' },
  { zh: '薄荷靛蓝', en: 'mint & indigo', shell: '#c9f1e5', face: '#2d2e71', ink: '#c9f1e5' },
  { zh: '奶黄可可', en: 'custard & cocoa', shell: '#f4d98c', face: '#5a3428', ink: '#fbeec6' },
  { zh: '墨黑米白', en: 'ink & rice', shell: '#262733', face: '#f3efe4', ink: '#262733' },
  { zh: '天蓝靛蓝', en: 'sky & indigo', shell: '#96c3f0', face: '#2d2e71', ink: '#96c3f0' },
  { zh: '梅紫樱粉', en: 'plum & blush', shell: '#57285a', face: '#f7cfd3', ink: '#57285a' },
  { zh: '抹茶奶油', en: 'matcha & cream', shell: '#a9bf7f', face: '#f7f0dc', ink: '#2f4326' },
  { zh: '淡紫靛蓝', en: 'lavender & indigo', shell: '#b7b1d6', face: '#2d3371', ink: '#ccf3e8' },
  { zh: '可可燕麦', en: 'cocoa & oat', shell: '#5f3a2c', face: '#f3dfc2', ink: '#5f3a2c' },
  { zh: '薄荷天蓝', en: 'mint & sky', shell: '#cdf0e7', face: '#8cc1ed', ink: '#272e71', tear: '#2f6fd0', tearLift: '#eaf6ff' },
  { zh: '石青月白', en: 'teal & moon', shell: '#1e6775', face: '#dcf0f2', ink: '#17505b' },
  { zh: '奶油天蓝', en: 'cream & sky', shell: '#f5e9d6', face: '#99c5f1', ink: '#2d2f71', tear: '#3b79d0' },
]
