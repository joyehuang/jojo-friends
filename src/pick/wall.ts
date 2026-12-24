import { characterOf, renderJojoSvg, type Resolved } from '../engine/core'
import { CANVAS } from '../library/character'
import { at, home, nearest, ROW_H, type Cell } from './grid'

/**
 * The draggable wall. Motion and the fisheye come from Joye's lattice-window
 * picker; the tiles are the engine's own SVG, rasterised once each.
 */

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const same = (a: Cell | null, b: Cell | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1]

export interface WallEvents {
  /** the middle of the view moved onto another avatar */
  onCenter(r: Resolved, cell: Cell): void
  /** it came to rest there */
  onSettle(r: Resolved, cell: Cell): void
  /** a tap on the avatar already in the middle */
  onTapCenter(): void
  /** the first drag or key press */
  onMoved(): void
}

export interface Wall {
  readonly cell: Cell
  readonly current: Resolved
  readonly settled: boolean
  /** glide to a cell; far targets are approached from close by */
  flyTo(cell: Cell): void
  /** a random cell a short flight away */
  stroll(): void
  step(di: number, dj: number): void
  redraw(): void
  destroy(): void
}

/* ---------------- fisheye ---------------- */

const REACH = 4.7
const fade = (r: number) => {
  const t = clamp((r - 3.6) / 1.05, 0, 1)
  return 1 - t * t * (3 - 2 * t)
}
const sizeAt = (r: number) => Math.max(0.5, 1 - 0.15 * (Math.sqrt(r * r + 2.25) - 1.5))

/** Tile picture edge / cell spacing: the 900-unit frame around a 760-unit body, plus a little air. */
const TILE = 1.02

const OMEGA = 17
const EASE = {
  slide: (s: number) => s * s * (6 - 8 * s + 3 * s * s),
  fly: (s: number) => s * s * (10 - 20 * s + 15 * s * s - 4 * s * s * s),
}

type Motion =
  | { kind: 'idle' | 'press' | 'drag' }
  | { kind: 'spring'; to: [number, number]; zeta: number; landed: boolean }
  | { kind: 'ease'; t: number; T: number; from: [number, number]; v0: [number, number]; to: [number, number]; ease: (s: number) => number; landed: boolean }
  | { kind: 'cut'; t: number; to: [number, number]; moved: boolean }

interface Sprite {
  img: HTMLCanvasElement
  born: number
}

export function createWall(canvas: HTMLCanvasElement, liveBox: HTMLElement, ev: WallEvents, start: Cell): Wall {
  const ctx = canvas.getContext('2d')!
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const L = { w: 1, h: 1, cx: 0, cy: 0, a: 100, dpr: 1, kx: 1, ky: 1.8, p: 2, A: 0.06 }

  const cam = { x: 0, y: 0 }
  const vel = { x: 0, y: 0 }
  ;[cam.x, cam.y] = home(...start)
  let motion: Motion = { kind: 'idle' }
  let goal: Cell = start
  let center: Cell = start
  let ring = 0
  let veil = 0
  let pop = -1
  let hover: Cell | null = null
  let pressed: Cell | null = null
  let mouse: [number, number] | null = null
  let moved = false
  const hot = new Map<string, number>()

  /* ---------------- projection ---------------- */

  const norm = (x: number, y: number) =>
    L.p === 2 ? Math.hypot(x * L.kx, y * L.ky) : (Math.abs(x * L.kx) ** L.p + Math.abs(y * L.ky) ** L.p) ** (1 / L.p)
  const comp = (r: number) => 1 / (1 + L.A * (Math.sqrt(r * r + 0.543) - 0.737))

  function project(i: number, j: number) {
    const [hx, hy] = home(i, j)
    const dx = hx - cam.x, dy = hy - cam.y, r = norm(dx, dy)
    if (r >= REACH) return null
    const c = comp(r) * L.a
    return { x: L.cx + dx * c, y: L.cy + dy * c, d: L.a * TILE * sizeAt(r), o: fade(r), r }
  }

  /** Screen offset from the middle → wall offset. */
  function unproject(sx: number, sy: number): [number, number] {
    const x = sx / L.a, y = sy / L.a, rho = norm(x, y)
    if (rho < 1e-5) return [x, y]
    const edge = comp(REACH)
    if (rho >= REACH * edge) return [x / edge, y / edge]
    let lo = 0, hi = REACH
    for (let q = 0; q < 24; q++) {
      const m = (lo + hi) / 2
      if (m * comp(m) < rho) lo = m
      else hi = m
    }
    const k = (lo + hi) / 2 / rho
    return [x * k, y * k]
  }

  function hit(sx: number, sy: number): Cell | null {
    const w = unproject(sx - L.cx, sy - L.cy)
    const c = nearest(cam.x + w[0], cam.y + w[1])
    const p = project(...c)
    return p && p.o > 0.12 && Math.hypot(p.x - sx, p.y - sy) <= p.d / 2 ? c : null
  }

  /* ---------------- tiles ---------------- */

  const KEEP = 180
  const sprites = new Map<string, Sprite>()
  const loading = new Set<string>()
  let wanted: Array<{ r: Resolved; near: number }> = []
  let epoch = 0

  function load(r: Resolved) {
    const px = Math.ceil(L.a * TILE * L.dpr)
    const mine = epoch
    loading.add(r.code)
    const url = URL.createObjectURL(new Blob([renderJojoSvg({ code: r.code, size: Math.max(72, px), decorative: true, credit: false })], { type: 'image/svg+xml' }))
    const img = new Image()
    const done = () => {
      URL.revokeObjectURL(url)
      if (mine === epoch) loading.delete(r.code)
      wake()
    }
    img.onload = () => {
      if (mine === epoch) {
        const c = document.createElement('canvas')
        c.width = c.height = px
        c.getContext('2d')!.drawImage(img, 0, 0, px, px)
        sprites.set(r.code, { img: c, born: performance.now() })
        while (sprites.size > KEEP) sprites.delete(sprites.keys().next().value!)
      }
      done()
    }
    img.onerror = done
    img.src = url
  }

  /** A few new tiles per frame, the ones nearest the middle first. */
  function feed() {
    if (!wanted.length) return
    wanted.sort((a, b) => a.near - b.near)
    const until = performance.now() + 7
    for (const w of wanted) {
      if (loading.size >= 12 || performance.now() > until) break
      load(w.r)
    }
  }

  /* ---------------- drawing ---------------- */

  let colours = { hair: '#ccc', ring: '#fe6a4a', paper: '#fff' }
  function readColours() {
    const cs = getComputedStyle(document.documentElement)
    const v = (n: string) => cs.getPropertyValue(n).trim()
    colours = { hair: v('--blank'), ring: v('--coral'), paper: v('--paper') }
  }

  function halo(r: Resolved, p: { x: number; y: number }, d: number, a: number) {
    const ch = characterOf(r, false)
    const vb = CANVAS.viewBox.full
    const path = new Path2D(ch.silhouette)
    path.moveTo(ch.dot.cx + ch.dot.r, ch.dot.cy)
    path.arc(ch.dot.cx, ch.dot.cy, ch.dot.r, 0, TAU)
    ctx.save()
    ctx.translate(p.x - d / 2, p.y - d / 2)
    ctx.scale(d / vb.w, d / vb.h)
    ctx.translate(-vb.x, -vb.y)
    ctx.lineJoin = 'round'
    ctx.globalAlpha = a
    const px = vb.w / d
    ctx.strokeStyle = colours.ring
    ctx.lineWidth = 2 * 9 * px * (0.6 + 0.4 * a)
    ctx.stroke(path)
    ctx.globalAlpha = 1
    ctx.strokeStyle = colours.paper
    ctx.lineWidth = 2 * 5.5 * px * (0.6 + 0.4 * a)
    ctx.stroke(path)
    ctx.restore()
  }

  let liveOn = false
  function draw(now: number) {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0)
    ctx.clearRect(0, 0, L.w, L.h)
    wanted = []
    let growing = false
    const jr = REACH / L.ky / ROW_H, ir = REACH / L.kx
    for (let j = Math.ceil(cam.y / ROW_H - jr); j <= Math.floor(cam.y / ROW_H + jr); j++) {
      const o = j & 1 ? 0.5 : 0
      for (let i = Math.ceil(cam.x - o - ir); i <= Math.floor(cam.x - o + ir); i++) {
        const p = project(i, j)
        if (!p || p.o < 0.004) continue
        if (p.x < -p.d || p.x > L.w + p.d || p.y < -p.d || p.y > L.h + p.d) continue
        const r = at(i, j)
        const here = i === center[0] && j === center[1]
        const bounce = here && pop >= 0 ? 1 + 0.07 * Math.exp(-8 * pop) * Math.sin((TAU * pop) / 0.3) : 1
        const d = p.d * (hot.get(`${i},${j}`) ?? 1) * bounce
        const alpha = p.o * veil
        const s = sprites.get(r.code)
        if (!s) {
          if (!loading.has(r.code)) wanted.push({ r, near: p.r })
          ctx.globalAlpha = alpha
          ctx.fillStyle = colours.hair
          ctx.beginPath()
          ctx.roundRect(p.x - d * 0.3, p.y - d * 0.3, d * 0.6, d * 0.6, d * 0.13)
          ctx.fill()
          continue
        }
        // most recently drawn last, so the ones off screen are dropped first
        sprites.delete(r.code)
        sprites.set(r.code, s)
        const age = Math.min(1, (now - s.born) / 160)
        if (age < 1) growing = true
        if (here && ring > 0) halo(r, p, d, ring * alpha)
        if (here && liveOn) {
          liveBox.style.transform = `translate(${p.x - d / 2}px,${p.y - d / 2}px) scale(${d / liveSize})`
          continue
        }
        ctx.globalAlpha = alpha * age
        ctx.drawImage(s.img, p.x - d / 2, p.y - d / 2, d, d)
      }
    }
    ctx.globalAlpha = 1
    return growing
  }

  /* ---------------- live avatar in the middle ---------------- */

  let liveSize = 100
  function live(on: boolean) {
    liveOn = on
    liveBox.hidden = !on
  }

  /* ---------------- motion ---------------- */

  const pos = (): [number, number] => [cam.x, cam.y]

  function go(c: Cell, how: 'spring' | 'slide' | 'fly', T = 0.4) {
    goal = [c[0], c[1]]
    const to = home(...goal)
    live(false)
    if (media.matches) motion = { kind: 'cut', t: 0, to, moved: false }
    else if (how === 'spring') {
      motion = { kind: 'spring', to, zeta: clamp(0.68 + 0.075 * Math.hypot(to[0] - cam.x, to[1] - cam.y), 0.7, 0.92), landed: false }
    } else motion = { kind: 'ease', t: 0, T, from: pos(), v0: [vel.x, vel.y], to, ease: EASE[how], landed: false }
    wake()
  }

  function settle() {
    ;[cam.x, cam.y] = home(...goal)
    vel.x = vel.y = 0
    motion = { kind: 'idle' }
    center = goal
    ev.onSettle(at(...center), center)
    live(true)
  }

  const land = () => {
    pop = 0
  }

  function advance(dt: number) {
    const m = motion
    if (m.kind === 'spring') {
      // exact damped spring, independent of frame rate
      const zw = m.zeta * OMEGA, wd = OMEGA * Math.sqrt(1 - m.zeta * m.zeta)
      const e = Math.exp(-zw * dt), C = Math.cos(wd * dt), S = Math.sin(wd * dt)
      let far = 0, speed = 0
      for (const [k, q] of [['x', 0], ['y', 1]] as const) {
        const d = cam[k] - m.to[q], v = vel[k]
        const nd = e * (d * C + ((v + zw * d) / wd) * S)
        vel[k] = e * (v * C - ((zw * v + OMEGA * OMEGA * d) / wd) * S)
        cam[k] = m.to[q] + nd
        far += nd * nd
        speed += vel[k] * vel[k]
      }
      if (far < 0.02 && !m.landed) {
        m.landed = true
        land()
      }
      if (far < 4e-6 && speed < 0.0036) settle()
    } else if (m.kind === 'ease') {
      m.t += dt
      const s = Math.min(1, m.t / m.T), E = m.ease(s), b = m.T * s * (1 - s) ** 3, ox = cam.x, oy = cam.y
      cam.x = m.from[0] + (m.to[0] - m.from[0]) * E + m.v0[0] * b
      cam.y = m.from[1] + (m.to[1] - m.from[1]) * E + m.v0[1] * b
      if (dt > 0) {
        vel.x = (cam.x - ox) / dt
        vel.y = (cam.y - oy) / dt
      }
      if (s >= 0.78 && !m.landed) {
        m.landed = true
        land()
      }
      if (s >= 1) settle()
    } else if (m.kind === 'cut') {
      m.t += dt
      if (m.t < 0.06) veil = 1 - m.t / 0.06
      else {
        if (!m.moved) {
          m.moved = true
          ;[cam.x, cam.y] = m.to
        }
        veil = Math.min(1, (m.t - 0.06) / 0.06)
        if (veil >= 1) settle()
      }
    }
  }

  let raf = 0
  let last = 0
  function wake() {
    if (!raf) {
      last = 0
      raf = requestAnimationFrame(tick)
    }
  }
  function tick() {
    raf = 0
    const now = performance.now()
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    advance(dt)
    const c = nearest(cam.x, cam.y)
    if (!same(c, center)) {
      center = c
      ev.onCenter(at(...c), c)
    }
    let busy = motion.kind === 'spring' || motion.kind === 'ease' || motion.kind === 'cut'
    const to = motion.kind === 'drag' ? 0 : same(center, goal) ? 1 : 0
    if (ring !== to) {
      ring = to ? Math.min(1, ring + dt / 0.18) : Math.max(0, ring - dt / 0.1)
      busy = true
    }
    if (pop >= 0) {
      pop += dt
      if (pop > 0.6) pop = -1
      busy = true
    }
    if (mouse && motion.kind !== 'press' && motion.kind !== 'drag') hover = hit(...mouse)
    const want = new Map<string, number>()
    if (motion.kind === 'press' && pressed) want.set(String(pressed), 0.96)
    else if (hover && motion.kind !== 'drag') want.set(String(hover), 1.05)
    for (const k of want.keys()) if (!hot.has(k)) hot.set(k, 1)
    for (const [k, v] of hot) {
      const target = want.get(k) ?? 1
      const n = v + (target - v) * (1 - Math.exp(-dt * 22))
      if (Math.abs(n - target) < 8e-4) {
        if (target === 1) hot.delete(k)
        else hot.set(k, target)
      } else {
        hot.set(k, n)
        busy = true
      }
    }
    if (veil < 1 && motion.kind !== 'cut') {
      veil = Math.min(1, veil + dt / 0.24)
      busy = true
    }
    if (draw(now)) busy = true
    feed()
    if (wanted.length && loading.size < 12) busy = true
    if (busy && !raf) raf = requestAnimationFrame(tick)
  }

  /* ---------------- pointer ---------------- */

  let pid: number | null = null
  let down: [number, number] = [0, 0]
  let grab: [number, number] = [0, 0]
  let trail: Array<{ t: number; x: number; y: number }> = []
  const local = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const firstMove = () => {
    if (moved) return
    moved = true
    ev.onMoved()
  }

  const onPointerDown = (e: PointerEvent) => {
    if (pid !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    pid = e.pointerId
    canvas.setPointerCapture(pid)
    const p = local(e), w = unproject(p[0] - L.cx, p[1] - L.cy)
    if (motion.kind === 'cut') veil = 1
    motion = { kind: 'press' }
    vel.x = vel.y = 0
    down = p
    grab = [cam.x + w[0], cam.y + w[1]]
    pressed = hit(...p)
    trail = [{ t: performance.now(), ...cam }]
    canvas.classList.add('grab')
    wake()
  }
  const onPointerMove = (e: PointerEvent) => {
    const p = local(e)
    if (e.pointerType === 'mouse') mouse = p
    if (e.pointerId !== pid) {
      if (pid === null && mouse && !same(hit(...p), hover)) wake()
      return
    }
    if (motion.kind === 'press') {
      if (Math.hypot(p[0] - down[0], p[1] - down[1]) < 6) return
      motion = { kind: 'drag' }
      pressed = hover = null
      live(false)
      firstMove()
    }
    const w = unproject(p[0] - L.cx, p[1] - L.cy)
    cam.x = grab[0] - w[0]
    cam.y = grab[1] - w[1]
    const now = performance.now()
    trail.push({ t: now, ...cam })
    while (trail.length > 2 && now - trail[0].t > 80) trail.shift()
    wake()
  }

  function release(e: PointerEvent, cancelled: boolean) {
    if (e.pointerId !== pid) return
    pid = null
    canvas.classList.remove('grab')
    if (e.pointerType !== 'mouse') mouse = hover = null
    const c = pressed
    pressed = null
    if (motion.kind === 'press' && !cancelled && c) {
      if (same(c, center) && Math.hypot(cam.x - home(...c)[0], cam.y - home(...c)[1]) < 0.01) {
        goal = center
        settle()
        ev.onTapCenter()
        wake()
      } else go(c, 'slide', 0.42)
      return
    }
    let vx = 0, vy = 0
    if (motion.kind === 'drag' && !cancelled) {
      const now = performance.now(), recent = trail.filter((q) => now - q.t <= 80)
      if (recent.length > 1 && now - recent[0].t > 4) {
        const T = Math.max(12, now - recent[0].t) / 1000, z = recent[recent.length - 1]
        vx = (z.x - recent[0].x) / T
        vy = (z.y - recent[0].y) / T
      }
    }
    let px = vx * 0.12, py = vy * 0.12
    const reach = Math.hypot(px, py)
    if (Math.hypot(vx, vy) < 0.7) px = py = 0
    else if (reach > 4) {
      px *= 4 / reach
      py *= 4 / reach
    }
    const t = nearest(cam.x + px, cam.y + py), h = home(...t)
    // carry the release speed on, capped so the overshoot stays small
    const dx = h[0] - cam.x, dy = h[1] - cam.y, D = Math.hypot(dx, dy) || 1e-6, ux = dx / D, uy = dy / D
    const along = clamp(vx * ux + vy * uy, -3, OMEGA * (D * 0.6 + 0.05))
    let nx = vx - (vx * ux + vy * uy) * ux, ny = vy - (vx * ux + vy * uy) * uy
    const side = Math.hypot(nx, ny), cap = OMEGA * 0.05
    if (side > cap) {
      nx *= cap / side
      ny *= cap / side
    }
    vel.x = along * ux + nx
    vel.y = along * uy + ny
    go(t, 'spring')
  }
  const onPointerUp = (e: PointerEvent) => release(e, false)
  const onPointerCancel = (e: PointerEvent) => release(e, true)
  const onPointerLeave = () => {
    mouse = null
    if (hover) {
      hover = null
      wake()
    }
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerCancel)
  canvas.addEventListener('pointerleave', onPointerLeave)

  /* ---------------- size ---------------- */

  function layout() {
    const b = canvas.parentElement!.getBoundingClientRect()
    const w = Math.max(1, Math.round(b.width)), h = Math.max(1, Math.round(b.height))
    if (w === L.w && h === L.h) return
    L.w = w
    L.h = h
    L.cx = w / 2
    L.cy = h / 2
    L.dpr = clamp(devicePixelRatio || 1, 1, 2)
    if (h > w * 1.02) Object.assign(L, { kx: 1.95, ky: 1.25, p: 2.6, A: 0.075, a: Math.min(w / 3.3, h / 4.2) })
    else Object.assign(L, { kx: 1.05, ky: 1.62, p: 2, A: 0.06, a: Math.min(w / 6.6, h / 4.1) })
    canvas.width = Math.round(w * L.dpr)
    canvas.height = Math.round(h * L.dpr)
    liveSize = Math.max(72, Math.round(L.a * TILE))
    liveBox.style.width = liveBox.style.height = `${liveSize}px`
    liveBox.dataset.size = String(liveSize)
    sprites.clear()
    loading.clear()
    epoch++
    if (motion.kind === 'idle') ev.onSettle(at(...center), center)
    wake()
  }

  readColours()
  layout()
  live(true)
  const ro = new ResizeObserver(layout)
  ro.observe(canvas.parentElement!)

  const api: Wall = {
    get cell() {
      return center
    },
    get current() {
      return at(...center)
    },
    get settled() {
      return motion.kind === 'idle'
    },
    flyTo(c) {
      if (pid !== null) return
      const to = home(...c), dx = cam.x - to[0], dy = cam.y - to[1], D = Math.hypot(dx, dy)
      if (D < 1e-3) {
        goal = c
        settle()
        wake()
        return
      }
      if (D > 9) {
        cam.x = to[0] + (dx / D) * 8
        cam.y = to[1] + (dy / D) * 8
        vel.x = vel.y = 0
        veil = 0
      }
      go(c, 'fly', 0.5 + 0.4 * clamp(D / 9, 0, 1))
    },
    stroll() {
      if (pid !== null) return
      const a = Math.random() * TAU, r = 5.3 + Math.random() * 3.4
      go(nearest(cam.x + Math.cos(a) * r, cam.y + Math.sin(a) * r), 'fly', 0.85)
    },
    step(di, dj) {
      if (pid !== null) return
      firstMove()
      const from = motion.kind === 'idle' ? center : goal
      go([from[0] + di, from[1] + dj], 'slide', 0.3)
    },
    redraw() {
      readColours()
      wake()
    },
    destroy() {
      epoch++
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      ro.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerCancel)
      canvas.removeEventListener('pointerleave', onPointerLeave)
      sprites.clear()
      loading.clear()
    },
  }
  return api
}
