# Jojo & Friends

Joye's personal character IP: a family of **52 characters** (the first wave of 26 plus 26 second-wave vector originals with gear and habits) — each one a layered vector master with its own shell, face plate, eyes, mouth and notch, and all of them sharing one expression and status protocol: **16 emotions** and **6 business statuses**, as SVG and React components.

**Public showcase & picker:** https://jojo-friends.vercel.app · **[Infinite wall (`/pick`)](https://jojo-friends.vercel.app/pick)** · **[avatar engine](packages/avatar-engine/README.md)** · **Internal docs:** [spec](docs/SPEC.md) · [API](docs/API.md) · [the 52 characters](docs/CHARACTERS.md) · [adding a character](docs/EXTENDING.md)

> **Open source** (since 2026-11-12): the code is [MIT](LICENSE) and the character art is [CC BY 4.0](LICENSE-ART) — use the characters in your own product as long as you credit *Jojo & Friends by Joye Huang*. Nothing here connects to a real agent, account or task.

## What's in it

- **52 characters, not 52 recolours.** Jojo (the approved lead) plus 25 first-wave companions redrawn from their AI-generated source art as parametric vectors (three of them — Pocket, Mino and Dotty — later revised so they no longer read as Jojo or Zaza; see [design revisions](docs/SPEC.md#11-design-revisions)), plus 26 second-wave vector originals (`n01`–`n26`) with ears, hats, goggles, headphones, companions, glyph eyes/mouths and animated habits.
- **One protocol.** `calm, focus, think, puzzled, curious, happy, laugh, smug, shy, celebrate, surprised, angry, sleepy, aggrieved, cry, sob` × `idle, working, needs-input, success, error, offline` for every character, with intensity, motion modes, gaze, poke and status replay. Status never changes the face.
- **Held by tests.** For every character: all 96 emotion × status renders, features and tears on the plate across every emotion, intensity, loop time and gaze extreme, status shapes in frame and off the face at 24–240 px, 24 px greyscale readability, a silhouette check that no two characters are the same shape, a greyscale icon-size look-alike check, and a fingerprint of every character's full output so an unrecorded change fails. Jojo's markup is pinned byte-for-byte to the approved baseline (240 hashes).
- **An avatar engine for agents** ([`packages/avatar-engine`](packages/avatar-engine/README.md)): `renderJojoSvg({ agentId, state, size })` and `createJojoAvatar(element, options)`, zero dependencies. Protocol `jj1-` is frozen (26 classics + 4.76M variants); generation 2 (`generation: 2` / `jj2-`) expands to all 52 members + ~96.67M variants with new outlines, glyph faces and gear.
- **A fused studio & picker** at [`/`](https://jojo-friends.vercel.app) and [`/pick`](https://jojo-friends.vercel.app/pick): browse all 52 characters in the directory or drag the endless 96.67M-variant wall in the same workspace — sharing the selected avatar, live 96/40/24 px try-on & export panel (PNG, SVG, short code, snippet), and light/dark themes. The public build is checked (`scripts/check-public-dist.ts`, run by `pnpm build` and `tests/public-site.test.ts`) to contain only the site shell, its JS/CSS/fonts, the engine module, a 404 page and the favicon: no asset kits, source art, revision masters or source maps.

## Use it

The library is not on npm yet: copy `src/library/` into a React 19+ project (the imperative handles use React 19's ref-as-prop support), keeping the licence files:

```tsx
import { Avatar, AvatarStatic, renderSvg } from './library'

<Avatar character="o02" emotion="happy" status="working" size={96} />
<Avatar character="h04" status="needs-input" size={32} motion="transitions" decorative />
<AvatarStatic character="o11" emotion="surprised" size={24} decorative />
const svg = renderSvg({ character: 'o19', emotion: 'cry', size: 512 })
```

See [docs/API.md](docs/API.md) for every prop, and `examples/minimal.tsx`.

Apps that cannot run React (a native client, an email renderer) use the **avatar pack**: `pnpm export:pack <dir>` writes every character at every emotion and size as a small static SVG (`<id>/<emotion>-<px>.svg`, plus `offline-<px>.svg`), with `boxes.json` (painted bounds for fitting into a tile) and `manifest.json`. Status is a second channel that never changes the face, so an app draws it beside the character; the script checks that for every character, emotion, status and size before it writes.

## Develop

```sh
pnpm install
pnpm dev             # favicon, then starts the site
pnpm test            # vitest: legacy Jojo suite + family contract + public-build guard
pnpm build:engine    # packages/avatar-engine/dist (committed; a test fails when it is stale)
pnpm variants out.png wall   # contact sheet of generated avatars
pnpm build           # engine → favicon → typecheck → dist/ → public-build check
pnpm export:pack out # the static avatar pack for native apps (see above)
pnpm export:private  # full asset kit (SVG / PNG / WebP / zips) → private-exports/ (gitignored, never deployed)
```

Tools: `scripts/ref/measure.ts` (measure a source image), `scripts/ref/check-spec.ts` (identity + constraints + contact sheet for a draft character), `pnpm identity`, `pnpm sheets`, `scripts/gen-manifest.ts`.

## Layout

```
src/library/            the portable component library (React + SVG, no other runtime deps)
  characters/           52 character specs (first wave + second wave) + solved cache + registry
  character.ts          CharacterSpec schema, normalisation, placement solvers
  gear.ts               wearable gear, glyph eyes/mouths and animated habits
  shapes.ts             parametric outlines (rounded polygons, circles, notches)
  emotions.ts pose.ts rig.ts status.ts signals.ts frame.ts engine.ts   the shared protocol
src/engine/             the avatar engine: ids → genes (v1/v2) → characters, SVG without React
src/site/               the fused showcase & picker website (directory + infinite wall + try-on panel)
src/pick/               infinite lattice grid & draggable fisheye wall canvas engine
packages/avatar-engine/ the engine as a package: built module, types, docs
reference/              the 26 source images + characters-source-manifest.json
docs/                   SPEC, API, CHARACTERS, EXTENDING
scripts/                asset export, measurement, identity, contact sheets
tests/                  vitest suites
```

## Provenance and rights

- The source art was generated with ChatGPT image generation and redrawn by hand as vectors; see [reference/README.md](reference/README.md). Small generation glitches cleaned during redrawing are listed per character. Pocket, Mino and Dotty are design revision 2 and intentionally depart from their source images, which stay in `reference/` as history.
- **Licences**: the code is MIT ([LICENSE](LICENSE)); the character art — the designs of the 26 characters and every picture of them, including the reference images and anything rendered from the library — is CC BY 4.0 ([LICENSE-ART](LICENSE-ART)). Credit it as *Jojo & Friends by Joye Huang* with a link to this repository and the licence. Neither licence grants trademark rights, and no trademark search has been done.
- What stays public, and its limits: the showcase has to send its front-end JavaScript and the rendered SVG to every visitor's browser, so a determined visitor can still extract the current character drawings from a normal page load. Copies of the repository or of the old downloads that were made while they were public cannot be recalled.
- Third-party packages keep their own licences; the site self-hosts Fraunces and IBM Plex Mono under the SIL Open Font License 1.1.

---

## 中文说明

**Jojo & Friends** 是同一个家族的 **52 位** UI 角色：初代 26 位（主角 Jojo 加 25 位同伴）加上第二批 26 位高辨识度矢量原创角色（带耳朵、帽子、护目镜、咖啡杯、伴侣星与专属小动作）。每位都有自己的壳体、脸板、五官和托着信号点的缺口，共用同一套 **16 种表情**与 **6 种业务状态**（空闲 / 工作中 / 等你回复 / 已完成 / 出错了 / 离线），以分层 SVG 和 React 组件提供。

- **不是换色的 Jojo**：初代 25 位同伴按各自的 AI 生图原画逐一重建为参数化矢量（兜兜、米诺、点点在 2026-09-25 修订为第 2 版设计，见 [设计修订](docs/SPEC.md#11-design-revisions)）；第二批 26 位直接以矢量设计，带来更多轮廓与动态小动作。
- **一套规范**：角色数据结构、锚点与几何约束、调色、表情与状态契约、动效强度/时序/可打断、小尺寸简化、静态导出、无障碍、性能与生命周期、新增角色流程，见 [docs/SPEC.md](docs/SPEC.md)。
- **测试兜底**：52 位 × 16 表情 × 6 状态全部渲染；五官、眉、腮红、眼泪在所有表情/力度/动画时间/视线极值下不出脸板；状态标识在 24–240px 不出画框、不盖脸；24/32px 灰度可读；Jojo 的输出与已验收版本逐字节一致。
- **已开源**（2026-11-12）：代码 MIT，角色画稿 CC BY 4.0。可以在自己的产品里使用这些角色，署名「Jojo & Friends by Joye Huang」并附上本仓库链接和许可证即可。不能跑 React 的应用（原生客户端等）用 `pnpm export:pack <目录>` 导出静态头像包：每个角色 × 16 种表情 × 7 个尺寸的 SVG，外加离线图、`boxes.json` 和 `manifest.json`。
- **第二代头像引擎**：`packages/avatar-engine`，零依赖。`renderJojoSvg({ agentId, state, size })` 出静态 SVG，`createJojoAvatar(element, options)` 出会动的头像；`jj1-` 协议永久冻结（476 万分身），`generation: 2`（`jj2-`）扩展到 52 位角色 + 约 9,667 万种分身。见[引擎文档](packages/avatar-engine/README.md)。
- **融合图鉴与无限画板**：https://jojo-friends.vercel.app 与 https://jojo-friends.vercel.app/pick 融为一体，在同一个工作台里无缝切换 52 位图鉴与 9,667 万分身无限画板，共用选中角色、96/40/24px 实时试穿和导出面板（PNG / SVG / 短码 / 接入代码）以及浅色/深色双主题。`pnpm build` 与 `tests/public-site.test.ts` 会检查公开构建里没有素材包、原画、母版或 source map。本站不连接任何真实 Agent 或个人任务。
- **授权**：代码见 [LICENSE](LICENSE)（MIT），画稿见 [LICENSE-ART](LICENSE-ART)（CC BY 4.0）；两者都不授予商标权，未做商标检索。原画为 AI 生图，详见 [reference/README.md](reference/README.md)。
- **残余边界**：网站正常运行时，浏览器必然会下载前端 JS 和渲染出的 SVG，技术上无法阻止有人从页面里提取当前角色图形；此前公开期间已被克隆或下载的副本也无法收回。
