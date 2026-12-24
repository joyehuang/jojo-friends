import { JOJO_VARIANTS_2 } from '../../engine/core'
import { AvatarStatic, CHARACTER_LIST, EMOTION_GROUPS, EMOTION_LIST, STATUS_LIST } from '../../library'
import { Link } from '../router'
import { AUTHOR, LICENSE, REPO } from '../site-config'

const groups = ['daily', 'bright', 'swing', 'blue'] as const

export function About() {
  const variantsWan = Math.round(JOJO_VARIANTS_2 / 10_000).toLocaleString('zh-CN')
  return (
    <article className='wrap spec'>
      <header className='detail-head'>
        <p className='eyebrow'>About · 关于</p>
        <h1 className='display small'>关于 Jojo &amp; Friends</h1>
        <p className='lead'>
          Jojo &amp; Friends 是 <a href={AUTHOR.url} rel='noopener'>{AUTHOR.name}</a> 的个人角色 IP：初代 26 位成员加上第二批 26 位高辨识度新伙伴，一共 {CHARACTER_LIST.length} 位，
          并配有第二代零依赖头像引擎（约 {variantsWan} 万种可复现分身）。每一位都有自己的壳体、脸板、五官、缺口与小动作，又共用同一套表情和业务状态。
        </p>
      </header>

      <section className='panel' aria-labelledby='use-title'>
        <h2 id='use-title'>使用与授权</h2>
        <ul className='bullets'>
          <li><b>代码</b>按 MIT 开放，<b>角色形象</b>（{CHARACTER_LIST.length} 位家族成员和选角墙上的所有分身）按 <a href={LICENSE.url} rel='noopener'>CC BY 4.0</a> 开放，可以商用，也可以修改。</li>
          <li>使用形象时请<b>署名</b>「{LICENSE.credit}」，附上<a href={REPO} rel='noopener'>仓库链接</a>和许可证，并说明有没有改动。导出的 SVG 已经写入这段署名。</li>
          <li>两份许可证都不授予名称和角色的商标权。</li>
          <li>有合作想法，请通过 <a href={AUTHOR.contact} rel='noopener'>{AUTHOR.name} 的联系页面</a>联系。</li>
        </ul>
      </section>

      <section className='panel' aria-labelledby='play-title'>
        <h2 id='play-title'>在这里可以做什么</h2>
        <ul className='bullets'>
          <li><b>逛图鉴</b>：在<Link to='/'>52 位图鉴</Link>里按名字、编号或批次查找，点选任意一位即可在右侧实时试穿并导出。</li>
          <li><b>刷画板</b>：切换到<Link to='/pick'>无限画板</Link>，52 位家族在中心，往外拖动是 {variantsWan} 万种分身；输入 Agent 名字直接飞到它专属的那一只，可导出 PNG、SVG、短码和接入代码。</li>
          <li><b>深度试玩</b>：点开任意角色页，切换 {EMOTION_LIST.length} 种表情和 {STATUS_LIST.length} 种状态，调力度、尺寸、背景和动效，或点一下角色「戳一下」。</li>
          <li><b>浅色/深色双主题</b>：顶部右上角随时切换浅色纸面与深色夜蓝，图鉴、无限画板、试穿面板与角色页全局同步。</li>
          <li><b>无障碍</b>：屏幕阅读器会读出角色当前的表情和状态；系统开启“减少动态效果”时，角色默认保持静止。</li>
        </ul>
      </section>

      <section className='panel' aria-labelledby='emo-title'>
        <h2 id='emo-title'>{EMOTION_LIST.length} 种表情</h2>
        <p className='prose'>
          每位角色用自己的眼睛、嘴和脸板去演同一种情绪：圆点眼会整体放大，竖排眼依旧竖着排，斜切的脸板、星形或像素轮廓与配件都保持原样。
          所以换角色不是换颜色，而是换一张脸。
        </p>
        <div className='spec-emotions'>
          {groups.map((g) => (
            <div key={g}>
              <h3>{EMOTION_GROUPS[g]}</h3>
              <ul>
                {EMOTION_LIST.filter((e) => e.group === g).map((e) => (
                  <li key={e.id}><b>{e.label}</b> — {e.cue.replace(/^原图基线：/, '')}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className='panel' aria-labelledby='status-title'>
        <h2 id='status-title'>{STATUS_LIST.length} 种状态</h2>
        <p className='prose'>状态只改变信号点旁的小标识，不会改变表情：出错了，角色也不会因此哭起来。</p>
        <ul className='bullets'>
          {STATUS_LIST.map((s) => (
            <li key={s.id}><b>{s.label}</b> — {s.signal}</li>
          ))}
        </ul>
      </section>

      <section className='panel' aria-labelledby='origin-title'>
        <h2 id='origin-title'>角色从哪里来</h2>
        <p className='prose'>
          初代 26 位角色以 AI 生图（ChatGPT 图像生成）为起点，由 {AUTHOR.name} 逐一重画成分层参数化矢量角色；其中兜兜、米诺、点点在 2026-09-25 修订为第 2 版设计，各自的角色页写明了改了什么。
          No.27 起的第二批 26 位角色直接以矢量设计，带来耳朵、头盔、护目镜、咖啡杯、伴侣星、像素屏与各种专属小动作。
        </p>
      </section>

      <section className='panel spec-family'>
        <h2>{CHARACTER_LIST.length} 位全家福</h2>
        <ul className='strip'>
          {CHARACTER_LIST.map((c) => (
            <li key={c.id}>
              <Link to={`/c/${c.id}`} title={`No.${String(c.no).padStart(2, '0')} ${c.name.en} ${c.name.zh}`}>
                <AvatarStatic character={c.id} size='100%' decorative />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}
