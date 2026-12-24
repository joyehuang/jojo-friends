# The 52 characters

中文说明：全部角色的名字、稳定 id、来源与造型要点。No.27 起的第二批直接以矢量设计，没有位图来源。本文件由 `scripts/gen-manifest.ts` 从注册表生成，请勿手改。

Generated from the registry by `scripts/gen-manifest.ts` — do not edit by hand. Machine ids are stable; display names may change. Personas are light fiction, not capabilities.

## No.01 Jojo · Jojo — `jojo`

- 家族里最早的那一个，安静靠谱；信号点一亮，就是在认真听。 / The eldest of the family: calm, dependable, always listening when the dot is lit.
- 造型：靛蓝圆角壳体，左上 U 形缺口托着珊瑚信号点；薄荷脸板贴右下，左眼细、右眼宽的竖槽眼，短横口。
- Source: `reference/hero-h.png` (hero hero-h), identity mean IoU 0.986
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate path

## No.02 Bento · 便当 — `h02`

- 横着长的一只，喜欢把东西整整齐齐码好。 / Built wide and tidy — likes everything packed neatly in rows.
- 造型：奶油色宽横壳，靛蓝横向脸板偏左下内嵌；薄荷短胶囊眼与横线嘴；顶边右侧缺口托信号点，缺口右肩略低。
- Source: `reference/h-family/02.png` (h-family 02), identity mean IoU 0.975
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.03 Taro · 芋圆 — `h03`

- 个子高高，信号点挂在侧边，像随时准备举手。 / Tall and patient, with its dot on the side like a hand half-raised.
- 造型：淡紫竖高壳，薄荷高脸板几乎填满、四周留窄边；靛蓝高胶囊眼与短横嘴；左侧边缘缺口托信号点。
- Source: `reference/h-family/03.png` (h-family 03), identity mean IoU 0.979
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch 180°, plate rect

## No.04 Nemu · 眠眠 — `h04`

- 眼睛总是弯弯的一条线，看起来刚睡醒，其实很清醒。 / Eyes like two sleepy lines — looks just woken up, is actually wide awake.
- 造型：浅蓝壳体右上角斜切，斜边上的缺口托信号点；奶油脸板居中偏右下；两眼是横向短线、嘴是小横线，睡眼惺忪。
- Source: `reference/h-family/04.png` (h-family 04), identity mean IoU 0.972
- Traits: side-by-side eyes (dash + dash), capsule mouth, notch -53°, plate rect

## No.05 Zaza · 眨眨 — `h05`

- 一只眼睁着、一只眼眨着，好像在说“我懂”。 / One eye open, one mid-wink, as if to say “got it”.
- 造型：薄荷壳体在后、只从左侧和顶边露出，靛蓝大脸板贴右下；左眼竖长胶囊、右眼横线，正在眨眼；左上缺口托信号点并咬到脸板角。
- Source: `reference/h-family/05.png` (h-family 05), identity mean IoU 0.971
- Traits: side-by-side eyes (capsule + dash), capsule mouth, notch -90°, plate rect
- Cleaned while redrawing: plate corner bitten by an r48 circle around the dot instead of the shell notch (r37.5), leaving a thin mint rim, so the working ring and success badge clear the plate

## No.06 Bobo · 波波 — `h06`

- 顶着一头圆圆的波波头，性格温吞，笑起来很软。 / Wears a round bob of a shell; easy-going, with a soft smile.
- 造型：靛蓝壳体上方两角都是大圆弧，像一顶圆圆的波波头；奶油脸板偏左下；短胖胶囊眼与宽横线嘴；右上圆弧上的缺口托信号点。
- Source: `reference/h-family/06.png` (h-family 06), identity mean IoU 0.954
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -45°, plate rect

## No.07 Kiri · 切切 — `o01`

- 脸板被斜着切掉一个角，做事也喜欢抄近路。 / Its plate has one corner sliced off — fond of shortcuts, too.
- 造型：靛蓝壳体、左上缺口托信号点；薄荷脸板贴右下，左上角被一刀斜切成 45° 斜边；靛蓝眼一细一粗、嘴是偏右的横线。
- Source: `reference/options-20/01.png` (options-20 01), identity mean IoU 0.979
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate poly

## No.08 Mochi · 麻薯 — `o02`

- 圆脸软软的，一戳就想笑。 / A round, squishy face that giggles when poked.
- 造型：浅蓝圆角壳体，一张奶油色大圆脸偏在右下、被壳体右缘和底缘裁切；靛蓝眼一细一粗，一字嘴偏右；左上缺口托信号点。
- Source: `reference/options-20/02.png` (options-20 02), identity mean IoU 0.972
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.09 Tata · 塔塔 — `o03`

- 两层叠起来的小塔，头顶的缺口是它的瞭望台。 / A little two-storey tower; the notch on top is its lookout.
- 造型：淡紫壳体上下两层：上层较窄、左缘内收，与下层在两侧形成圆角凹口；靛蓝横向脸板，薄荷色眼一细一粗、一字嘴偏右；上层顶边右侧缺口托信号点。
- Source: `reference/options-20/03.png` (options-20 03), identity mean IoU 0.977
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect
- Cleaned while redrawing: levelled the top edge: the lobe right of the notch sat ~5px lower than the rest of the top

## No.10 Kuki · 曲奇 — `o04`

- 侧边被咬了一口的曲奇，完全不在意。 / A cookie with a bite out of its side — and not bothered one bit.
- 造型：奶油色壳体左侧被咬掉一大口，呈 C 形；靛蓝脸板贴满右下角、与壳体右缘和底缘齐平；奶油色眼一细一粗、一字嘴偏右；左上缺口托信号点。
- Source: `reference/options-20/04.png` (options-20 04), identity mean IoU 0.968
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.11 Pocket · 兜兜 — `o05`

- 脸板从口袋里探出一截，总是急着给你看点什么。 / Its plate pokes out of the pocket, always eager to show you something.
- 造型：靛蓝壳体是一只矮宽的口袋，只在左侧和底边露出；薄荷脸板像卡片一样从口袋里向右上方探出壳外；一对等大的短豆豆眼、居中短横嘴；口袋左肩缺口托信号点。
- **Design revision r2** (2026-09-25) — 第 1 版与 Jojo 同一张脸（左上靛蓝框、右下薄荷脸板、一细一粗眼、偏右横嘴），小尺寸下像同一个角色。 / r1 shared Jojo’s face (indigo frame top-left, mint plate bottom-right, thin + thick eyes, offset dash mouth) and read as the same character at icon size.
  - 壳体：高方块 → 一只矮宽的口袋，只在左侧和底边露出 / shell: tall rounded block → a low, wide pocket that shows only on the left and along the bottom
  - 脸板：像从口袋里抽出的卡片，向右上方探出（原先只向右探出、与顶边齐平） / plate: overhangs up and to the right like a card pulled out of the pocket (was: overhanging only on the right, flush with the top)
  - 缺口与信号点：从整只角色的顶边移到口袋左肩，约在三分之一高度 / notch + dot: from the top edge of the whole body to the pocket’s left shoulder, a third of the way down
  - 眼睛：一细一粗胶囊 → 一对等大的短豆豆眼；嘴从偏右改为居中 / eyes: one thin + one thick capsule → a matched pair of short bean eyes; mouth centred instead of offset right
- Source (historical reference, the current design departs from it on purpose): `reference/options-20/05.png` (options-20 05); superseded r1: `reference/revisions/o05-r1.svg` — 靛蓝壳体在后，薄荷色脸板向右探出壳外；脸板右下角是一个更短的圆角小台阶，与主体圆角相接成凹痕；靛蓝眼一细一粗、一字嘴偏右；左上缺口托信号点。
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect (overhangs the shell)
- Cleaned while redrawing r1 (superseded): levelled the top edge: the lobe left of the notch sat ~7px lower than the rest of the top

## No.12 Dudu · 嘟嘟 — `o06`

- 眯着眼、嘟着嘴，像在认真吹一个泡泡。 / Squinting, lips pursed, seriously blowing an invisible bubble.
- 造型：靛蓝壳体，奶油色脸板贴左下、左缘只留一条细边、右侧与顶部露出宽边；一对眯成横线的眼和一个小圆方“嘟”嘴；右上角被大缺口咬去，托着信号点。
- Source: `reference/options-20/06.png` (options-20 06), identity mean IoU 0.960
- Traits: side-by-side eyes (dash + dash), dot mouth, notch -90°, plate rect
- Cleaned while redrawing: straightened the plate’s left edge: it leaned out ~4px towards the bottom while the right edge stayed vertical

## No.13 Dotty · 点点 — `o07`

- 一只眼长、一只眼圆，看什么都像在认真打量。 / One long eye, one round one — everything gets a careful once-over.
- 造型：薄荷壳体在后，靛蓝脸板是一个大圆点，偏右下落在壳上，四角露出薄荷色；左眼竖长胶囊、右眼圆点，不对称的打量脸；左上缺口托信号点。
- **Design revision r2** (2026-09-25) — 第 1 版与眨眨（h05）布局和配色相同（薄荷壳在后、靛蓝方脸板贴右下、左上信号点、左眼竖长），只差一只眼。 / r1 had Zaza’s layout and colours (mint shell behind, square indigo plate bottom-right, dot top-left, long left eye) and differed from it by one eye.
  - 脸板：与壳右缘、底缘齐平的圆角方块 → 一个大圆点（壳宽 321 中半径 110），偏右下，四周露出薄荷色 / plate: rounded square flush with the shell’s right and bottom edges → a round dot (r110 of the 321 px shell) set low and right, with mint showing all round it
  - 五官重新排进圆脸板里；圆眼仍是圆眼，长眼仍是长眼 / features re-spaced to sit inside the round plate; the round eye stays round, the long eye stays long
- Source (historical reference, the current design departs from it on purpose): `reference/options-20/07.png` (options-20 07); superseded r1: `reference/revisions/o07-r1.svg` — 薄荷壳体在后、靛蓝脸板贴右下；左眼竖长胶囊、右眼圆点，不对称的眨眼脸；左上缺口托信号点。
- Traits: side-by-side eyes (capsule + dot), capsule mouth, notch -90°, plate circle

## No.14 Vivi · 薇薇 — `o08`

- 眉眼往上挑，干劲十足，一脸“交给我”。 / Eyes slanted with gusto — the “leave it to me” face.
- 造型：浅蓝壳体，靛蓝脸板贴左下、与壳体左缘和底缘齐平；浅蓝眼是一对向内收拢的斜胶囊（\ /），下方一条宽横杠嘴；右上缺口托信号点。
- Source: `reference/options-20/08.png` (options-20 08), identity mean IoU 0.980
- Traits: side-by-side eyes (tilted capsule + tilted capsule), capsule mouth, notch -90°, plate rect

## No.15 Puri · 布丁 — `o09`

- 小小的嘴、侧边的信号点，安静得像一块布丁。 / Tiny mouth, dot on the side, quiet as a pudding.
- 造型：淡紫壳体在后、奶油脸板贴右下齐边；一对粗圆竖眼压得很低，中间一颗小圆点嘴；左侧缺口托信号点。
- Source: `reference/options-20/09.png` (options-20 09), identity mean IoU 0.967
- Traits: side-by-side eyes (capsule + capsule), dot mouth, notch 180°, plate rect

## No.16 Pao · 泡泡 — `o10`

- 嘴巴圆圆的，总像刚发现了什么新鲜事。 / A round little mouth, forever just-discovered-something.
- 造型：奶油壳体在后、浅蓝脸板贴右下齐边；一对高挑竖长眼，下方一张奶油色圆嘴；左上缺口托信号点。
- Source: `reference/options-20/10.png` (options-20 10), identity mean IoU 0.971
- Traits: side-by-side eyes (capsule + capsule), dot mouth, notch -90°, plate rect

## No.17 Tiki · 蒂奇 — `o11`

- 眼睛竖着排成一列，像一根认真站岗的小柱子。 / Eyes stacked in a column, standing guard like a tiny totem.
- 造型：靛蓝方壳，左侧嵌一条薄荷竖长条脸板；两只小眼上下叠放、下方一道短横口；右上缺口托橙色信号点。
- Source: `reference/options-20/11.png` (options-20 11), identity mean IoU 0.977
- Traits: stacked eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.18 Sora · 空空 — `o12`

- 天蓝色的外壳，拱门一样的脸，信号点是一颗小太阳。 / Sky-blue shell, an archway face, and a little sun for a dot.
- 造型：天蓝方壳，下方正中立着一块更浅的拱门形脸板、底边与壳齐平；左眼略细、右眼略粗，下方短横口；左上缺口托琥珀色信号点。
- Source: `reference/options-20/12.png` (options-20 12), identity mean IoU 0.979
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.19 Jam · 酱酱 — `o13`

- 脸长在罐子顶上的标签里，装满了好心情。 / Wears its face on the label at the top of the jar — full of good mood.
- 造型：淡紫罐形壳体，上部横贯一条薄荷色标签脸板；一对竖长眼夹着一道短横口；顶部正中缺口咬穿壳与标签，托桃色信号点。
- Source: `reference/options-20/13.png` (options-20 13), identity mean IoU 0.972
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.20 Peep · 瞄瞄 — `o14`

- 小脸躲在大身子的角落里，悄悄往外瞄。 / A small face tucked in the corner of a big body, peeking out.
- 造型：大块奶油方壳，右下角齐边塞着一块小淡紫脸板；左眼细小、右眼粗大，短横口偏在右眼下；左上缺口托信号点。
- Source: `reference/options-20/14.png` (options-20 14), identity mean IoU 0.982
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.21 Maca · 马卡 — `o15`

- 一层薄荷夹一层天蓝，像刚出炉的马卡龙。 / Mint, sky-blue, mint — layered like a fresh macaron.
- 造型：薄荷方壳中段横贯一条天蓝脸带，靛蓝双竖眼和短嘴都挤在带里；左上缺口托信号点。
- Source: `reference/options-20/15.png` (options-20 15), identity mean IoU 0.984
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.22 Mino · 米诺 — `o16`

- 圆圆的大薄荷脸顶着一顶小壳帽，最会表达情绪。 / A big round mint face under a little shell cap — shows every feeling.
- 造型：左右对称：靛蓝壳体只在顶上露出一顶圆拱小帽，正中缺口托信号点；宽大的薄荷脸板比壳更宽、下缘圆鼓，像一张圆脸；一对等大的竖长胶囊眼、居中短横嘴。
- **Design revision r2** (2026-09-25) — 第 1 版与 Jojo 同一张脸（左侧靛蓝条、右下薄荷大脸板、一细一粗眼、偏右横嘴），小尺寸下像同一个角色。 / r1 shared Jojo’s face (indigo strip on the left, mint plate filling the lower right, thin + thick eyes, offset dash mouth) and read as the same character at icon size.
  - 布局：不对称（左侧露出一条壳）→ 左右对称，壳只在顶上露出一顶圆拱小帽 / layout: asymmetric (shell showing as a strip on the left) → symmetric, the shell shows only as a rounded cap on top
  - 脸板：比壳更宽、下缘大圆角，是一张略高的圆脸而不是方脸 / plate: wider than the shell with big rounded bottom corners — a round, slightly taller face instead of a square one
  - 缺口与信号点：从偏左、同时咬进壳和脸板，移到帽顶正中 / notch + dot: from left of centre, biting shell and plate, to dead centre on the crown of the cap
  - 眼睛：一细一粗胶囊 → 一对等大的竖长胶囊；嘴从偏右改为居中 / eyes: one thin + one thick capsule → a matched pair of tall capsules; mouth centred instead of offset right
- Source (historical reference, the current design departs from it on purpose): `reference/options-20/16.png` (options-20 16); superseded r1: `reference/revisions/o16-r1.svg` — 靛蓝壳体只在左侧露出一条，大薄荷脸板占满右下；顶部缺口同时咬进壳和脸板的左上大圆角，托住信号点。
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect (overhangs the shell)
- Cleaned while redrawing r1 (superseded): signal dot 27→25 px and raised 2 px, plate bite 48→52 px, so the full-size success pop clears the plate (source ring was too tight)

## No.23 Wowo · 窝窝 — `o17`

- 头顶像个斜斜的小屋顶，住在里面的它很恋家。 / A slanted little roof on top; a homebody who loves its nook.
- 造型：奶油壳顶是一道从左往右斜升的屋顶，右侧拱起圆峰后陡降到小缺口，缺口托着小信号点；靛蓝脸板压在下半部并略微探出壳底。
- Source: `reference/options-20/17.png` (options-20 17), identity mean IoU 0.977
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect (overhangs the shell)

## No.24 Filo · 夹夹 — `o18`

- 顶上带一个文件夹的小耳朵，喜欢把东西归档。 / A folder tab on top; enjoys putting things where they belong.
- 造型：天蓝壳体像一只文件夹：左上凸起的标签页顺滑地台阶式落到右侧，缺口开在标签页上托着信号点；奶油脸板贴右下。
- Source: `reference/options-20/18.png` (options-20 18), identity mean IoU 0.978
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect

## No.25 Tilty · 歪歪 — `o19`

- 脸总是歪着一点点，看世界的角度很特别。 / Face always tipped a little — sees the world from its own angle.
- 造型：淡紫方壳里的靛蓝脸板逆时针歪了约九度，薄荷色双眼仍然端正；右上缺口同时咬进壳和脸板一角，托着信号点。
- Source: `reference/options-20/19.png` (options-20 19), identity mean IoU 0.974
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch -90°, plate rect, tilted -9.4°
- Cleaned while redrawing: notch 44→48 px and dot raised 2 px so the full-size success pop clears the plate

## No.26 Hugo · 抱抱 — `o20`

- 脸板在侧边弯出一个弧，把信号点轻轻抱住。 / Its plate curves in at the side to give the dot a gentle hug.
- 造型：靛蓝壳体右侧开口托着信号点，壳的上半截比下半截窄一级；奶油脸板右缘向内收成一道弯，从上方绕开信号点再向右下鼓出。
- Source: `reference/options-20/20.png` (options-20 20), identity mean IoU 0.970
- Traits: side-by-side eyes (capsule + capsule), capsule mouth, notch 0°, plate poly

## No.27 Stacky · 叠叠 — `n01`

- 头顶住着一只小的。大的负责稳，小的负责看热闹。 / Has a smaller one living on its head. The big one keeps steady, the small one keeps watch.
- 造型：双层叠叠乐：靛蓝宽身在下，头顶叠着一只蜜桃色小方块，小方块有自己的脸；信号点在左上缺口。
- 小动作：工作时，头顶的小家伙会一蹦一蹦地催进度 / The little one on top hops while it works
- Designed directly as vectors (no source image)

## No.28 Miso · 味噌 — `n02`

- 装作没听见，其实耳朵早就转过来了。 / Pretends not to hear you. The ears have already turned.
- 造型：橘猫：两只尖耳夹着正中的缺口，青绿信号点像铃铛；猫嘴、胡须、额头虎斑，身后翘着尾巴。
- 小动作：耳朵会突然抖一下；思考时一只耳朵耷下来 / Ears flick out of nowhere; one drops when it thinks
- Designed directly as vectors (no source image)

## No.29 Lapin · 折耳 — `n03`

- 两只耳朵两种意见：一只在听，一只在走神。 / Two ears, two opinions: one listens, one daydreams.
- 造型：玫瑰色长耳兔：左耳笔直、右耳对折，占掉近一半身高；信号点挂在左脸侧边。
- 小动作：思考时，折着的那只耳朵会慢慢转过来 / The folded ear swings round when it thinks
- Designed directly as vectors (no source image)

## No.30 Impy · 小恶 — `n04`

- 坏主意很多，执行力为零。 / Full of wicked plans, none of them carried out.
- 造型：酒红小恶魔：一对弯角、一颗虎牙、箭头尾巴；内八斜眼，信号点在右侧边。
- 小动作：一有活干，箭头尾巴就甩个不停 / The arrow tail lashes as soon as there is work
- Designed directly as vectors (no source image)

## No.31 Cosmo · 宇宇 — `n05`

- 头盔从来不摘，因为“万一呢”。 / Never takes the helmet off. “Just in case.”
- 造型：宇航员：圆身体装在一整只玻璃头盔里，白色颈环上有两颗按钮；信号点是头盔顶上的信标灯。
- 小动作：一直在失重里慢慢飘；头盔上偶尔划过反光 / Always adrift in zero gravity; light slides over the visor
- Designed directly as vectors (no source image)

## No.32 Stampy · 邮邮 — `n06`

- 一直在路上，明信片上总写“下周到”。 / Always in transit. The postcard says “arriving next week”.
- 造型：邮票：四边一圈齿孔，信号点咬掉左上一段；朱红大脸板带细边框，右下角压着波浪邮戳。
- 小动作：工作时，角上的邮戳会“咚”地盖下来 / The postmark thumps down while it works
- Designed directly as vectors (no source image)

## No.33 Dogear · 折角 — `n07`

- 重要的那一页，它替你折好了。 / Folds down the page that matters, so you don’t have to.
- 造型：便笺纸：右上角翻折下来露出背面，左上缺口托信号点；脸板像贴在纸上的薄荷标签，底下透出横线。
- 小动作：折角自己会一掀一掀，像在翻页 / The folded corner lifts by itself, as if turning the page
- Designed directly as vectors (no source image)

## No.34 Beats · 节拍 — `n08`

- 耳机里放什么，今天就是什么节奏。 / Today runs at whatever tempo is in the headphones.
- 造型：头戴式大耳机：炭黑圆身、荧光黄绿脸；信号点就嵌在左耳罩的正中，像一盏录音灯。
- 小动作：工作时音符越冒越快，耳机跟着点头 / Notes come faster and the cups nod while it works
- Designed directly as vectors (no source image)

## No.35 Rivet · 铆铆 — `n09`

- 护目镜一戴，谁也别跟它说话。 / Goggles down means do not disturb.
- 造型：小工匠：额头架着一副黄铜护目镜，黑色绑带绕过石青色身体；四角铆钉，信号点在右上缺口。
- 小动作：开工（专注）时，护目镜会从额头滑下来罩住眼睛 / The goggles slide down over the eyes when it gets to work
- Designed directly as vectors (no source image)

## No.36 Luna · 月月 — `n10`

- 自己就是半个月亮，还养了一颗小行星。 / Half a moon by itself, with a small planet for a pet.
- 造型：圆月：深紫圆身露出一弯月牙，奶黄圆脸偏右；右上方浮着一颗带光环、会眨眼的迷你行星伴侣。
- 小动作：小行星一直绕着它飘，干活时飘得更远 / The little planet drifts around it, further when busy
- Designed directly as vectors (no source image)

## No.37 Ace · 酷盖 — `n11`

- 室内也戴墨镜。问就是“光线问题”。 / Shades indoors, always. Blames the lighting.
- 造型：墨镜酷哥：整个身体向右斜切的平行四边形，大黑墨镜横穿出脸板，歪嘴一笑，胸前一条金链子。
- 小动作：惊讶时墨镜滑到鼻尖，露出一双圆眼睛 / Startle it and the shades slip, showing very round eyes
- Designed directly as vectors (no source image)

## No.38 Dozy · 半半 — `n12`

- 永远处在“刚醒”和“快睡”的正中间。 / Forever exactly halfway between just up and nearly asleep.
- 造型：半睡眯眯眼：矮胖布丁形身体，睡帽歪到一边挂着绒球，眼皮只睁一半，鼻尖吹着泡泡。
- 小动作：睡帽尖一直晃；鼻涕泡一鼓一缩，笑起来就破了 / The nightcap sways and a snooze bubble swells and shrinks
- Designed directly as vectors (no source image)

## No.39 Stella · 星仔 — `n13`

- 看什么都“哇——”。 / Everything is a “whoa”.
- 造型：胖五角星：圆润的星形剪影，圆脸上一对星星眼；信号点正好落在右上两个角之间的天然凹口里。
- 小动作：星星眼一直亮着；身边的小星星会一闪一闪 / Stars in its eyes, and more of them twinkling around it
- Designed directly as vectors (no source image)

## No.40 Phew · 汗汗 — `n14`

- 嘴上说“没问题没问题”，头巾已经湿了。 / Says “no problem, no problem”. The headband is soaked.
- 造型：汗颜选手：上窄下宽的梯形身体，绑着写了红圆点的加油头带，尴尬波浪嘴，额角挂一滴大汗。
- 小动作：越忙，额角那滴汗滑得越快 / The busier it gets, the faster that drop of sweat slides
- Designed directly as vectors (no source image)

## No.41 Pupu · 噗噗 — `n15`

- 什么都没做错，但表情像做错了什么。 / Did nothing wrong, looks as if it did.
- 造型：委屈小狗：两只大耳朵从头顶耷到腮边，泪汪汪的下垂眼和倒八眉；信号点挂在项圈上当狗牌。
- 小动作：一思考，耷拉的耳朵就翘起来 / The droopy ears lift when it thinks
- Designed directly as vectors (no source image)

## No.42 Scribble · 涂涂 — `n16`

- 草稿比成品多十倍，都舍不得扔。 / Ten drafts for every finished thing, and can’t bin any of them.
- 造型：咬铅笔的画家：红贝雷帽歪戴，嘴里横叼一支黄铅笔，两头都伸出脸外；蓝紫色方身，脸上蹭了一道颜料。
- 小动作：铅笔一直咬在嘴里，干活时上下乱晃 / Chews its pencil, and wags it hard while working
- Designed directly as vectors (no source image)

## No.43 Haru · 阿春 — `n17`

- 急什么，先看看今天的云。 / What’s the rush. Look at the clouds first.
- 造型：叼草的田园派：宽檐草帽系珊瑚色帽带，嘴角斜叼一根麦穗；抹茶绿圆身，信号点别在帽檐上。
- 小动作：嘴里那根草随风摇；思考时会翘起来 / The stalk of grass sways, and tips up when it thinks
- Designed directly as vectors (no source image)

## No.44 Bit · 像素 — `n18`

- 分辨率不高，但每一格都很认真。 / Low resolution, but every pixel means it.
- 造型：像素复古机：轮廓是一阶一阶的锯齿台阶，液晶绿屏幕脸上一对像素方块眼；信号点落在左上的方形缺口里。
- 小动作：光标一直在闪，等你下一条指令 / A cursor keeps blinking, waiting for the next line
- Designed directly as vectors (no source image)

## No.45 Latte · 拿铁 — `n19`

- 早上不冒气之前，请不要跟它谈需求。 / No requirements before it steams, please.
- 造型：咖啡杯：右侧一只圆把手，杯口盛着深色咖啡和一颗拉花爱心，热气往上飘；信号点浮在杯沿上。
- 小动作：热气一直飘，忙起来冒得更凶 / Always steaming, harder when it’s busy
- Designed directly as vectors (no source image)

## No.46 Boo · 飘飘 — `n20`

- 想吓你一跳，又怕真的吓到你。 / Wants to scare you, worries it might actually work.
- 造型：小幽灵：圆拱头顶、波浪裙摆，两只小短手；深紫脸板上是空心猫头鹰圆眼，信号点在左上缺口。
- 小动作：永远离地三寸，飘上飘下 / Hovers just off the ground, up and down, always
- Designed directly as vectors (no source image)

## No.47 Toasty · 吐司 — `n21`

- 外酥内软，两面都很好说话。 / Crisp outside, soft inside, easy to talk to on both sides.
- 造型：切片吐司：上宽下窄的面包轮廓，焦糖色吐司边，脸就是整片面包芯；额头一块正在融化的黄油，右上被咬了一口。
- 小动作：头上的黄油一点点往下化 / The pat of butter on its head slowly melts
- Designed directly as vectors (no source image)

## No.48 Cumulo · 云朵 — `n22`

- 心情预报：多云转晴。 / Mood forecast: cloudy, turning sunny.
- 造型：一团云：八瓣蓬松轮廓，身后探出半个小太阳；白脸上一对大圆眼，工作时脚下会下雨。
- 小动作：一开工就下小雨；想到点子时太阳会变大 / Drizzles while it works; the sun swells when it has an idea
- Designed directly as vectors (no source image)

## No.49 Telly · 电电 — `n23`

- 只有三个台，每个台都是它自己。 / Gets three channels, all of them itself.
- 造型：老式电视：横宽莓红机身、薄荷荧光屏脸、右侧两颗旋钮，头顶 V 字天线，信号点就是右边那根的天线头；两只小短脚。
- 小动作：天线转来转去找信号；屏幕上有扫描线 / Swings its aerial around for a signal
- Designed directly as vectors (no source image)

## No.50 Gumi · 泡泡糖 — `n24`

- 憋着一个大的。 / Working up to a really big one.
- 造型：丸子头女孩：头顶两颗丸子夹着正中信号点，青绿菱形圆身，嘴里吹着一个粉色大泡泡。
- 小动作：想得越久，泡泡吹得越大；一笑就瘪了 / The longer it thinks, the bigger the bubble; laughing deflates it
- Designed directly as vectors (no source image)

## No.51 Bulby · 灯灯 — `n25`

- 灵感来的时候，整个房间都知道。 / When it has an idea, the whole room knows.
- 造型：灯泡：大圆脑袋向下收成灯颈，底下是灰色螺口；身后一圈光晕，信号点在左上。
- 小动作：一思考就发亮，光圈越来越大 / Lights up when it thinks
- Designed directly as vectors (no source image)

## No.52 Fishy · 缸缸 — `n26`

- 记忆只有七秒，所以每次见你都很高兴。 / Seven-second memory, so it’s delighted to meet you every time.
- 造型：金鱼缸：敞口圆底玻璃缸，额头那一截是水，一条小金鱼在里面来回游；信号点搭在缸沿左边。
- 小动作：脑门上的小金鱼一直游来游去，忙时游得飞快 / A goldfish swims across its forehead, faster when busy
- Designed directly as vectors (no source image)
