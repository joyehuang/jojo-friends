# jojo-avatar-engine

给 Agent 一个名字，得到一只固定的 Jojo。零依赖，输出 SVG，带工作状态和动画。

An agent id in, a [Jojo & Friends](https://jojo-friends.vercel.app) avatar out: deterministic SVG with live agent states. Zero dependencies.

![四十八只由引擎生成的 Jojo 分身](preview.png)

- **挑一只 / Pick one:** https://jojo-friends.vercel.app/pick
- **确定**：同一个 `agentId` 永远是同一只，任何机器、任何时候都一样。
- **两代词库**：
  - **Generation 1（默认，`jj1-`，已冻结）**：26 位初代经典角色 + 4,764,760 种分身（49 轮廓 × 17 配色 × 13 配饰 × 11 眼睛 × 5 嘴 × 8 神情）。
  - **Generation 2（`generation: 2` / `jj2-`）**：全部 52 位家族成员 + 96,672,564 种分身（61 轮廓 × 29 配色 × 27 信号点与穿戴部件 × 23 眼睛 × 11 嘴 × 8 神情）。
- **七种状态**：`idle` `working` `thinking` `needs-input` `success` `error` `offline`。

## 接入 / Use it

网页里直接用，不用安装：

```html
<div id="agent"></div>
<script type="module">
  import { createJojoAvatar } from 'https://jojo-friends.vercel.app/engine/v1/jojo-avatar.js'

  const jojo = createJojoAvatar(document.getElementById('agent'), { agentId: 'research-agent', size: 96 })
  jojo.setState('working')
</script>
```

项目里安装（还没有发布到 npm）：

```sh
npm install https://github.com/joyehuang/jojo-friends/releases/download/avatar-engine-v1.0.0/jojo-avatar-engine-1.0.0.tgz
```

也可以只复制 [`dist/jojo-avatar.js`](dist/jojo-avatar.js) 这一个文件。

```js
import { renderJojoSvg } from 'jojo-avatar-engine'

const svg = renderJojoSvg({ agentId: 'research-agent', state: 'thinking', size: 96 })
```

`renderJojoSvg` 不需要 DOM，Node、Worker、构建脚本里都能用。

## API

### `renderJojoSvg(options) → string`

一张静态图。输入相同，输出逐字节相同。

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| `agentId` | `'Jojo'` | 任意字符串。家族成员的名字（`Mochi`、`麻薯`；`generation: 2` 含第二批 26 位）就是角色本人 |
| `code` | – | 短码（`jj1-…` 或 `jj2-…`），优先于 `agentId`；无效时退回 `agentId`，两者都没有则抛 `RangeError` |
| `generation` | `1` | `1`（冻结的初代 26 位 + 476 万分身）或 `2`（全部 52 位 + 9,667 万分身）；短码自带代数 |
| `state` | `'idle'` | 上面七种之一 |
| `size` | `96` | 像素。40 及以下自动简化细节 |
| `emotion` | 随状态 | 指定 16 种表情之一，覆盖状态自带的神情 |
| `background` `padding` | 透明、`0` | 底色和留白；头像会被裁成圆形时，`padding: 0.1` 左右合适 |
| `title` `decorative` | 名字和状态 | 无障碍名称；`decorative` 对读屏隐藏 |
| `credit` | `true` | 在 SVG 里写入 CC BY 4.0 署名 |
| `idPrefix` | 自动 | SVG 内部 id 的前缀 |

### `createJojoAvatar(element, options) → JojoAvatar`

会动的头像：呼吸、眨眼、看向别处，点一下有反应。除了上面的外观选项，还有：

- `motion`：`auto`（默认，完整动效）、`transitions`（只在变化时动，适合长列表）、`static`。系统开启“减少动态效果”时始终静止。
- `gaze`：`auto`、`pointer`（跟随指针）、`center`，或 `{ x, y }`（−1..1）。
- `poke`：点按反应，默认开。

返回值有 `setState(state)`、`update(options)`、`poke()`、`replay()`、`destroy()` 和 `identity`。离开屏幕或标签页隐藏时自动暂停；移除元素前请调用 `destroy()`。

React 里这样用：

```jsx
function AgentAvatar({ agentId, state, size = 40 }) {
  const box = useRef(null)
  const jojo = useRef(null)
  useEffect(() => {
    jojo.current = createJojoAvatar(box.current)
    return () => jojo.current.destroy()
  }, [])
  useEffect(() => jojo.current.update({ agentId, state, size }), [agentId, state, size])
  return <span ref={box} />
}
```

### 其他

- `renderJojoPng(options) → Promise<Blob>`：同一张图的 PNG，仅浏览器。
- `resolveJojo(idOrCode) → { code, kind, name, look }`：只问是谁，不画。
- `isJojoCode(value)`、`JOJO_CLASSICS`（初代 26 位）、`JOJO_FAMILY`（全部 52 位）、`JOJO_STATES`、`JOJO_VARIANTS`、`JOJO_VARIANTS_2`。

## 状态 / States

| state | 神情 | 信号点 |
| --- | --- | --- |
| `idle` | 这只自己的神情 | 安静 |
| `working` | 专注 | 进度弧 |
| `thinking` | 思考 | 打节拍 |
| `needs-input` | 好奇 | “?” 气泡 |
| `success` | 开心 | 对勾 |
| `error` | 委屈 | “!” |
| `offline` | 困倦 | 变灰，整体褪色 |

`thinking` 和 `idle` 的信号点静止时一样；24px 静态图里需要明确区分时，请在旁边配文字。

## 身份协议 v1 / v2 / Identity protocol

- 名字先做 Unicode NFC、去掉首尾空格；区分大小写。然后用 cyrb53 哈希，对分身总数取余。
- 短码：`jj1-77sshm`（v1：5 位 Crockford base32 + 1 位校验）或 `jj2-…`（v2：6 位 Crockford base32 + 1 位校验），可完整还原形象。经典角色为 `jj1-mochi` / `jj2-impy`。
- `jj1-` 映射已永久冻结；新增部件与角色走 `jj2-`，旧短码和默认 `generation: 1` 的名字外观不变。
- 需要绝对不撞时，在选角墙挑好并保存短码。

## 许可证 / Licence

代码 [MIT](LICENSE)。形象（52 位角色和所有分身）[CC BY 4.0](LICENSE-ART)，使用时请署名：

> Avatars: Jojo & Friends by Joye Huang (https://github.com/joyehuang/jojo-friends), CC BY 4.0.

改动过形象请注明。许可证不授予名称和角色的商标权。

API 的形态参考了 [grok-bot-avatar-engine](https://github.com/RongleCat/grok-bot-avatar-engine)；没有使用它的代码或形象。
