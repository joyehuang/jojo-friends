import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  JOJO_VARIANTS_2, resolveAgent, resolveClassic, resolveCode,
  type JojoState, type Resolved,
} from '../../engine/core'
import {
  Avatar, AvatarStatic, CHARACTER_LIST, EMOTIONS, EMOTION_IDS,
  type Character, type EmotionId,
} from '../../library'
import { FIRST_WAVE, SECOND_WAVE } from '../../library/characters'
import { EngineAvatar, GROUNDS, TryOnPanel, type Ground } from '../components/TryOnPanel'
import { WallStage } from '../components/WallStage'
import { Link, navigate, useLocation } from '../router'
import { AUTHOR, LICENSE, REPO } from '../site-config'

const pad = (n: number) => String(n).padStart(2, '0')
const SHOW: EmotionId[] = ['happy', 'surprised', 'sleepy', 'cry']
type WaveFilter = 'all' | 'wave1' | 'wave2'

export function matches(c: Character, q: string) {
  const s = q.trim().toLowerCase().replace(/^no\.?\s*|^#/, '')
  if (!s) return true
  if (/^\d+$/.test(s)) return c.no === Number(s)
  return (
    c.id.includes(s) ||
    c.name.en.toLowerCase().includes(s) ||
    c.name.zh.includes(q.trim()) ||
    c.persona.zh.includes(q.trim())
  )
}

function readInitialSelection(): { who: Resolved; agent: string; hasQuery: boolean } {
  if (typeof location === 'undefined') return { who: resolveClassic(CHARACTER_LIST[0]), agent: '', hasQuery: false }
  const q = new URLSearchParams(location.search)
  const agent = (q.get('name') ?? '').trim().slice(0, 80)
  const code = q.get('c')
  const hasQuery = Boolean(agent || code)
  const who = (code && resolveCode(code)) || resolveAgent(agent || 'jojo', 2)
  return { who, agent, hasQuery }
}

function useWide(query = '(min-width: 1000px)') {
  const [wide, setWide] = useState(() => (typeof matchMedia === 'function' ? matchMedia(query).matches : true))
  useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const mq = matchMedia(query)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return wide
}

function DirectoryCard({
  c, selected, onSelect,
}: {
  c: Character
  selected: boolean
  onSelect: (c: Character) => void
}) {
  const [hot, setHot] = useState(false)
  return (
    <li className={`card${selected ? ' selected' : ''}`}>
      <button
        type='button'
        className='card-btn'
        aria-pressed={selected}
        onClick={() => onSelect(c)}
        onPointerEnter={() => setHot(true)}
        onPointerLeave={() => setHot(false)}
        onFocus={() => setHot(true)}
        onBlur={() => setHot(false)}
        aria-label={`选择 No.${pad(c.no)} ${c.name.en}（${c.name.zh}）：${c.persona.zh}`}
      >
        <span className='card-top'>
          <span className='card-no'>No.{pad(c.no)}</span>
          {c.no > 26 && <span className='card-wave'>二代</span>}
        </span>
        <span className='card-art'>
          <Avatar character={c.id} emotion={hot || selected ? 'happy' : 'calm'} motion='transitions' size='100%' decorative />
        </span>
        <span className='card-name'>
          <span className='en'>{c.name.en}</span>
          <span className='zh'>{c.name.zh}</span>
        </span>
        <span className='card-persona'>{c.persona.zh}</span>
      </button>
      <Link to={`/c/${c.id}`} className='card-detail' title={`打开 ${c.name.en} 的 16 种表情完整试玩页`}>
        试玩
      </Link>
    </li>
  )
}

export function Home({ routeMode }: { routeMode: 'directory' | 'wall' }) {
  const { path } = useLocation()
  const isWide = useWide()
  const init = useMemo(readInitialSelection, [])

  const [mode, setMode] = useState<'directory' | 'wall'>(() =>
    routeMode === 'wall' || init.hasQuery ? 'wall' : 'directory',
  )
  const [who, setWho] = useState<Resolved>(init.who)
  const [agent, setAgent] = useState<string>(init.agent)
  const [state, setState] = useState<JojoState>('idle')
  const [ground, setGround] = useState<Ground>(GROUNDS[0])
  const [sheetOpen, setSheetOpen] = useState(false)

  // Directory-only filter state
  const [q, setQ] = useState('')
  const [wave, setWave] = useState<WaveFilter>('all')
  const [show, setShow] = useState<EmotionId>('happy')

  // Sync mode when top navigation switches between / and /pick
  useEffect(() => {
    setMode(routeMode)
  }, [routeMode])

  // Close mobile sheet if resized to wide
  useEffect(() => {
    if (isWide && sheetOpen) setSheetOpen(false)
  }, [isWide, sheetOpen])

  // Sync URL query params (?name= & ?c=) without losing / or /pick
  const syncUrl = useCallback((nextWho: Resolved, nextAgent: string, nextMode: 'directory' | 'wall', push = false) => {
    const params = new URLSearchParams()
    const own = nextAgent !== '' && resolveAgent(nextAgent, 2).code === nextWho.code
    if (nextAgent) params.set('name', nextAgent)
    if (!own && !(nextWho.code === 'jj1-jojo' && !nextAgent)) params.set('c', nextWho.code)
    const base = nextMode === 'wall' ? '/pick' : '/'
    const s = params.toString()
    const url = s ? `${base}?${s}` : base
    if (push) navigate(url)
    else if (url !== location.pathname + location.search) history.replaceState(null, '', url)
  }, [])

  const switchMode = useCallback((next: 'directory' | 'wall') => {
    setMode(next)
    syncUrl(who, agent, next, true)
  }, [who, agent, syncUrl])

  const handleSelectWall = useCallback((r: Resolved) => {
    setWho(r)
    syncUrl(r, agent, 'wall', false)
  }, [agent, syncUrl])

  const handleAgentChange = useCallback((name: string) => {
    setAgent(name)
    if (!name) syncUrl(who, '', mode, false)
  }, [who, mode, syncUrl])

  const handleSelectCharacter = useCallback((c: Character) => {
    const r = resolveClassic(c)
    setWho(r)
    syncUrl(r, agent, mode, false)
  }, [agent, mode, syncUrl])

  const handleFindOnWall = useCallback((raw: string) => {
    const v = raw.trim()
    if (!v) return
    const code = resolveCode(v)
    if (code) {
      setWho(code)
      setMode('wall')
      syncUrl(code, agent, 'wall', true)
    } else {
      const target = resolveAgent(v, 2)
      setAgent(v)
      setWho(target)
      setMode('wall')
      syncUrl(target, v, 'wall', true)
    }
  }, [agent, syncUrl])

  const list = useMemo(() => {
    const base = wave === 'wave1' ? FIRST_WAVE : wave === 'wave2' ? SECOND_WAVE : CHARACTER_LIST
    return base.filter((c) => matches(c, q))
  }, [q, wave])

  const variantsWan = Math.round(JOJO_VARIANTS_2 / 10_000).toLocaleString('zh-CN')
  const selectedId = who.classic?.id ?? null

  return (
    <div className={`studio${mode === 'wall' ? ' is-wall' : ' is-dir'}`} data-route={path}>
      <section className='studio-main' aria-label={mode === 'wall' ? '无限选角墙' : '52 位角色图鉴'}>
        <div className='studio-bar'>
          <div className='mode-tabs' role='tablist' aria-label='浏览方式'>
            <button
              type='button'
              role='tab'
              aria-selected={mode === 'directory'}
              className='mode-tab'
              onClick={() => switchMode('directory')}
            >
              52 位图鉴
            </button>
            <button
              type='button'
              role='tab'
              aria-selected={mode === 'wall'}
              className='mode-tab'
              onClick={() => switchMode('wall')}
            >
              无限画板 <span className='mode-count'>{variantsWan} 万分身</span>
            </button>
          </div>
          {mode === 'directory' && (
            <div className='studio-facts' aria-label='家族概览'>
              <span><b>{CHARACTER_LIST.length}</b> 角色</span>
              <span><b>{EMOTION_IDS.length}</b> 表情</span>
              <span><b>7</b> Agent 状态</span>
            </div>
          )}
        </div>

        {mode === 'wall' ? (
          <WallStage
            who={who}
            agent={agent}
            state={state}
            isWide={isWide}
            onSelect={handleSelectWall}
            onAgentChange={handleAgentChange}
            onOpenPanel={() => setSheetOpen(true)}
          />
        ) : (
          <div className='dir-scroll'>
            <div className='dir-inner'>
              <header className='dir-hero'>
                <div>
                  <p className='eyebrow'>52 Characters · Generation 2 Avatar Engine</p>
                  <h1 className='dir-title'>Jojo <em>&amp;</em> Friends</h1>
                  <p className='dir-lead'>
                    52 位独立造型的家族小伙伴，加上由它们轮廓与部件重组的 {variantsWan} 万种 Agent 分身。
                    点选任意一位即可在右侧实时试穿 7 种状态并导出 PNG / SVG / 短码，或直接切进无限画板自由探索。
                  </p>
                </div>
                <div className='dir-hero-actions'>
                  <button type='button' className='btn' onClick={() => switchMode('wall')}>
                    打开无限选角墙
                  </button>
                  <Link to='/about' className='btn ghost'>
                    授权与说明
                  </Link>
                </div>
              </header>

              <section className='dir-controls' aria-label='筛选与查找'>
                <div className='chips' role='group' aria-label='按批次筛选'>
                  <button type='button' className='chip' aria-pressed={wave === 'all'} onClick={() => setWave('all')}>
                    全部 {CHARACTER_LIST.length}
                  </button>
                  <button type='button' className='chip' aria-pressed={wave === 'wave1'} onClick={() => setWave('wave1')}>
                    初代 01–26
                  </button>
                  <button type='button' className='chip' aria-pressed={wave === 'wave2'} onClick={() => setWave('wave2')}>
                    二代 27–52
                  </button>
                </div>

                <form
                  className='dir-search'
                  role='search'
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (list.length === 1) handleSelectCharacter(list[0])
                    else if (list.length === 0 && q.trim()) handleFindOnWall(q)
                  }}
                >
                  <label htmlFor='dir-q' className='vh'>查找角色或输入 Agent 名字</label>
                  <input
                    id='dir-q'
                    type='search'
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder='搜名字、编号或 Agent 名，如 Mochi、小恶、30'
                    autoComplete='off'
                  />
                </form>
              </section>

              <p className='count' aria-live='polite'>
                {q ? `找到 ${list.length} 位` : `共 ${list.length} 位角色，点击卡片在试穿面板中预览，点右上「试玩」看全部 16 种表情。`}
              </p>

              {list.length ? (
                <ul className='cards studio-cards'>
                  {list.map((c) => (
                    <DirectoryCard
                      key={c.id}
                      c={c}
                      selected={selectedId === c.id}
                      onSelect={handleSelectCharacter}
                    />
                  ))}
                </ul>
              ) : (
                <div className='empty-wall'>
                  <p className='empty'>图鉴里没有叫「{q}」的固定角色，但它可以拥有专属分身！</p>
                  <button type='button' className='btn' onClick={() => handleFindOnWall(q)}>
                    在无限画板中生成「{q.trim()}」的专属 Jojo →
                  </button>
                </div>
              )}

              <section className='samefeel' aria-labelledby='same-title'>
                <div className='section-head'>
                  <h2 id='same-title'>同一种表情，五十二张不同的脸</h2>
                  <div className='chips' role='group' aria-label='选择表情'>
                    {SHOW.map((e) => (
                      <button key={e} type='button' className='chip' aria-pressed={show === e} onClick={() => setShow(e)}>
                        {EMOTIONS[e].label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className='prose'>
                  表情是一份共享的姿态协议：每位角色用自己的眼睛、嘴、脸板与小配件去演同一个情绪。点击任意一位进入该表情试玩。
                </p>
                <ul className='strip'>
                  {CHARACTER_LIST.map((c) => (
                    <li key={c.id}>
                      <Link to={`/c/${c.id}?e=${show}`} title={`${c.name.en} ${c.name.zh}：${EMOTIONS[show].label}`}>
                        <AvatarStatic character={c.id} emotion={show} size='100%' intensity={0.8} decorative />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>

              <footer className='foot dir-foot'>
                <p>
                  <strong>Jojo &amp; Friends</strong> 是 <a href={AUTHOR.url} rel='noopener'>{AUTHOR.name}</a> 的个人角色 IP。
                  代码按 MIT、角色形象按 <a href={LICENSE.url} rel='noopener'>CC BY 4.0</a> 开放，使用时请署名。
                </p>
                <p className='foot-links'>
                  <Link to='/about'>关于与使用授权</Link>
                  <a href={REPO} rel='noopener'>源代码</a>
                  <a href={AUTHOR.contact} rel='noopener'>联系 {AUTHOR.name}</a>
                </p>
              </footer>
            </div>
          </div>
        )}

        {/* Mobile bottom dock for directory mode (wall mode already renders its own dock) */}
        {mode === 'directory' && (
          <div className='mobile-dock' aria-label='当前选中角色'>
            <div className='mobile-dock-av' aria-hidden='true'>
              <EngineAvatar code={who.code} state={state} size={40} />
              <EngineAvatar code={who.code} state={state} size={24} />
            </div>
            <div className='mobile-dock-info'>
              <strong>
                {agent || (who.classic ? (who.classic.name.en === who.classic.name.zh ? who.classic.name.en : `${who.classic.name.en} ${who.classic.name.zh}`) : who.name.zh)}
              </strong>
              <span>{who.code}</span>
            </div>
            <button type='button' className='btn small' onClick={() => setSheetOpen(true)}>
              试穿和导出
            </button>
          </div>
        )}
      </section>

      <TryOnPanel
        who={who}
        agent={agent}
        state={state}
        ground={ground}
        mode={mode}
        open={sheetOpen}
        isWide={isWide}
        onStateChange={setState}
        onGroundChange={setGround}
        onClose={() => setSheetOpen(false)}
        onLocateOnWall={() => switchMode('wall')}
      />
    </div>
  )
}
