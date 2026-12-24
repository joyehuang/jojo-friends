import { useEffect } from 'react'
import { CHARACTER_LIST, CHARACTERS } from '../library'
import { LookProvider } from './look'
import { About } from './pages/About'
import { CharacterPage } from './pages/CharacterPage'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { Link, navigate, useLocation } from './router'
import { AUTHOR, LICENSE, REPO } from './site-config'
import { ThemeProvider, useTheme } from './theme'

function Header({ path, studio }: { path: string; studio: boolean }) {
  const { theme, toggle } = useTheme()
  const on = (p: string) => {
    if (p === '/') return path === '/' || path === '' || path.startsWith('/c/') ? 'page' : undefined
    if (p === '/pick') return path === '/pick' || path === '/pick/' ? 'page' : undefined
    return path === p || path === `${p}/` ? 'page' : undefined
  }
  return (
    <header className={`top${studio ? ' top-studio' : ''}`}>
      <Link to='/' className='wordmark' aria-label='Jojo & Friends 首页'>
        <span className='wm-jojo'>Jojo</span>
        <span className='wm-amp'>&amp;</span>
        <span className='wm-friends'>Friends</span>
      </Link>
      <div className='top-right'>
        <nav aria-label='主导航'>
          <Link to='/' aria-current={on('/')}>图鉴</Link>
          <Link to='/pick' aria-current={on('/pick')}>画板</Link>
          <Link to='/about' aria-current={on('/about')}>关于</Link>
        </nav>
        <button
          type='button'
          className='icon-btn theme-btn'
          onClick={toggle}
          aria-label={theme === 'dark' ? '切换为浅色主题' : '切换为深色主题'}
          title={theme === 'dark' ? '切换浅色主题' : '切换深色主题'}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <circle cx='12' cy='12' r='8.2' />
            <path d='M12 3.8a8.2 8.2 0 0 1 0 16.4z' className='half' />
          </svg>
        </button>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className='foot'>
      <p>
        <strong>Jojo &amp; Friends</strong> 是 <a href={AUTHOR.url} rel='noopener'>{AUTHOR.name}</a> 的个人角色 IP。代码按 MIT、
        角色形象按 <a href={LICENSE.url} rel='noopener'>CC BY 4.0</a> 开放，使用时请署名。
      </p>
      <p>
        表情和状态只是视觉表达，本站<strong>不连接任何真实 Agent、账号或个人任务</strong>，也没有登录、数据库或统计追踪。
        字体 Fraunces、IBM Plex Mono 按 SIL OFL 1.1 自托管。
      </p>
      <p className='foot-links'>
        <Link to='/about'>关于与使用授权</Link>
        <a href={REPO} rel='noopener'>源代码</a>
        <a href={AUTHOR.contact} rel='noopener'>联系 {AUTHOR.name}</a>
      </p>
    </footer>
  )
}

function Shell() {
  const { path } = useLocation()
  const m = /^\/c\/([a-z0-9-]+)\/?$/.exec(path)
  const ch = m ? CHARACTERS[m[1]] : undefined
  const isHome = path === '/' || path === ''
  const isPick = path === '/pick' || path === '/pick/'
  const isStudio = isHome || isPick

  useEffect(() => {
    document.title = ch
      ? `${ch.name.en} ${ch.name.zh} · Jojo & Friends`
      : isPick
        ? '无限选角墙 · Jojo & Friends'
        : path === '/about' || path === '/about/'
          ? '关于 · Jojo & Friends'
          : `Jojo & Friends · ${CHARACTER_LIST.length} 位角色的家族与无限选角墙`
  }, [ch, isPick, path])

  useEffect(() => {
    if (path === '/spec' || path === '/spec/') navigate('/about', { replace: true })
  }, [path])

  let page
  if (isStudio) page = <Home key='studio' routeMode={isPick ? 'wall' : 'directory'} />
  else if (path === '/about' || path === '/about/') page = <About />
  else if (ch) page = <CharacterPage key='character' character={ch} />
  else page = <NotFound />

  return (
    <div className={`app-shell${isStudio ? ' shell-studio' : ''}`}>
      <a className='skip' href='#main'>跳到正文</a>
      <Header path={path} studio={isStudio} />
      <main id='main' className={isStudio ? 'main-studio' : undefined}>{page}</main>
      {!isStudio && <Footer />}
    </div>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <LookProvider>
        <Shell />
      </LookProvider>
    </ThemeProvider>
  )
}
