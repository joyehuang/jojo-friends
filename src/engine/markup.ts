import type { ReactNode } from 'react'

/**
 * Serialises the element tree `JojoSvg` returns into SVG markup, so the engine
 * draws with the same component as the React library and needs no React at
 * runtime. Covers what that component uses: host tags, fragments, plain
 * function components, string / number props and a `style` object.
 */
const KEEP_CAMEL = new Set(['viewBox', 'gradientUnits', 'gradientTransform', 'clipPathUnits', 'preserveAspectRatio'])

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' }
/** Escapes text for markup and drops characters XML 1.0 cannot carry. */
export const escapeXml = (s: string) =>
  // eslint-disable-next-line no-control-regex
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[\ud800-\udfff]/gu, '')
    .replace(/[&<>"']/g, (c) => ESC[c])

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

const css = (style: Record<string, string | number | undefined>) =>
  Object.keys(style)
    .filter((k) => style[k] !== undefined && style[k] !== '')
    .map((k) => `${kebab(k)}:${style[k]}`)
    .join(';')

interface El {
  type: unknown
  props: Record<string, unknown> & { children?: ReactNode }
}

export function toMarkup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return escapeXml(String(node))
  if (Array.isArray(node)) return node.map(toMarkup).join('')
  const { type, props } = node as unknown as El
  if (typeof type === 'symbol') return toMarkup(props.children)
  if (typeof type === 'function') return toMarkup((type as (p: unknown) => ReactNode)(props))
  let out = `<${type as string}`
  for (const k in props) {
    const v = props[k]
    if (k === 'children' || k === 'ref' || k === 'key' || v === undefined || v === null) continue
    if (v === false && !k.startsWith('aria-')) continue
    if (k === 'style') {
      const s = css(v as Record<string, string>)
      if (s) out += ` style="${escapeXml(s)}"`
      continue
    }
    const name = k === 'className' ? 'class' : k.includes('-') || KEEP_CAMEL.has(k) ? k : kebab(k)
    out += ` ${name}="${escapeXml(String(v))}"`
  }
  return `${out}>${toMarkup(props.children)}</${type as string}>`
}
