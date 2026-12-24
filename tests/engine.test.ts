// @vitest-environment node
// The avatar engine as shipped: these run against the built bundle wherever the
// public API is enough, so what is tested is what people import.
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'vite'
import { describe, expect, it } from 'vitest'
import { breed } from '../src/engine/breed'
import { PROTOCOLS } from '../src/engine/genes'
import { BODIES, EYES, GEN1, MOODS, MOUTHS, PALETTES, TRIMS } from '../src/engine/traits'
import { AvatarStatic, CHARACTER_LIST, EMOTION_IDS, type StatusId } from '../src/library'
import { pointInPoly } from '../src/library/shapes'
import { at, cellOf } from '../src/pick/grid'

const bundle = '../packages/avatar-engine/dist/jojo-avatar.js'
const { JOJO_CLASSICS, JOJO_FAMILY, JOJO_STATES, renderJojoSvg, resolveJojo } = (await import(bundle)) as typeof import('../packages/avatar-engine/index')
const V2 = PROTOCOLS[2]
const SIZES2 = { mood: MOODS.length, eyes: EYES.length, mouth: MOUTHS.length, body: BODIES.length, trim: TRIMS.length, palette: PALETTES.length }
const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16)

describe('protocol v1 is frozen', () => {
  // If this fails, every agent out there changed its face. Do not update the
  // values: introduce a new code prefix instead.
  it('known ids keep their avatars, down to the drawn bytes', () => {
    const ids = ['阿满', 'research-agent', '33cf1aae-3a51-452d-b761-34a6ccb62201', 'Claude', 'claude', '', '🦊']
    expect(ids.map((agentId) => `${resolveJojo({ agentId }).code} ${sha(renderJojoSvg({ agentId, state: 'working', size: 96 }))}`)).toMatchInlineSnapshot(`
      [
        "jj1-77sshm f7bfdcc49f09dc36",
        "jj1-fpybrx 1b592e26ec604e52",
        "jj1-fcrdb7 16be416424b08e15",
        "jj1-vx7n2c 00f3fc17ea067963",
        "jj1-cytzmt 55a8bf3bbaea4bbb",
        "jj1-x8tezh be53e3a0abab1b7d",
        "jj1-64j4jw 2770c9294c560322",
      ]
    `)
  })

  it('gene lists stay pairwise coprime on each axis, which is what makes cells and codes reversible', () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
    for (const n of [GEN1, SIZES2]) for (const axis of [[n.mood, n.eyes, n.mouth], [n.body, n.trim, n.palette]]) {
      axis.forEach((a, i) => axis.slice(i + 1).forEach((b) => expect(gcd(a, b)).toBe(1)))
    }
  })

  it('names of the second wave are ordinary ids in generation 1 and members in generation 2', () => {
    for (const c of CHARACTER_LIST.slice(26)) for (const agentId of [c.name.en, c.name.zh]) {
      expect(resolveJojo({ agentId }).kind).toBe('variant')
      expect(resolveJojo({ agentId, generation: 2 }).code).toBe(`jj2-${c.name.en.toLowerCase()}`)
    }
  })

  it('every generation 1 look is drawn the same under its generation 2 code', () => {
    const bare = (svg: string) => svg.replace(/jj[12]-\w+/g, '')
    for (let k = 0; k < 40; k++) {
      const { code } = resolveJojo(`twin-${k}`)
      const twin = V2.encode(PROTOCOLS[1].decode(code)!)
      expect(bare(renderJojoSvg({ code: twin, idPrefix: 'x' }))).toBe(bare(renderJojoSvg({ code, idPrefix: 'x' })))
    }
  })
})

describe('identity', () => {
  it.each([1, 2] as const)('generation %i: id, code and cell lead to the same avatar and back', (v) => {
    const p = PROTOCOLS[v], codes = new Set<string>()
    let n = 0
    for (let k = 0; k < p.variants; k += v === 1 ? 977 : 19_979) {
      const g = p.genesAt(Math.floor(k / p.rows), k % p.rows)
      const code = p.encode(g)
      expect(p.decode(code)).toEqual(g)
      expect(p.genesAt(...p.cellOf(g))).toEqual(g)
      codes.add(code)
      n++
    }
    expect(codes.size).toBe(n)
  })

  it('the board cell a name flies to shows exactly what the engine draws for that name', () => {
    for (let k = 0; k < 500; k++) {
      const { code } = resolveJojo({ agentId: `agent-${k}`, generation: 2 })
      expect(at(...cellOf({ classic: null, genes: V2.decode(code) })).code).toBe(code)
    }
  })

  it('every member sits near the origin once, and variants they cover are still reachable', () => {
    const seen: string[] = []
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const r = at(i, j)
      if (r.kind !== 'classic') continue
      seen.push(r.code)
      const hidden = V2.genesAt(i, j)
      expect(at(...cellOf({ classic: null, genes: hidden })).code).toBe(V2.encode(hidden))
    }
    expect(seen.sort()).toEqual(JOJO_FAMILY.map((c) => c.code).sort())
    expect(at(0, 0).code).toBe('jj1-jojo')
  })

  it('family names resolve to the member, in either language and any case; their codes too', () => {
    CHARACTER_LIST.slice(0, 26).forEach((c, i) => {
      const { code } = JOJO_CLASSICS[i]
      for (const s of [c.name.en, c.name.zh, c.id.toUpperCase(), code, ` ${code.toUpperCase()} `]) expect(resolveJojo(s).code).toBe(code)
      expect(PROTOCOLS[1].decode(code)).toBeNull()
    })
  })

  it('the same name typed two ways is one agent; different case is another', () => {
    expect(resolveJojo('Zoe\u0301')).toEqual(resolveJojo(' Zo\u00e9 '))
    expect(resolveJojo('Ops').code).not.toBe(resolveJojo('ops').code)
  })

  it('a mistyped code never silently restores the original, and rarely passes at all', () => {
    let passed = 0, tried = 0
    for (let k = 0; k < 40; k++) {
      const { code } = resolveJojo(`t${k}`)
      for (let p = 4; p < code.length; p++) for (const c of '0123456789abcdefghjkmnpqrstvwxyz') {
        if (c === code[p]) continue
        const g = PROTOCOLS[1].decode(code.slice(0, p) + c + code.slice(p + 1))
        tried++
        if (g) {
          passed++
          expect(PROTOCOLS[1].encode(g)).not.toBe(code)
        }
      }
    }
    expect(passed / tried).toBeLessThan(0.05)
    expect(() => renderJojoSvg({ code: 'jj1-nope' })).toThrow(RangeError)
    expect(renderJojoSvg({ code: 'jj1-nope', agentId: 'x' })).toBe(renderJojoSvg({ agentId: 'x' }))
  })

  it('spreads ids over every trait', () => {
    const n = 5000
    const hits = { mood: new Set(), eyes: new Set(), mouth: new Set(), body: new Set(), trim: new Set(), palette: new Set() }
    const codes = new Set<string>()
    for (let k = 0; k < n; k++) {
      const { code } = resolveJojo(`user-${k}`)
      codes.add(code)
      const g = PROTOCOLS[1].decode(code)!
      for (const t of Object.keys(hits) as Array<keyof typeof hits>) hits[t].add(g[t])
    }
    expect(Object.values(hits).map((s) => s.size)).toEqual([GEN1.mood, GEN1.eyes, GEN1.mouth, GEN1.body, GEN1.trim, GEN1.palette])
    // birthday bound: about n²/2N ≈ 2.6 clashes expected
    expect(n - codes.size).toBeLessThan(12)
  })
})

describe('drawing', () => {
  // ids are the only thing that may differ
  const plain = (svg: string) => {
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    return ids.reduce((s, id, i) => s.replaceAll(`"${id}"`, `"#${i}"`).replaceAll(`(#${id})`, `(#${i})`), svg)
  }

  it('the bundle, without React, writes the same markup as the React component', () => {
    const status: Partial<Record<string, StatusId>> = { working: 'working', 'needs-input': 'needs-input', success: 'success', error: 'error', offline: 'offline' }
    CHARACTER_LIST.forEach((c, i) => {
      EMOTION_IDS.forEach((emotion, k) => {
        const state = JOJO_STATES[(i + k) % JOJO_STATES.length]
        const size = [24, 40, 64, 96, 256][(i * 3 + k) % 5]
        const react = renderToStaticMarkup(createElement(AvatarStatic, { character: c.id, emotion, status: status[state] ?? 'idle', size, title: 'A & "B"' }))
        const ours = renderJojoSvg({ code: JOJO_FAMILY[i].code, state, emotion, size, title: 'A & "B"', credit: false })
        expect(plain(ours.replace(/ data-code="[^"]*"/, ''))).toBe(plain(react))
      })
    })
  }, 60_000)

  it('is the same whatever was drawn before (the quick build and the full build agree)', () => {
    for (let k = 0; k < 24; k++) {
      const agentId = `order-${k}`
      const before = renderJojoSvg({ agentId, size: 96 })
      renderJojoSvg({ agentId, size: 24, state: 'working' })
      expect(renderJojoSvg({ agentId, size: 96 })).toBe(before)
    }
  })

  it('hostile names stay text', () => {
    const agentId = `"><script>alert(1)</script>&\u0000\ud800'`
    const svg = renderJojoSvg({ agentId, background: '"/><script/>' })
    expect(svg).not.toContain('<script')
    expect(() => new Resvg(svg)).not.toThrow()
  })

  it('background and padding frame the whole avatar', () => {
    const { pixels, width } = new Resvg(renderJojoSvg({ agentId: 'Jojo', size: 100, background: '#00ff00', padding: 0.1 })).render()
    const px = (x: number, y: number) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)]
    for (const [x, y] of [[0, 0], [99, 0], [0, 99], [99, 99], [50, 5], [5, 50]]) expect(px(x, y)).toEqual([0, 255, 0, 255])
    expect(px(50, 50)).not.toEqual([0, 255, 0, 255])
  })

  it('goggles stay anchored to every outline and clear of the signal dot', () => {
    const gTrim = TRIMS.findIndex((t) => t.gear === 'goggles')
    const problems: string[] = []
    BODIES.forEach((b, body) => {
      const ch = breed({ mood: 0, eyes: 0, mouth: 0, body, trim: gTrim, palette: 0 }, { signals: false })
      const gp = ch.gear?.find((g) => g.act === 'drop')
      if (!gp) {
        problems.push(`${b.from}: missing goggles`)
        return
      }
      const polys = ch.faceClip ? [ch.shell.poly] : [ch.shell.poly, ch.face.poly]
      const inside = (x: number, y: number) => polys.some((p) => pointInPoly(x, y, p))
      for (const l of gp.layers) {
        if (l.stroke === '#23243a') {
          const [x0, y0, x1, y1] = (l.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
          for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t
            if (!inside(x, y)) problems.push(`${b.from}${b.mirrored ? 'M' : ''}: strap floats at t=${t}`)
            if (Math.hypot(ch.dot.cx - x, ch.dot.cy - y) < ch.dot.r + 13) problems.push(`${b.from}: strap covers dot`)
          }
        }
        if (l.fill === '#bfe9ff') {
          const nums = (l.d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
          const cx = nums[0] + nums[2], cy = nums[1], R = nums[2]
          if (Math.hypot(ch.dot.cx - cx, ch.dot.cy - cy) < ch.dot.r + R + 10) problems.push(`${b.from}: lens covers dot`)
        }
      }
    })
    expect(problems).toEqual([])
  })

  it('nothing worn sticks out of the picture, so exports are never cut', () => {
    BODIES.forEach((b, body) => TRIMS.forEach((t, trim) => {
      if (!t.wear && !t.gear) return
      const code = V2.encode({ mood: 0, eyes: 0, mouth: 0, body, trim, palette: 0 })
      // the margin added by `padding` lies outside the normal picture: it has to stay empty
      const size = 80, edge = 8
      const { pixels } = new Resvg(renderJojoSvg({ code, size, padding: edge / size })).render()
      for (let i = 0; i < size; i++) for (const [x, y] of [[i, edge - 2], [i, size - edge + 1], [edge - 2, i], [size - edge + 1, i]]) {
        expect(pixels[(y * size + x) * 4 + 3], `${b.from} ${t.wear ?? t.gear} at ${x},${y}`).toBe(0)
      }
    }))
  }, 120_000)
})

describe('the committed bundle', () => {
  it('is what the sources build to (run pnpm build:engine)', async () => {
    const out = mkdtempSync(join(tmpdir(), 'jojo-engine-'))
    try {
      await build({ configFile: 'vite.engine.config.ts', logLevel: 'silent', build: { outDir: out } })
      const file = 'jojo-avatar.js'
      const fresh = readFileSync(join(out, file), 'utf8')
      expect(readFileSync(join('packages/avatar-engine/dist', file), 'utf8') === fresh).toBe(true)
      expect(fresh).not.toMatch(/^\s*(import\b|export \* from)|\brequire\(|from\s*["']react/m)
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 60_000)
})
