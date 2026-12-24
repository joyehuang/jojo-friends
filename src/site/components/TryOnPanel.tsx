import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import {
  createJojoAvatar, JOJO_STATES, renderJojoPng, renderJojoSvg, resolveAgent, STATE,
  type JojoAvatar, type JojoState, type Resolved,
} from '../../engine/core'
import { Link } from '../router'
import { LICENSE, REPO } from '../site-config'

const ENGINE_URL = 'https://jojo-friends.vercel.app/engine/v1/jojo-avatar.js'

export const GROUNDS = [
  { id: 'none', label: '透明', css: undefined },
  { id: 'paper', label: '纸白', css: '#f6f3ec' },
  { id: 'mint', label: '薄荷', css: '#d5efe6' },
  { id: 'blush', label: '樱粉', css: '#f8dcdc' },
  { id: 'night', label: '夜蓝', css: '#1b1d3a' },
] as const
export type Ground = (typeof GROUNDS)[number]

const LINES: Record<JojoState, string> = {
  idle: '跑完了，随时可以看。',
  working: '正在跑，还剩三个文件。',
  thinking: '有一条结果不对劲，我想想。',
  'needs-input': '要不要连旧接口一起测？',
  success: '全部通过，报告放在群文件里了。',
  error: '构建失败了，日志在下面。',
  offline: '（离线，回来后继续跑）',
}

export interface LiveAvatarHandle {
  replay(): void
  poke(): void
}

export function EngineAvatar(props: {
  code?: string
  agentId?: string
  state?: JojoState
  size: number
  gaze?: 'auto' | 'pointer' | 'center'
  poke?: boolean
  className?: string
  ref?: Ref<LiveAvatarHandle>
}) {
  const box = useRef<HTMLDivElement>(null)
  const inst = useRef<JojoAvatar | null>(null)

  useImperativeHandle(props.ref, () => ({
    replay: () => inst.current?.replay(),
    poke: () => inst.current?.poke(),
  }), [])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const av = createJojoAvatar(el, {
      code: props.code,
      agentId: props.agentId,
      state: props.state ?? 'idle',
      size: props.size,
      gaze: props.gaze,
      poke: props.poke,
      decorative: true,
    })
    inst.current = av
    return () => {
      av.destroy()
      inst.current = null
    }
    // mount once; updates go through av.update below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    inst.current?.update({
      code: props.code,
      agentId: props.agentId,
      state: props.state ?? 'idle',
      size: props.size,
      gaze: props.gaze,
      poke: props.poke,
      decorative: true,
    })
  }, [props.code, props.agentId, props.state, props.size, props.gaze, props.poke])

  return <div ref={box} className={props.className} />
}

export interface TryOnPanelProps {
  who: Resolved
  agent: string
  state: JojoState
  ground: Ground
  mode: 'directory' | 'wall'
  open: boolean
  isWide: boolean
  onStateChange: (s: JojoState) => void
  onGroundChange: (g: Ground) => void
  onClose: () => void
  onLocateOnWall?: () => void
}

export function TryOnPanel({
  who, agent, state, ground, mode, open, isWide,
  onStateChange, onGroundChange, onClose, onLocateOnWall,
}: TryOnPanelProps) {
  const [told, setTold] = useState('')
  const toldTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const av96 = useRef<LiveAvatarHandle>(null)
  const av40 = useRef<LiveAvatarHandle>(null)
  const av24 = useRef<LiveAvatarHandle>(null)
  const codeRef = useRef<HTMLElement>(null)
  const snippetRef = useRef<HTMLPreElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => () => clearTimeout(toldTimer.current), [])

  useEffect(() => {
    if (!isWide && open) closeRef.current?.focus({ preventScroll: true })
  }, [isWide, open])

  useEffect(() => {
    if (isWide || !open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isWide, open, onClose])

  const own = agent !== '' && resolveAgent(agent, 2).code === who.code
  const classicLabel = who.classic
    ? (who.classic.name.en === who.classic.name.zh ? who.classic.name.en : `${who.classic.name.en} ${who.classic.name.zh}`)
    : who.name.zh
  const shownName = agent || classicLabel
  const shortName = agent || who.name.zh
  const lookLine = agent && !own ? `${who.name.zh}。${who.look.zh}` : who.look.zh

  const snippet = (() => {
    const isV2 = who.code.startsWith('jj2-')
    let id: string
    if (own) id = `agentId: ${JSON.stringify(agent)}, generation: 2`
    else if (who.classic && !agent) id = isV2 ? `agentId: ${JSON.stringify(who.name.en)}, generation: 2` : `agentId: ${JSON.stringify(who.name.en)}`
    else id = `code: '${who.code}'`
    return `<div id="agent"></div>
<script type="module">
  import { createJojoAvatar } from '${ENGINE_URL}'
  const jojo = createJojoAvatar(document.getElementById('agent'), { ${id.replace(/</g, '\\u003c')}, size: 96 })
  jojo.setState('${state === 'idle' ? 'working' : state}')
</script>`
  })()

  const tell = (msg: string) => {
    setTold(msg)
    clearTimeout(toldTimer.current)
    toldTimer.current = setTimeout(() => setTold(''), 4000)
  }

  const artOpts = (size: number) => ({
    code: who.code,
    state,
    size,
    title: shortName,
    ...(ground.css ? { background: ground.css, padding: 0.09 } : {}),
  })
  const fileName = (ext: string) =>
    `${shortName.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').slice(0, 40)}-${who.code}${state === 'idle' ? '' : `-${state}`}.${ext}`

  const saveBlob = (blob: Blob, name: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }

  const onDownloadPng = async () => {
    try {
      saveBlob(await renderJojoPng(artOpts(1024)), fileName('png'))
      tell('已导出 1024 × 1024 PNG')
    } catch {
      tell('这个浏览器没能生成 PNG，可以改用 SVG')
    }
  }

  const onDownloadSvg = () => {
    saveBlob(new Blob([renderJojoSvg(artOpts(512))], { type: 'image/svg+xml' }), fileName('svg'))
    tell('已导出 SVG')
  }

  const copyText = async (text: string, okMsg: string, el: HTMLElement | null) => {
    try {
      await navigator.clipboard.writeText(text)
      tell(okMsg)
    } catch {
      if (el) getSelection()?.selectAllChildren(el)
      tell('没能自动复制，内容已选中，请手动复制')
    }
  }

  const handleStateClick = (s: JojoState) => {
    if (s === state) {
      av96.current?.replay()
      av40.current?.replay()
      av24.current?.replay()
    }
    onStateChange(s)
  }

  const modal = !isWide && open

  return (
    <>
      {modal && <div className='sheet-backdrop' aria-hidden='true' onClick={onClose} />}
      <aside
        className={`try-panel${ground.css ? ' grounded' : ''}${open ? ' open' : ''}`}
        aria-label='试穿和导出'
        role={modal ? 'dialog' : undefined}
        aria-modal={modal ? 'true' : undefined}
        style={{ ['--ground' as string]: ground.css ?? 'transparent' } as CSSProperties}
      >
        <button ref={closeRef} className='icon-btn shut' type='button' aria-label='关闭试穿面板' onClick={onClose}>
          <svg viewBox='0 0 24 24' aria-hidden='true'><path d='M6 6l12 12M18 6L6 18' /></svg>
        </button>

        <div className='try-who'>
          <div className='try-who-head'>
            <h2>{shownName}</h2>
            {who.classic && <span className='try-badge'>No.{String(who.classic.no).padStart(2, '0')}</span>}
          </div>
          <p>{lookLine}</p>
          {who.classic?.spec.quirk && (
            <p className='try-quirk'>小动作：{who.classic.spec.quirk.zh}</p>
          )}
          <div className='try-links'>
            {who.classic && (
              <Link to={`/c/${who.classic.id}`} className='try-pill-link' onClick={modal ? onClose : undefined}>
                16 种表情完整试玩 →
              </Link>
            )}
            {mode === 'directory' && onLocateOnWall && (
              <button
                type='button'
                className='try-pill-link'
                onClick={() => {
                  if (modal) onClose()
                  onLocateOnWall()
                }}
              >
                在无限画板中定位
              </button>
            )}
          </div>
        </div>

        <div className='try-states' role='group' aria-label='Agent 状态'>
          {JOJO_STATES.map((s) => (
            <button
              key={s}
              type='button'
              className='try-chip'
              aria-pressed={state === s}
              onClick={() => handleStateClick(s)}
            >
              {STATE[s].label}
            </button>
          ))}
        </div>

        <section className='try-scene try-card'>
          <h3>名片 <span>96</span></h3>
          <div className='try-row'>
            <EngineAvatar ref={av96} code={who.code} state={state} size={96} gaze='pointer' className='try-av s96' />
            <div className='try-say'>
              <b>{shortName}</b>
              <span>{STATE[state].label}</span>
            </div>
          </div>
        </section>

        <section className='try-scene try-chat'>
          <h3>群聊 <span>40</span></h3>
          <div className='try-row'>
            <EngineAvatar agentId='麻薯' size={40} className='try-av s40 try-other' />
            <div className='try-say'><small>麻薯</small><p>测试跑得怎么样了？</p></div>
          </div>
          <div className='try-row'>
            <EngineAvatar ref={av40} code={who.code} state={state} size={40} className='try-av s40' />
            <div className='try-say'><small>{shortName}</small><p>{LINES[state]}</p></div>
          </div>
        </section>

        <section className='try-scene try-note'>
          <h3>评论 <span>24</span></h3>
          <div className='try-row'>
            <EngineAvatar ref={av24} code={who.code} state={state} size={24} className='try-av s24' />
            <div className='try-say try-one'><b>{shortName}</b><p>这一版可以合并了。</p></div>
          </div>
        </section>

        <section className='try-take' aria-label='带走'>
          <div className='try-grounds' role='group' aria-label='头像底色'>
            {GROUNDS.map((g) => (
              <button
                key={g.id}
                type='button'
                className='try-swatch'
                aria-pressed={ground.id === g.id}
                title={`${g.label}底`}
                aria-label={`${g.label}底`}
                style={g.css ? { background: g.css } : undefined}
                onClick={() => onGroundChange(g)}
              />
            ))}
          </div>
          <div className='try-btns'>
            <button type='button' className='btn' onClick={onDownloadPng}>下载 PNG</button>
            <button type='button' className='btn ghost' onClick={onDownloadSvg}>下载 SVG</button>
          </div>
          <div className='try-copy'>
            <code ref={codeRef}>{who.code}</code>
            <button type='button' className='try-link' onClick={() => copyText(who.code, `已复制 ${who.code}`, codeRef.current)}>复制短码</button>
          </div>
          <div className='try-copy tall'>
            <pre ref={snippetRef} tabIndex={0} aria-label='接入代码'>{snippet}</pre>
            <button type='button' className='try-link' onClick={() => copyText(snippet, '已复制接入代码', snippetRef.current)}>复制接入代码</button>
          </div>
          {told && <p className='try-told' role='status'>{told}</p>}
          <p className='try-legal'>
            形象按 <a href={LICENSE.url} rel='noopener'>CC BY 4.0</a> 使用，署名 {LICENSE.credit}。
            <a href={`${REPO}/tree/main/packages/avatar-engine`} rel='noopener'>引擎文档</a>
          </p>
        </section>
      </aside>
    </>
  )
}
