import '@fontsource-variable/fraunces/index.css'
import '@fontsource/ibm-plex-mono/400.css'
import './pick.css'
import {
  createJojoAvatar, renderJojoPng, renderJojoSvg, resolveAgent, resolveCode, STATE, JOJO_STATES,
  type JojoAvatar, type JojoState, type Resolved,
} from '../engine/core'
import { cellOf, type Cell } from './grid'
import { createWall } from './wall'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const ENGINE_URL = 'https://jojo-friends.vercel.app/engine/v1/jojo-avatar.js'
const wide = matchMedia('(min-width: 1000px)')

/* ---------------- what is on show ---------------- */

const LINES: Record<JojoState, string> = {
  idle: '跑完了，随时可以看。',
  working: '正在跑，还剩三个文件。',
  thinking: '有一条结果不对劲，我想想。',
  'needs-input': '要不要连旧接口一起测？',
  success: '全部通过，报告放在群文件里了。',
  error: '构建失败了，日志在下面。',
  offline: '（离线，回来后继续跑）',
}
const GROUNDS = [
  { id: 'none', label: '透明', css: undefined },
  { id: 'paper', label: '纸白', css: '#f6f3ec' },
  { id: 'mint', label: '薄荷', css: '#d5efe6' },
  { id: 'blush', label: '樱粉', css: '#f8dcdc' },
  { id: 'night', label: '夜蓝', css: '#1b1d3a' },
] as const

let agent = ''
let state: JojoState = 'idle'
let ground: (typeof GROUNDS)[number] = GROUNDS[0]
let who: Resolved

/** The start: a shared link restores its avatar and name, otherwise Jojo. */
function initial(): Resolved {
  const q = new URLSearchParams(location.search)
  agent = (q.get('name') ?? '').trim().slice(0, 80)
  const code = q.get('c')
  return (code && resolveCode(code)) || resolveAgent(agent || 'jojo')
}
who = initial()

const own = () => agent !== '' && resolveAgent(agent).code === who.code
const shownName = () => agent || who.name.zh

/* ---------------- avatars on the page ---------------- */

const avatars: JojoAvatar[] = []
const mount = (id: string, size: number, extra: Parameters<typeof createJojoAvatar>[1] = {}) => {
  const a = createJojoAvatar($(id), { code: who.code, size, decorative: true, ...extra })
  avatars.push(a)
  return a
}
mount('av96', 96, { gaze: 'pointer' })
mount('av40', 40)
mount('av24', 24)
mount('mini40', 40)
mount('mini24', 24)
createJojoAvatar($('other'), { agentId: '麻薯', size: 40, decorative: true })

const live = createJojoAvatar($('live'), { code: who.code, size: 160, decorative: true, gaze: 'pointer', poke: false })

function snippet() {
  const id = own() || (who.classic && !agent) ? `agentId: ${JSON.stringify(agent || who.name.en)}` : `code: '${who.code}'`
  return `<div id="agent"></div>
<script type="module">
  import { createJojoAvatar } from '${ENGINE_URL}'
  const jojo = createJojoAvatar(document.getElementById('agent'), { ${id.replace(/</g, '\\u003c')}, size: 96 })
  jojo.setState('working')
</script>`
}

function show() {
  for (const a of avatars) a.update({ code: who.code, state })
  $('whoName').textContent = shownName()
  $('whoLook').textContent = agent && !own() ? `${who.name.zh}。${who.look.zh}` : who.look.zh
  for (const n of document.querySelectorAll('.me')) n.textContent = shownName()
  $('cardState').textContent = STATE[state].label
  $('chatLine').textContent = LINES[state]
  $('code').textContent = who.code
  $('snippet').textContent = snippet()
  const back = $('homeBtn')
  back.hidden = !agent || own()
  back.textContent = `回到「${Array.from(agent).slice(0, 8).join('')}${Array.from(agent).length > 8 ? '…' : ''}」`
  for (const b of $('states').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.state === state))
  for (const b of $('grounds').children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.ground === ground.id))
  document.documentElement.style.setProperty('--ground', ground.css ?? 'transparent')
  $('panel').classList.toggle('grounded', !!ground.css)
}

function remember() {
  const q = new URLSearchParams()
  if (agent) q.set('name', agent)
  if (!own() && !(who.code === 'jj1-jojo' && !agent)) q.set('c', who.code)
  const s = q.toString()
  history.replaceState(null, '', s ? `?${s}` : location.pathname)
}

/* ---------------- the wall ---------------- */

const label = (r: Resolved) => {
  $('label').textContent = r.classic ? `${r.classic.name.en === r.classic.name.zh ? '' : `${r.classic.name.en} `}${r.classic.name.zh}` : r.look.zh
}
label(who)

const wall = createWall($<HTMLCanvasElement>('wall'), $('live'), {
  onCenter: label,
  onSettle(r) {
    const changed = r.code !== who.code
    who = r
    label(r)
    live.update({ code: r.code, size: Number($('live').dataset.size) })
    show()
    remember()
    if (changed) $('said').textContent = `${shownName()}：${r.look.zh}`
  },
  onTapCenter: () => live.poke(),
  onMoved: () => $('hints').classList.remove('show'),
}, cellOf(who))
setTimeout(() => $('hints').classList.add('show'), 600)

$('stroll').addEventListener('click', () => wall.stroll())
$('homeBtn').addEventListener('click', () => wall.flyTo(cellOf(resolveAgent(agent))))

const ARROWS: Record<string, Cell> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
$('wall').addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const d = ARROWS[e.key]
  if (d) {
    e.preventDefault()
    wall.step(...d)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    if (wide.matches) live.poke()
    else openPanel()
  }
})

/* ---------------- name ---------------- */

const input = $<HTMLInputElement>('name')
input.value = agent
let timer = 0
let composing = false

function commit() {
  clearTimeout(timer)
  timer = 0
  const v = input.value.trim()
  const code = resolveCode(v)
  if (code) {
    // a pasted code picks the avatar and leaves the name alone
    input.value = agent
    wall.flyTo(cellOf(code))
    return
  }
  if (v === agent) return
  agent = v
  show()
  if (v) wall.flyTo(cellOf(resolveAgent(v)))
  else remember()
}
const schedule = () => {
  clearTimeout(timer)
  if (!composing) timer = window.setTimeout(commit, 280)
}
input.addEventListener('compositionstart', () => {
  composing = true
  clearTimeout(timer)
})
input.addEventListener('compositionend', () => {
  composing = false
  schedule()
})
input.addEventListener('input', schedule)
$('find').addEventListener('submit', (e) => {
  e.preventDefault()
  if (composing) return
  commit()
  $('wall').focus({ preventScroll: true })
})

/* ---------------- state and ground ---------------- */

for (const s of JOJO_STATES) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'chip'
  b.dataset.state = s
  b.textContent = STATE[s].label
  b.addEventListener('click', () => {
    if (s === state) for (const a of avatars) a.replay()
    state = s
    show()
  })
  $('states').append(b)
}
for (const g of GROUNDS) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'swatch'
  b.dataset.ground = g.id
  b.title = b.ariaLabel = `${g.label}底`
  if (g.css) b.style.background = g.css
  b.addEventListener('click', () => {
    ground = g
    show()
  })
  $('grounds').append(b)
}

/* ---------------- take it away ---------------- */

let toldTimer = 0
function tell(s: string) {
  $('told').textContent = s
  clearTimeout(toldTimer)
  toldTimer = window.setTimeout(() => ($('told').textContent = ''), 4000)
}

const art = (size: number) => ({
  code: who.code, state, size, title: shownName(),
  ...(ground.css ? { background: ground.css, padding: 0.09 } : {}),
})
const fileName = (ext: string) =>
  `${shownName().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 40)}-${who.code}${state === 'idle' ? '' : `-${state}`}.${ext}`

function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

$('png').addEventListener('click', async () => {
  try {
    const name = fileName('png')
    save(await renderJojoPng(art(1024)), name)
    tell('已导出 1024 × 1024 PNG')
  } catch {
    tell('这个浏览器没能生成 PNG，可以改用 SVG')
  }
})
$('svg').addEventListener('click', () => {
  save(new Blob([renderJojoSvg(art(512))], { type: 'image/svg+xml' }), fileName('svg'))
  tell('已导出 SVG')
})

async function copy(text: string, said: string, from: string) {
  try {
    await navigator.clipboard.writeText(text)
    tell(said)
  } catch {
    // leave the text selected so one keystroke copies it
    getSelection()?.selectAllChildren($(from))
    tell('没能自动复制，内容已选中，请手动复制')
  }
}
$('copyCode').addEventListener('click', () => copy(who.code, `已复制 ${who.code}`, 'code'))
$('copySnippet').addEventListener('click', () => copy(snippet(), '已复制接入代码', 'snippet'))

/* ---------------- the panel as a sheet on small screens ---------------- */

const panel = $('panel')
const stage = document.querySelector<HTMLElement>('.stage')!
function sheetMode() {
  const open = panel.classList.contains('open')
  const modal = !wide.matches && open
  panel.inert = !wide.matches && !open
  stage.inert = modal
  if (modal) {
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
  } else {
    panel.removeAttribute('role')
    panel.removeAttribute('aria-modal')
  }
}
function openPanel() {
  panel.classList.add('open')
  sheetMode()
  $('shut').focus({ preventScroll: true })
}
function closePanel() {
  panel.classList.remove('open')
  sheetMode()
  $('open').focus({ preventScroll: true })
}
$('open').addEventListener('click', openPanel)
$('shut').addEventListener('click', closePanel)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !wide.matches && panel.classList.contains('open')) closePanel()
})
wide.addEventListener('change', () => {
  panel.classList.remove('open')
  sheetMode()
})
sheetMode()

/* ---------------- theme ---------------- */

const root = document.documentElement
const paintTheme = () => {
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', getComputedStyle(root).getPropertyValue('--paper').trim())
  wall.redraw()
}
$('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem('jojo-theme', root.dataset.theme)
  } catch { /* private mode: the choice lasts for this page */ }
  paintTheme()
})
paintTheme()
show()
