// createJojoAvatar in a DOM, on real frames of the shared clock.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createJojoAvatar, resolveJojo, type JojoAvatar } from '../src/engine/core'
import { ticker } from '../src/library/engine'

const open: JojoAvatar[] = []
const mount = (o: Parameters<typeof createJojoAvatar>[1]) => {
  const el = document.createElement('div')
  document.body.append(el)
  const a = createJojoAvatar(el, o)
  open.push(a)
  return { a, el, q: (s: string) => el.querySelector(s) }
}
const frames = (ms: number) => new Promise((r) => setTimeout(r, ms))
afterEach(() => {
  open.splice(0).forEach((a) => a.destroy())
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

describe('createJojoAvatar', () => {
  it('each state mounts its own signal and removes the last one', () => {
    const { a, el, q } = mount({ agentId: 'ops' })
    const svg = el.firstElementChild
    const layers = () => ['status-working', 'status-needs-input', 'status-success'].filter((l) => q(`[data-layer="${l}"]`))
    expect(layers()).toEqual([])
    a.setState('working')
    expect(layers()).toEqual(['status-working'])
    a.setState('needs-input')
    expect(layers()).toEqual(['status-needs-input'])
    a.setState('success')
    expect(layers()).toEqual(['status-success'])
    a.setState('offline')
    expect(layers()).toEqual([])
    expect((svg as SVGElement).style.opacity).toBe('0.78')
    a.setState('idle')
    expect((svg as SVGElement).style.opacity).toBe('')
    expect(el.firstElementChild).toBe(svg)
    expect(svg!.getAttribute('aria-label')).toBe('ops，空闲')
  })

  it('moves by itself, and the parts it moves are the ones on screen after a switch', async () => {
    const { a, q } = mount({ agentId: 'ops', state: 'working' })
    const gauge = () => q('[data-part="gaugeFill"]')!.getAttribute('d')
    const first = gauge()
    await frames(300)
    expect(gauge()).not.toBe(first)
    a.update({ agentId: 'someone else' })
    const swapped = gauge()
    await frames(300)
    expect(gauge()).not.toBe(swapped)
  })

  it('a new name replaces a code, and a bad code changes nothing', () => {
    const { a, el } = mount({ code: resolveJojo('one').code })
    a.update({ agentId: 'two' })
    expect(a.identity).toEqual(resolveJojo('two'))
    a.update({ code: resolveJojo('three').code })
    expect(a.identity).toEqual(resolveJojo('three'))
    const { a: b, el: bel } = mount({ code: resolveJojo('one').code })
    const html = bel.innerHTML
    expect(() => b.update({ code: 'jj1-wrong' })).toThrow(RangeError)
    expect(bel.innerHTML).toBe(html)
    b.setState('working')
    expect(b.identity).toEqual(resolveJojo('one'))
    expect(el.querySelectorAll('svg')).toHaveLength(1)
  })

  it('leaves nothing running after destroy', () => {
    const before = ticker.subscribers
    const { a, el } = mount({ agentId: 'ops' })
    expect(ticker.subscribers).toBe(before + 1)
    a.destroy()
    a.destroy()
    a.setState('working')
    expect(ticker.subscribers).toBe(before)
    expect(el.childNodes).toHaveLength(0)
  })

  it('holds still under reduced motion, whatever was asked for', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    const before = ticker.subscribers
    const { a, q } = mount({ agentId: 'ops', motion: 'full' })
    a.setState('success')
    expect(ticker.subscribers).toBe(before)
    expect(q('[data-layer="status-success"]')).not.toBeNull()
  })
})
