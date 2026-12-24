import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  createJojoAvatar, resolveAgent, resolveCode,
  type JojoAvatar, type JojoState, type Resolved,
} from '../../engine/core'
import { cellOf, type Cell } from '../../pick/grid'
import { createWall, type Wall } from '../../pick/wall'
import { useTheme } from '../theme'

const ARROWS: Record<string, Cell> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

export interface WallStageProps {
  who: Resolved
  agent: string
  state: JojoState
  isWide: boolean
  onSelect: (r: Resolved) => void
  onAgentChange: (name: string) => void
  onOpenPanel: () => void
}

const labelText = (r: Resolved) =>
  r.classic ? `${r.classic.name.en === r.classic.name.zh ? '' : `${r.classic.name.en} `}${r.classic.name.zh}` : r.look.zh

export function WallStage({ who, agent, state, isWide, onSelect, onAgentChange, onOpenPanel }: WallStageProps) {
  const { theme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const liveBoxRef = useRef<HTMLDivElement>(null)
  const wallRef = useRef<Wall | null>(null)
  const liveRef = useRef<JojoAvatar | null>(null)
  const settledCode = useRef(who.code)
  const [centerLabel, setCenterLabel] = useState(() => labelText(who))
  const [showHints, setShowHints] = useState(false)
  const [inputVal, setInputVal] = useState(agent)
  const composing = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const stateRef = useRef(state)
  stateRef.current = state

  // keep input synced when agent changes externally (e.g. from directory search)
  useEffect(() => {
    setInputVal(agent)
  }, [agent])

  // mount the infinite canvas wall + center live avatar
  useEffect(() => {
    const canvas = canvasRef.current
    const liveBox = liveBoxRef.current
    if (!canvas || !liveBox) return

    const live = createJojoAvatar(liveBox, {
      code: who.code,
      state: stateRef.current,
      size: 160,
      decorative: true,
      gaze: 'pointer',
      poke: false,
    })
    liveRef.current = live

    const wall = createWall(canvas, liveBox, {
      onCenter: (r) => setCenterLabel(labelText(r)),
      onSettle: (r) => {
        settledCode.current = r.code
        setCenterLabel(labelText(r))
        live.update({ code: r.code, state: stateRef.current, size: Number(liveBox.dataset.size) || 160 })
        onSelectRef.current(r)
      },
      onTapCenter: () => live.poke(),
      onMoved: () => setShowHints(false),
    }, cellOf(who))
    wallRef.current = wall

    const hintTimer = window.setTimeout(() => setShowHints(true), 500)
    return () => {
      clearTimeout(hintTimer)
      clearTimeout(timer.current)
      wall.destroy()
      wallRef.current = null
      live.destroy()
      liveRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // sync external selection (e.g., picked from directory or URL) onto the wall
  useEffect(() => {
    if (who.code !== settledCode.current && wallRef.current) {
      settledCode.current = who.code
      wallRef.current.flyTo(cellOf(who))
    }
  }, [who])

  // sync agent state onto the center live avatar
  useEffect(() => {
    liveRef.current?.update({ code: who.code, state })
  }, [who.code, state])

  // redraw canvas when theme changes so halo & placeholder colours update immediately
  useEffect(() => {
    const id = requestAnimationFrame(() => wallRef.current?.redraw())
    return () => cancelAnimationFrame(id)
  }, [theme])

  const commit = (raw: string) => {
    clearTimeout(timer.current)
    const v = raw.trim()
    const code = resolveCode(v)
    if (code) {
      setInputVal(agent)
      settledCode.current = code.code
      wallRef.current?.flyTo(cellOf(code))
      onSelect(code)
      return
    }
    if (v === agent) return
    onAgentChange(v)
    if (v) {
      const target = resolveAgent(v, 2)
      settledCode.current = target.code
      wallRef.current?.flyTo(cellOf(target))
      onSelect(target)
    }
  }

  const schedule = (next: string) => {
    setInputVal(next)
    clearTimeout(timer.current)
    if (!composing.current) {
      timer.current = setTimeout(() => commit(next), 280)
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (composing.current) return
    commit(inputVal)
    canvasRef.current?.focus({ preventScroll: true })
  }

  const onCanvasKeyDown = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const d = ARROWS[e.key]
    if (d) {
      e.preventDefault()
      wallRef.current?.step(...d)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (isWide) liveRef.current?.poke()
      else onOpenPanel()
    }
  }

  const own = agent !== '' && resolveAgent(agent, 2).code === who.code
  const shortAgent = Array.from(agent).slice(0, 8).join('') + (Array.from(agent).length > 8 ? '…' : '')

  return (
    <div className='wall-stage'>
      <form className='wall-find' autoComplete='off' onSubmit={onSubmit}>
        <label htmlFor='wall-name'>给 Agent 挑一只 Jojo · 52 位家族在中心，往外是 9,667 万种分身</label>
        <input
          id='wall-name'
          type='text'
          maxLength={80}
          value={inputVal}
          placeholder='输入它的名字或短码'
          autoCapitalize='off'
          spellCheck={false}
          enterKeyHint='go'
          onCompositionStart={() => {
            composing.current = true
            clearTimeout(timer.current)
          }}
          onCompositionEnd={(e) => {
            composing.current = false
            schedule(e.currentTarget.value)
          }}
          onChange={(e) => schedule(e.target.value)}
        />
      </form>

      <div className='wallbox'>
        <canvas
          ref={canvasRef}
          className='wall-canvas'
          tabIndex={0}
          role='application'
          aria-label='Jojo 无限选角墙。左右键换神情，上下键换轮廓，回车戳一下或打开试穿面板'
          onKeyDown={onCanvasKeyDown}
        />
        <div ref={liveBoxRef} className='wall-live' aria-hidden='true' hidden />
        <div className={`wall-hints${showHints ? ' show' : ''}`} aria-hidden='true'>
          <span className='l'>换神情</span>
          <span className='r'>换神情</span>
          <span className='t'>换轮廓</span>
          <span className='b'>换轮廓</span>
        </div>
      </div>

      <div className='wall-dock'>
        <p className='wall-label'>{centerLabel}</p>
        <div className='wall-moves'>
          {agent && !own && (
            <button
              type='button'
              className='btn ghost small'
              onClick={() => {
                const target = resolveAgent(agent, 2)
                settledCode.current = target.code
                wallRef.current?.flyTo(cellOf(target))
                onSelect(target)
              }}
            >
              回到「{shortAgent}」
            </button>
          )}
          <button type='button' className='btn ghost small' onClick={() => wallRef.current?.stroll()}>
            随便走走
          </button>
          <button type='button' className='btn small mobile-only' onClick={onOpenPanel}>
            试穿和导出
          </button>
        </div>
      </div>
    </div>
  )
}
