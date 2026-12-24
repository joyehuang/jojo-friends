import type { Character } from '../library/character'
import { CHARACTER_LIST, FIRST_WAVE } from '../library/characters'
import { resolveConfig, type GazeInput, type MotionPref, type ResolvedConfig } from '../library/config'
import { isEmotionId, type EmotionId } from '../library/emotions'
import { JojoEngine, staticFrame } from '../library/engine'
import { JojoSvg, makeIds } from '../library/JojoSvg'
import type { StatusId } from '../library/status'
import { breed } from './breed'
import { hashId, normalizeId, PROTOCOLS, type Generation, type Genes } from './genes'
import { escapeXml, toMarkup } from './markup'
import { BODIES, EYES, MOODS, MOUTHS, PALETTES, TRIMS } from './traits'

/* ---------------- states ---------------- */

export const JOJO_STATES = ['idle', 'working', 'thinking', 'needs-input', 'success', 'error', 'offline'] as const
export type JojoState = (typeof JOJO_STATES)[number]

/** What each agent state shows: a face, and the signal around the dot. `null` = the avatar's own resting face. */
export const STATE: Record<JojoState, { emotion: EmotionId | null; status: StatusId; label: string }> = {
  idle: { emotion: null, status: 'idle', label: '空闲' },
  working: { emotion: 'focus', status: 'working', label: '工作中' },
  thinking: { emotion: 'think', status: 'idle', label: '思考中' },
  'needs-input': { emotion: 'curious', status: 'needs-input', label: '等你回复' },
  success: { emotion: 'happy', status: 'success', label: '已完成' },
  error: { emotion: 'aggrieved', status: 'error', label: '出错了' },
  offline: { emotion: 'sleepy', status: 'offline', label: '离线' },
}

const isState = (v: unknown): v is JojoState => typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATE, v)

/* ---------------- identity ---------------- */

export interface JojoIdentityInput {
  /** any string: an agent id, a name. A family member's own name (“Mochi”, “麻薯”) is that member. */
  agentId?: string
  /** short code (`jj1-…`, `jj2-…`); wins over `agentId` */
  code?: string
  /** which avatars `agentId` draws from. 1 (default): the first 26 members and their kin, as ever. 2: all 52, with the new outlines, faces and gear. Codes carry their own. */
  generation?: Generation
}

export interface JojoIdentity {
  code: string
  kind: 'classic' | 'variant'
  name: { zh: string; en: string }
  /** one line on what it looks like */
  look: { zh: string; en: string }
}

export interface Resolved extends JojoIdentity {
  /** null for family members */
  genes: Genes | null
  classic: Character | null
  rest: EmotionId
}

/** Names of the second wave mean themselves only in generation 2: in generation 1 they were ordinary ids. */
const nameIndex = (list: readonly Character[]) =>
  new Map(list.flatMap((c) => [c.id, c.name.en, c.name.zh].map((k) => [k.toLowerCase(), c] as const)))
const MEMBERS: Record<Generation, Map<string, Character>> = { 1: nameIndex(FIRST_WAVE), 2: nameIndex(CHARACTER_LIST) }

export const classicCode = (c: Character) => PROTOCOLS[FIRST_WAVE.includes(c) ? 1 : 2].prefix + c.name.en.toLowerCase()

export function resolveClassic(c: Character): Resolved {
  return {
    code: classicCode(c), kind: 'classic', name: c.name, look: c.persona, genes: null, classic: c, rest: 'calm',
  }
}

export function resolveGenes(g: Genes, generation: Generation): Resolved {
  const part = (k: 'zh' | 'en', sep: string) =>
    [PALETTES[g.palette], MOODS[g.mood], EYES[g.eyes], MOUTHS[g.mouth], TRIMS[g.trim]].map((t) => t[k]).join(sep)
  const body = BODIES[g.body]
  return {
    code: PROTOCOLS[generation].encode(g), kind: 'variant',
    name: { zh: `${body.zh}的${body.mirrored ? '镜像' : ''}分身`, en: `${body.mirrored ? 'Mirrored kin' : 'Kin'} of ${body.en}` },
    look: { zh: part('zh', ' · '), en: part('en', ', ') },
    genes: g, classic: null, rest: MOODS[g.mood].emotion,
  }
}

/** The avatar behind a short code, or null when it is not a valid one. */
export function resolveCode(code: string): Resolved | null {
  const s = code.trim().toLowerCase()
  for (const v of [1, 2] as const) {
    const { prefix, decode } = PROTOCOLS[v]
    if (!s.startsWith(prefix)) continue
    const member = MEMBERS[v].get(s.slice(prefix.length))
    if (member && classicCode(member) === s) return resolveClassic(member)
    const g = decode(s)
    return g && resolveGenes(g, v)
  }
  return null
}

export function resolveAgent(id: string, generation: Generation = 1): Resolved {
  const key = normalizeId(id)
  const member = MEMBERS[generation].get(key.toLowerCase())
  return member ? resolveClassic(member) : resolveGenes(PROTOCOLS[generation].ofId(key), generation)
}

function resolve(o: JojoIdentityInput): Resolved {
  if (o.code !== undefined) {
    const r = resolveCode(o.code)
    if (r) return r
    if (o.agentId === undefined) throw new RangeError(`[jojo] not a Jojo code: ${JSON.stringify(o.code)}`)
  }
  return resolveAgent(o.agentId ?? 'jojo', o.generation === 2 ? 2 : 1)
}

const pub = ({ code, kind, name, look }: Resolved): JojoIdentity => ({ code, kind, name, look })

/** Who an agent id or short code is, without drawing it. */
export const resolveJojo = (input: JojoIdentityInput | string): JojoIdentity =>
  pub(typeof input === 'string' ? resolveCode(input) ?? resolveAgent(input) : resolve(input))

export const isJojoCode = (v: string) => resolveCode(v) !== null

export const JOJO_CLASSICS: readonly JojoIdentity[] = FIRST_WAVE.map((c) => pub(resolveClassic(c)))

/** All members, the first 26 included. */
export const JOJO_FAMILY: readonly JojoIdentity[] = CHARACTER_LIST.map((c) => pub(resolveClassic(c)))

/** How many different variants generation 1 can produce, family members not counted. */
export const JOJO_VARIANTS = PROTOCOLS[1].variants
/** The same for generation 2. */
export const JOJO_VARIANTS_2 = PROTOCOLS[2].variants

/* ---------------- characters, built once ---------------- */

const LIMIT = 400
const quick = new Map<string, Character>()
const full = new Map<string, Character>()

/** `signals` as in `buildCharacter`: the quick build is enough above 40 px without a status shape. */
export function characterOf(r: Resolved, signals: boolean): Character {
  if (r.classic) return r.classic
  const done = full.get(r.code)
  if (done) return done
  const cache = signals ? full : quick
  let ch = cache.get(r.code)
  if (!ch) {
    ch = breed(r.genes!, { signals, code: r.code })
    if (cache.size >= LIMIT) cache.delete(cache.keys().next().value!)
    cache.set(r.code, ch)
  }
  return ch
}

/* ---------------- drawing ---------------- */

export interface JojoLookOptions extends JojoIdentityInput {
  state?: JojoState
  /** px, default 96 */
  size?: number
  /** override the face the state picks (one of the 16 library emotions) */
  emotion?: EmotionId
  /** accessible name; default “<name>，<state>” */
  title?: string
  /** hide from assistive tech */
  decorative?: boolean
}

export interface RenderOptions extends JojoLookOptions {
  /** CSS colour painted behind the avatar; default transparent */
  background?: string
  /** empty margin on each side as a share of `size`, 0..0.4; default 0 */
  padding?: number
  /** embed the CC BY 4.0 credit as <metadata>; default true */
  credit?: boolean
  /** prefix for the ids inside the SVG; default derived from the look, so equal looks share equal definitions */
  idPrefix?: string
}

const CREDIT =
  '<metadata>Jojo &amp; Friends by Joye Huang, https://github.com/joyehuang/jojo-friends, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)</metadata>'

function sizeOf(v: number | undefined) {
  if (v === undefined) return 96
  if (!Number.isFinite(v) || v <= 0) throw new RangeError(`[jojo] size must be a positive number, got ${String(v)}`)
  return v
}

function configOf(r: Resolved, o: JojoLookOptions, extra: { motion?: MotionPref; gaze?: GazeInput }, reduced: boolean): ResolvedConfig {
  const state = STATE[isState(o.state) ? o.state : 'idle']
  const emotion = isEmotionId(o.emotion) ? o.emotion : state.emotion ?? r.rest
  const size = sizeOf(o.size)
  const plain = state.status === 'idle' || state.status === 'error' || state.status === 'offline'
  return resolveConfig(
    { character: characterOf(r, size <= 40 || !plain), emotion, status: state.status, size, ...extra },
    reduced,
  )
}

const titleOf = (r: Resolved, o: JojoLookOptions) =>
  o.title ?? `${o.agentId?.trim() || r.name.zh}，${STATE[isState(o.state) ? o.state : 'idle'].label}`

function markup(r: Resolved, cfg: ResolvedConfig, o: RenderOptions, ids: string) {
  let svg = toMarkup(JojoSvg({
    frame: staticFrame(cfg), cfg, ids: makeIds(ids), decorative: o.decorative, title: titleOf(r, o),
  }))
  svg = svg.replace('<svg ', `<svg data-code="${r.code}" `)
  const pad = Math.min(0.4, Math.max(0, o.padding ?? 0))
  if (pad > 0 || o.background) {
    const [, x, y, w] = /viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+)/.exec(svg)!.map(Number)
    const side = w / (1 - 2 * pad)
    const vx = x - (side - w) / 2, vy = y - (side - w) / 2
    svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${vx} ${vy} ${side} ${side}"`)
    if (o.background) svg = svg.replace('</defs>', `</defs><rect x="${vx}" y="${vy}" width="${side}" height="${side}" fill="${escapeXml(o.background)}"/>`)
  }
  return o.credit === false ? svg : svg.replace('<defs>', `${CREDIT}<defs>`)
}

/** One still avatar as an SVG string. Same input, same bytes; runs anywhere JavaScript does. */
export function renderJojoSvg(options: RenderOptions = {}): string {
  const r = resolve(options)
  const cfg = configOf(r, options, { motion: 'static' }, true)
  const ids = options.idPrefix ?? hashId([r.code, cfg.emotion, cfg.status, cfg.px].join('|')).toString(36)
  return markup(r, cfg, options, ids)
}

/** The same picture as a PNG blob. Browser only: it is drawn through a canvas. */
export async function renderJojoPng(options: RenderOptions = {}): Promise<Blob> {
  const size = sizeOf(options.size)
  const url = URL.createObjectURL(new Blob([renderJojoSvg(options)], { type: 'image/svg+xml' }))
  try {
    const img = new Image(size, size)
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    canvas.getContext('2d')!.drawImage(img, 0, 0, size, size)
    return await new Promise((ok, fail) =>
      canvas.toBlob((b) => (b ? ok(b) : fail(new Error('[jojo] this browser could not encode the PNG'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* ---------------- live avatar ---------------- */

export interface JojoAvatarOptions extends JojoLookOptions {
  /** `full`: blink, breathe, loop. `transitions`: move on changes only. `static`: never. Default `auto` (full). Reduced motion always wins. */
  motion?: MotionPref
  /** `auto`: small glances; `pointer`: follows the pointer; `center`; or {x, y} in −1..1 */
  gaze?: GazeInput
  /** react to a tap; default true */
  poke?: boolean
}

export interface JojoAvatar {
  readonly element: HTMLElement
  /** who is being shown */
  readonly identity: JojoIdentity
  update(options: Partial<JojoAvatarOptions>): void
  setState(state: JojoState): void
  poke(): void
  /** play the current state's entry once more, e.g. a second “done” */
  replay(): void
  destroy(): void
}

let instances = 0

/** Mounts a live avatar as the only child of `element`. */
export function createJojoAvatar(element: HTMLElement, options: JojoAvatarOptions = {}): JojoAvatar {
  let o: JojoAvatarOptions = { ...options }
  const ids = `live${(++instances).toString(36)}`
  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null
  let who = resolve(o)
  let svg: SVGSVGElement
  let engine: JojoEngine | undefined
  let shown = ''

  const observer = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((es) => engine?.setVisible(es[es.length - 1].isIntersecting), { rootMargin: '64px' })
    : null

  const paint = () => {
    who = resolve(o)
    const cfg = configOf(who, o, { motion: o.motion, gaze: o.gaze }, media?.matches ?? false)
    // markup depends on these; every other change is the engine's to animate
    const key = [who.code, cfg.status, cfg.px, cfg.motion === 'static', o.decorative, titleOf(who, o)].join('|')
    if (!engine) {
      element.innerHTML = markup(who, cfg, { ...o, credit: false }, ids)
      svg = element.firstElementChild as SVGSVGElement
      engine = new JojoEngine(svg, cfg, hashId(who.code) >>> 0)
      observer?.observe(svg)
    } else {
      if (key !== shown) {
        const next = document.createElement('div')
        next.innerHTML = markup(who, cfg, { ...o, credit: false }, ids)
        const from = next.firstElementChild!
        for (const a of Array.from(svg.attributes)) if (!from.hasAttribute(a.name)) svg.removeAttribute(a.name)
        for (const a of Array.from(from.attributes)) svg.setAttribute(a.name, a.value)
        svg.replaceChildren(...Array.from(from.childNodes))
      }
      svg.dataset.emotion = cfg.emotion
      engine.update(cfg)
    }
    shown = key
  }

  const onTap = () => {
    if (o.poke !== false) engine?.poke()
  }
  paint()
  element.addEventListener('pointerdown', onTap)
  media?.addEventListener('change', paint)

  const live: JojoAvatar = {
    element,
    get identity() {
      return pub(who)
    },
    update(next) {
      if (!engine) return
      const before = o
      o = { ...o, ...next }
      // naming a new agent drops the old code, and the other way round
      if (next.agentId !== undefined && next.code === undefined) delete o.code
      try {
        paint()
      } catch (e) {
        o = before
        throw e
      }
    },
    setState: (state) => live.update({ state }),
    poke: () => engine?.poke(),
    replay: () => engine?.replayStatus(),
    destroy() {
      if (!engine) return
      engine.destroy()
      engine = undefined
      observer?.disconnect()
      media?.removeEventListener('change', paint)
      element.removeEventListener('pointerdown', onTap)
      element.replaceChildren()
    },
  }
  return live
}
