/** What an agent is doing. Picks a face and the signal around the dot. */
export type JojoState = 'idle' | 'working' | 'thinking' | 'needs-input' | 'success' | 'error' | 'offline'

export type JojoEmotion =
  | 'calm' | 'focus' | 'think' | 'puzzled' | 'curious'
  | 'happy' | 'laugh' | 'smug' | 'shy' | 'celebrate'
  | 'surprised' | 'angry' | 'sleepy'
  | 'aggrieved' | 'cry' | 'sob'

export interface JojoIdentityInput {
  /** Any string: an agent id, a name. A family member's own name ("Mochi", "麻薯") is that member. */
  agentId?: string
  /** Short code (`jj1-…`); wins over `agentId`. An invalid code falls back to `agentId`, or throws RangeError without one. */
  code?: string
}

export interface JojoIdentity {
  /** Restores exactly this avatar */
  code: string
  /** `classic`: one of the 26 family members. `variant`: generated from the id. */
  kind: 'classic' | 'variant'
  name: { zh: string; en: string }
  /** One line on what it looks like */
  look: { zh: string; en: string }
}

export interface JojoLookOptions extends JojoIdentityInput {
  /** Default `idle` */
  state?: JojoState
  /** px, default 96. At 40 px and below small details are simplified. */
  size?: number
  /** Override the face the state picks */
  emotion?: JojoEmotion
  /** Accessible name; default "<name>，<state>" */
  title?: string
  /** Hide from assistive tech */
  decorative?: boolean
}

export interface RenderOptions extends JojoLookOptions {
  /** CSS colour painted behind the avatar; default transparent */
  background?: string
  /** Empty margin on each side as a share of `size`, 0..0.4; default 0. About 0.1 suits a circular crop. */
  padding?: number
  /** Embed the CC BY 4.0 credit as <metadata>; default true */
  credit?: boolean
  /** Prefix for the ids inside the SVG; default derived from the look */
  idPrefix?: string
}

export interface JojoAvatarOptions extends JojoLookOptions {
  /** `auto` = `full`: blink, breathe, loop. `transitions`: move on changes only. `static`: never. Reduced motion always wins. */
  motion?: 'auto' | 'full' | 'transitions' | 'static'
  /** `auto`: small glances; `pointer`: follow the pointer; `center`; or {x, y} in -1..1 */
  gaze?: 'auto' | 'pointer' | 'center' | { x: number; y: number }
  /** React to a tap; default true */
  poke?: boolean
}

export interface JojoAvatar {
  readonly element: HTMLElement
  readonly identity: JojoIdentity
  update(options: Partial<JojoAvatarOptions>): void
  setState(state: JojoState): void
  poke(): void
  /** Play the current state's entry once more, e.g. a second "done" */
  replay(): void
  destroy(): void
}

/** One still avatar as an SVG string. Same input, same bytes; no DOM needed. */
export function renderJojoSvg(options?: RenderOptions): string
/** The same picture as a PNG blob. Browser only. */
export function renderJojoPng(options?: RenderOptions): Promise<Blob>
/** Mounts a live avatar as the only child of `element`. */
export function createJojoAvatar(element: HTMLElement, options?: JojoAvatarOptions): JojoAvatar
/** Who an agent id or short code is, without drawing it. */
export function resolveJojo(input: JojoIdentityInput | string): JojoIdentity
export function isJojoCode(value: string): boolean

export const JOJO_STATES: readonly JojoState[]
/** The 26 family members */
export const JOJO_CLASSICS: readonly JojoIdentity[]
/** How many variants protocol v1 has, family members not counted */
export const JOJO_VARIANTS: number
