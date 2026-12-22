# 圣诞主题互动网页 · 技术架构（v1）

> 输入需求：[product-spec.md](./product-spec.md)（v1，范围已与用户确认）
> 本文只回答「怎么做」：选型取舍、模块划分、持久化、工程规范、性能与移动端约束，并对需求第六节的 3 个待拍板项给出结论。
> 版本与命令均在本机实测（Node v22.23.4 / pnpm 10.12.4 / npm 10.9.9，2026-12-22 通过 `npm view` 拉取），校验记录见附录 A。

---

## 0. 结论速览

| 决策项 | 结论 | 一句话理由 |
|---|---|---|
| 形态 | 纯静态单页（SPA）+ 静态托管，**零后端、零网络请求** | 需求明确不做后端/账号/云存储 |
| 框架 | React 19 + TypeScript + Vite 8 | 生态最通用；Vite 是仓库 `.gitignore` 唯一暗示的生态 |
| 包管理 | pnpm 10（`packageManager` 锁定） | 本地已装 10.12.4，安装快、锁文件稳定 |
| 状态 | Zustand 单 store（分 slice），无 Router | 树 / 回顾区 / 灯箱共享同一份照片与索引，需要跨组件同步 |
| 样式 | CSS Modules + CSS 变量主题令牌 | 视觉高度定制；主题切换靠 `data-theme` 变量，天然支持 400ms 过渡 |
| 图形与动效 | 内联 SVG + CSS 动画/过渡（少量 WAAPI） | 不引入动效库，包体小、`prefers-reduced-motion` 可控、无外链资源 |
| 持久化 | **IndexedDB（`idb`）存全量 + localStorage 只镜像首屏偏好** | localStorage 容量装不下照片；IndexedDB 异步，无法用于首屏防闪变 |
| 部署 | 任意静态托管（Vercel / Netlify / GitHub Pages），产物 `dist/` | 纯静态，无环境变量、无服务端 |
| 测试 | Vitest + Testing Library + fake-indexeddb；Playwright 覆盖验收清单 | 持久化/落位算法是纯逻辑，可单测；交互项走 E2E |

**对需求第六节 3 个待拍板项的答复**

1. **照片存储必须用 IndexedDB，不能只用 localStorage。** 依据：localStorage 以字符串存储、配额普遍为 5MB 量级（按字符计），照片需转 base64 再膨胀约 33%，UTF-16 下实际可用不足 2MB，低于需求设想的 ~4MB 预算；且 localStorage 写入是同步阻塞主线程，写 300KB 图片会造成可感知卡顿。改用 IndexedDB 后，F4/F8 的验收标准不变（见 §5）。
2. **默认文案用 A 版**；B 版作为后续「换一句」的备选内容（不改架构，只是 `features/copy/defaults.ts` 里多一条数据）。
3. **装饰上限建议从 30 下调到 20**：20 装饰 + 12 照片在小屏（360px 宽）上视觉密度已接近上限，且每个挂饰都是一个可拖拽 DOM 节点。若产品坚持 30，架构不需要改，只是 `MAX_ORNAMENTS` 常量与视觉密度需复验。

---

## 1. 架构约束（从需求反推）

| 约束来源 | 对架构的硬性影响 |
|---|---|
| 无后端、无账号、无云存储 | 全部状态在客户端；无 API 层、无鉴权、无数据库服务；部署只需静态文件 |
| 照片只在本机 | 不得出现任何图片上传请求；隐私说明是常驻 UI，不是可选 |
| 刷新后完整还原 | 需要持久化层 + 版本号 + 迁移函数（F8 明确要求） |
| 单张原图 ≤10MB，压缩到长边 800 / q0.8 | 需要客户端图像压缩管线（解码 → 缩放 → 重编码）与失败跳过策略 |
| 首屏 1.5s 内可见树主视觉 | 树必须是轻量矢量/纯 CSS，不等任何异步 IO；不得依赖 Web 字体或大图 |
| 主题切换「首屏无默认色→目标色闪变」 | 主题必须在首屏绘制前同步可用 → 与「照片存 IndexedDB」形成冲突，需双通道（§5.2） |
| 禁用本地存储时功能仍可用 | 持久化必须是可替换适配器，失败降级为内存实现 |
| prefers-reduced-motion | 动画集中在一层统一开关，不允许散落各处硬编码 |
| 移动端 44px 热区、底部吸附工具条、灯箱滑动翻页 | 布局与交互需 Mobile-first；`100dvh` + `safe-area-inset` |
| 不做音频/导出海报/二维码 | 不为这些预留代码，只保留扩展点（§7） |

---

## 2. 技术选型与取舍

### 2.1 构建与框架

| 候选 | 结论 | 理由与代价 |
|---|---|---|
| Vite 8 | **采用** | 纯静态首屏最优；零配置支持 TS/CSS Modules；`vite build` 直接产出可托管静态包。代价：无 SSR（本项目也不需要） |
| Next.js | 否 | SSR/ISR 对「无后端、无 SEO 诉求的单页贺卡」是纯负担，且首屏 hydration 更重 |
| Svelte / Vue | 否 | 包体更小是优势，但团队复用性与 AI 协作的范例密度不如 React；对本项目体积差距在 10KB 量级，不构成决策依据 |

### 2.2 TypeScript 版本：固定 5.9.3，**暂不跟 7.x**

实测：`typescript@latest` 已是 **7.1.2**，但 `typescript-eslint@8.77.0` 的 peer 约束是 `typescript >=4.8.4 <6.1.0`（附录 A），即 lint 工具链尚不支持 TS 7。选 **`typescript@5.9.3`**（5.x 末位稳定版），保证 `typecheck + lint` 同时可用。

> 升级门槛：等 `typescript-eslint` peer 放开到 `>=7` 后再升 TS 7，升级时只需重跑 `pnpm typecheck && pnpm lint`。这条写进 PR 模板的「依赖升级」检查项。

### 2.3 状态管理

选 **Zustand 5.1.1**，不选 Context / Redux：

- 照片数组、灯箱当前索引、树上挂饰同时被「主视觉区 / 控制区 / 回顾区 / 灯箱」四处读写；Context 会导致整棵组件树重渲染，而本项目拖拽与灯串动画对重渲染非常敏感。
- 无中间件负担，也不引入 `persist` 中间件（它的存储模型是「整包字符串写 localStorage」，与 IndexedDB 方案不匹配；持久化自己实现，见 §5）。
- 单 store 分 slice：`tree`（lit、theme）、`ornaments`、`photos`（含 lightbox index）、`copy`、`session`（存储降级标记）。

### 2.4 持久化

选 **IndexedDB + `idb` 8.0.4**（Promise 封装，约 1KB 级别），不选 localStorage / Cache API / OPFS：

- IndexedDB 可直接存 `Blob`，不必 base64；异步、不阻塞渲染；配额通常远大于 localStorage。
- Cache API 是 HTTP 缓存语义，用来存业务对象属于误用。
- OPFS 适合大文件流式读写，对本项目是过度设计，且 Safari 兼容性成本更高。

### 2.5 样式方案

选 **CSS Modules + `styles/tokens.css`（CSS 变量）**，Tailwind 作为可选替换：

- 主题切换的落点是 `html[data-theme="aurora"] { --bg: …; --bulb: … }`，纯 CSS 变量最直接，且能在 `transition: 400ms` 下一次过渡完背景/按钮/文字。
- 该页面 80% 的样式是定制视觉（树、灯串、挂饰），工具类的收益有限。
- 若全栈开发更熟 Tailwind 4（`@tailwindcss/vite` 4.3.5），可零成本替换：它只影响表现层，不影响本文任何模块边界。

### 2.6 动效与图形

- **内联 SVG 组件**画树体与 6 个装饰（矢量、可配色、可用 CSS 变量改色、无网络请求）。
- 灯串逐点点亮：纯 CSS `animation-delay`（按灯泡索引算 delay），总时长 ≤800ms；`prefers-reduced-motion` 下 delay 归零、改为瞬时切换。
- 只在「灯箱开合」这类需要编排的地方用 WAAPI，不引入 framer-motion / Lottie（省 30–60KB gzip，且避免库自带动画绕过 reduced-motion 策略）。

---

## 3. 目录结构

```
christmas/                          # 仓库根（GitHub userthomas88/christmas，分支 main）
├─ index.html                       # 唯一 HTML：含首屏主题 bootstrap 内联脚本（§6）
├─ package.json                     # scripts + packageManager + engines
├─ pnpm-lock.yaml
├─ tsconfig.json                    # 应用侧 TS 配置（含 src 与 vite.config）
├─ vite.config.ts
├─ eslint.config.js                 # ESLint 10 flat config
├─ .prettierrc.json
├─ .editorconfig
├─ playwright.config.ts
├─ public/
│  └─ favicon.svg
├─ docs/
│  ├─ product-spec.md               # 需求与验收（已有）
│  └─ architecture.md               # 本文
├─ e2e/
│  ├─ lights.spec.ts                # A 灯串
│  ├─ photos.spec.ts                # D 照片 + 存储不足
│  ├─ lightbox.spec.ts              # E 灯箱 / 翻页 / 键盘
│  └─ copy-and-reset.spec.ts        # F 文案 + G 重置与降级
└─ src/
   ├─ main.tsx                      # 挂载 + hydrate() 启动时序
   ├─ App.tsx                       # 区块编排（top / tree / controls / strip / greeting）
   ├─ styles/
   │  ├─ tokens.css                 # 4 套主题的 CSS 变量 + 间距/字号/动效时长令牌
   │  ├─ global.css                 # reset、字体栈、reduced-motion 全局兜底、scroll lock
   │  └─ animations.css             # 灯串点亮、飘雪、淡入等 keyframes
   ├─ types/
   │  └─ index.ts                   # ThemeId / LightState / OrnamentPlacement / PhotoMeta / Copy / PersistedState
   ├─ store/
   │  ├─ useTreeStore.ts            # 单 store + slices + actions（唯一真源）
   │  ├─ selectors.ts               # 细粒度 selector，避免整树重渲染
   │  └─ actions/                   # 跨 slice 的业务动作（addPhoto / removePhoto / resetAll）
   ├─ persistence/
   │  ├─ db.ts                      # idb 打开、stores 定义、DB 版本
   │  ├─ repository.ts              # 实现 PersistenceAdapter（IndexedDB 版）
   │  ├─ memoryRepository.ts        # 降级实现（禁存储 / 打不开 DB 时）
   │  ├─ prefs.ts                   # localStorage 镜像：只读写 {theme, lit}
   │  ├─ migrate.ts                 # PersistedState 版本迁移链
   │  └─ quota.ts                   # storage.estimate 预检 + QuotaExceededError 归一化
   ├─ features/
   │  ├─ tree/
   │  │  ├─ bulbs.ts                # 灯串坐标生成（沿 3–4 条贝塞尔路径）
   │  │  ├─ crown.ts                # 树冠区域（椭圆/mask）判定与「吸附回边界」
   │  │  └─ placement.ts            # 随机不重叠落位算法（§4.3）
   │  ├─ ornaments/
   │  │  └─ catalog.tsx             # 6 个装饰的 SVG 组件 + 尺寸/默认挂点参数
   │  ├─ photos/
   │  │  ├─ validate.ts             # 类型白名单、10MB 上限、解码可用性
   │  │  ├─ compress.ts             # 解码 → 长边 800 → JPEG 0.8 → Blob（+ 240px 缩略图）
   │  │  ├─ objectUrlCache.ts       # objectURL 缓存与 revoke 生命周期
   │  │  └─ usePhotoUpload.ts       # 多选 → 逐张处理 → 部分失败聚合提示
   │  └─ copy/
   │     └─ defaults.ts             # A 版默认文案（B 版作为备选常量）
   ├─ components/
   │  ├─ layout/                    # PageShell、PageHeader、SectionTitle
   │  ├─ tree/                      # ChristmasTree、LightString、OrnamentLayer、PhotoLayer、TreeHint
   │  ├─ controls/                  # ControlBar、ThemeSwitcher、OrnamentPicker、UploadButton、ResetButton
   │  ├─ gallery/                   # PhotoStrip、PhotoThumb、EmptyState
   │  ├─ lightbox/                  # Lightbox（原生 <dialog>）
   │  └─ greeting/                  # EditableText、GreetingCard、SiteFooter
   └─ lib/
      ├─ useReducedMotion.ts        # matchMedia 订阅
      ├─ useSwipe.ts                # pointer/touch 手势 → 上一张/下一张
      ├─ useFocusTrap.ts            # 仅在非 dialog 场景用；dialog 原生已提供
      ├─ useScrollLock.ts           # 记录并恢复 scrollY
      ├─ useThrottle.ts             # 灯串 800ms 节流
      └─ cn.ts                      # 类名合并（10 行实现，不引 clsx）
```

**分层规则（写进 review 清单）**

- `components/*` 只做表现与事件上报，**不直接 import `persistence/*`**。
- `features/*` 放算法与领域逻辑，**纯函数优先**，可单测，不读全局单例。
- `store/*` 是唯一真源；组件只通过 selector 读、通过 action 写。
- `persistence/*` 是唯一触碰 IndexedDB / localStorage 的地方。

---

## 4. 模块划分与数据流

### 4.1 数据流（单向）

```
用户事件（点击树 / 上传照片 / 拖动挂饰 / 编辑文字）
        │
        ▼
组件（components/*）──action──▶ store（useTreeStore，同步更新，UI 立即反馈）
                                    │
                                    ├─▶ 选择器订阅：树 / 回顾区 / 灯箱 各自重渲染（互不牵连）
                                    │
                                    └─▶ 副作用（store/actions/*）
                                          ├─ 持久化：防抖 300ms → repository.save() → IndexedDB
                                          ├─ 照片：compress() → repository.putPhoto() → objectURL → 入 store
                                          └─ 失败：回滚 store 到快照 + 派发 toast 文案
```

**为什么「先改内存再落库」**：灯串切换、主题切换要求 0 延迟手感；写库是 300ms 防抖后的异步副作用，不与交互竞争。落库失败才回滚（照片类操作必须回滚，F4 明确「不允许静默丢失」）。

### 4.2 启动时序（首屏 1.5s 的关键）

1. **同步阶段（首屏绘制前）**：`index.html` 内联脚本读 localStorage 的 `{theme, lit}` → 写 `html[data-theme]` 与 `html` 背景色（避免白闪与跳色）。
2. **首帧**：React 挂载，树体/灯串/文案用**默认文案 + 已读到的主题**直接渲染。此时即使 IndexedDB 慢，视觉主体已完整可见。
3. **异步阶段**：`repository.load()` 读完 IndexedDB → `migrate()` → 一次性 `hydrate(state, {silent: true})`（不打过渡动画）替换文案、装饰、照片；照片 blob 转 objectURL 后淡入（150ms）。
4. **失败阶段**：DB 打不开 / 被禁用 → 切到 `memoryRepository` + `session.storageBlocked = true` → 顶部显示「当前浏览器无法保存，刷新后会还原」（F8 边界）。

### 4.3 挂饰落位算法（`features/tree/placement.ts`）

纯函数，输入已知占位 + 树冠区域，输出新位置（归一化坐标 `x,y ∈ [0,1]`）：

```ts
// 拒绝采样：在树冠椭圆内随机取点，保证与已有挂件的最小间距；30 次仍失败则退化为网格空位
function place(kind: OrnamentKind, existing: Point[], crown: Crown, seed: number): Point
```

- 坐标存**百分比**而非像素（F3 边界：换设备/改窗口仍贴在树上）。
- 拖动结束同样走 `clampToCrown(point)`：椭圆外按半径比例拉回最近边界（F3「拖不出树冠」）。
- 用 `seed = hash(ornament.id)` 做确定性随机，刷新后即便重新计算也与存储位置一致（存储优先，seed 只用于新增）。

### 4.4 灯串与灯箱

- 灯串：`features/tree/bulbs.ts` 生成 18 个灯泡坐标（沿 3 条贝塞尔曲线，含行列关系），`LightString` 渲染绝对定位圆点；点亮时给每个点 `animation-delay = i * (800/18)ms`。
- 节流：`store` 内比较 `lastToggleAt`，800ms 内直接 `return`（**不翻转状态**，不是排队），从根上避免叠加。
- 灯箱：用原生 `<dialog>` + `showModal()` —— 自带焦点陷阱、Esc 关闭（`cancel` 事件）与 `::backdrop`；只需补 `useScrollLock`（记录 `scrollY`，关闭后 `scrollTo` 还原）与 `useSwipe`。这样 F5 的键盘与滚动锁定项几乎不用手写。

---

## 5. 数据模型与持久化方案

### 5.1 模型（`src/types/index.ts`）

```ts
export type ThemeId = 'classic' | 'ice' | 'champagne' | 'aurora';

export interface Point { x: number; y: number }            // 归一化 0–1，相对树冠盒

export interface OrnamentPlacement extends Point {
  id: string;                                             // crypto.randomUUID()
  kind: string;                                           // catalog 的 key
  rotation: number;
}

export interface PhotoMeta extends Point {
  id: string;
  name: string;                                           // 原始文件名，用于灯箱说明
  width: number; height: number;                          // 压缩后尺寸
  bytes: number;                                          // 压缩后体积，用于配额提示
  createdAt: number;
  onTree: boolean;                                        // 仅前 12 张为 true
}

export interface Copy { title: string; body: string; signature: string }

export interface PersistedState {
  version: 1;                                             // 结构版本，迁移用
  theme: ThemeId;
  lit: boolean;
  ornaments: OrnamentPlacement[];
  photos: PhotoMeta[];                                    // 只存元数据，blob 在独立 store
  copy: Copy;
  lightboxIndex: number;                                  // 关闭灯箱后与回顾区同步（F6）
}
```

**约束落点**：`MAX_ORNAMENTS = 20`、`MAX_TREE_PHOTOS = 12`、`MAX_PHOTOS = 30`（回顾区上限，超出提示先删）、`LIMITS.title = 30 / body = 300 / signature = 20` 全部集中在 `types/limits.ts` 一处常量，组件只引用不写字面量。

### 5.2 双通道存储（解决「首屏防闪变」与「容量」的矛盾）

| 通道 | 存什么 | 何时用 | 为什么 |
|---|---|---|---|
| localStorage（同步） | 仅 `{ theme, lit }` | 首屏绘制前（内联脚本）、每次主题/灯串变更时立即写 | 同步 API，能在首帧前拿到主题，杜绝「先默认色再跳色」（F2 边界） |
| IndexedDB（异步） | 全量 `PersistedState` + 照片 Blob | 启动 hydrate、300ms 防抖落库、上传/删除 | 容量足、支持 Blob、不阻塞主线程 |

**一致性规则**：IndexedDB 是唯一真源；localStorage 只是「首屏预热缓存」。hydrate 后若发现 localStorage 的 theme/lit 与库内不一致（例如上次写库失败），以库内的为准并**静默修正 DOM（关掉过渡）**，然后再写回 localStorage。这样缓存永不反向污染真源。

### 5.3 IndexedDB 结构（`persistence/db.ts`）

```
DB: "christmas"  version: 1
├─ store "kv"      keyPath: "key"       // { key: 'state', value: PersistedState }
└─ store "photos"  keyPath: "id"        // { id, blob: Blob, thumb: Blob, mime: 'image/jpeg', bytes }
```

- 元数据（`PersistedState`）与二进制（`photos`）分开，避免每次改文案都重写几 MB 的图片。
- DB 版本与 `PersistedState.version` **互相独立**：前者走 `onupgradeneeded`，后者走 `migrate.ts` 纯函数链（`v1 → v2 → …`）。
- 索引：`photos` 目前不需要索引（按 id 取用）；如未来加「按创建时间排序」再补 `createdAt` 索引。

### 5.4 写入、事务与回滚

```ts
// store/actions/addPhotos.ts（伪代码，体现顺序）
const snapshot = getState().photos;
try {
  await quota.assertEnough(totalBytes);          // 预检：usage + bytes < quota * 0.9
  const written: string[] = [];
  for (const file of files) {
    const { blob, thumb, width, height } = await compress(file);   // 解码失败 → 跳过并累计提示
    await repo.putPhoto(id, blob, thumb);        // 单条写入
    written.push(id);
  }
  set({ photos: [...snapshot, ...metas] });      // 全部成功后才进内存
  scheduleSave();                                // 防抖写 kv
} catch (e) {
  await repo.deletePhotos(written);              // 已写入的部分回滚
  set({ photos: snapshot });                     // 内存回到快照
  toast(quotafy(e));                             // 「本地空间不足，请先删除一些照片」
}
```

- 顺序原则：**先落库、后入内存**（照片类）；**先入内存、后落库**（轻量字段：主题、灯串、文案）——后者失败只需提示，不需要回滚 UI。
- `assertEnough` 用 `navigator.storage.estimate()`；拿不到 estimate 时跳过预检，仍捕获 `QuotaExceededError` 兜底。
- 照片删除：先从内存移除（立刻有反馈）→ 删 blob → 若删库失败则把内存快照塞回并提示。索引收敛见 §5.7。

### 5.5 配额与体积预算

| 项 | 预算 | 说明 |
|---|---|---|
| 单张压缩后 | 长边 800px / JPEG q0.8，实测常见 80–250KB | 目标 ≤300KB（与需求一致） |
| 树上 12 张 | ≈1–3MB | 上限按 3.6MB 预留 |
| 回顾区全量 30 张 | ≈3–7MB | 超过 20 张时提示「空间紧张」 |
| 装饰 20 个 | <2KB | 纯 JSON |
| 文案/主题/灯串 | <1KB | 纯 JSON |

结论：总占用落在 IndexedDB 可承受区间（浏览器通常按磁盘配额给到数百 MB 级别），但同时把 `MAX_PHOTOS` 收敛到 30 并做 90% 阈值预检，避免用户把库塞满导致其他站点或后续写入失败。

### 5.6 objectURL 生命周期（移动端内存的关键）

- `objectUrlCache` 以 `id → { url, refs }` 管理；照片上传成功后创建一次，删除时 `revokeObjectURL` 并清缓存，`beforeunload` 全量 revoke。
- 树上挂饰与回顾区缩略图优先用 240px 的 `thumb` blob，**只有灯箱用大图** —— 避免 30 张 800px 图同时解码（iOS Safari 上这是最常见的崩溃原因）。
- 缓存上限 40 条，超出按 LRU 淘汰并 revoke。

### 5.7 索引收敛（F6 边界）

`removePhoto(id)` 后用纯函数收敛：

```ts
// 删除后保证 lightboxIndex ∈ [0, photos.length - 1]，且不会停在已删项上
const nextIndex = (prev: number, removedAt: number, remain: number) =>
  remain === 0 ? 0 : Math.min(prev > removedAt ? prev - 1 : prev, remain - 1);
```

### 5.8 重置与降级

- 重置（F8）：`repo.clear()` + `prefs.clear()` + `resetSession()`，并把 store 恢复为默认文案 A 版、`theme = 'classic'`、`lit = false`、装饰与照片清空；二次确认在 UI 层。
- 降级（F8/F9）：`db.open()` 失败或被禁用 → `memoryRepository`（同接口，进程内 Map）→ store 标记 `storageBlocked` → 顶部常驻提示条。所有上层代码**零改动**，因为接口一致。

---

## 6. 首屏主题 bootstrap（`index.html`）

```html
<!-- 必须在样式表之前执行，且在首次绘制前完成 -->
<script>
  (function () {
    try {
      var raw = localStorage.getItem('xmas.prefs.v1');
      var prefs = raw ? JSON.parse(raw) : null;
      var theme = prefs && prefs.theme ? String(prefs.theme) : 'classic';
      var lit = !!(prefs && prefs.lit);
      var root = document.documentElement;
      root.dataset.theme = theme;
      root.dataset.lit = lit ? 'on' : 'off';   // 灯串初始态也免于跳变
      root.style.backgroundColor = getComputedStyle(root).getPropertyValue('--bg') || '';
    } catch (e) { /* 隐私模式：忽略，走默认主题 */ }
  })();
</script>
```

要点：这段脚本是**唯一**允许在 HTML 里内联的业务代码；它不读 IndexedDB，因此不会拉长首屏；`prefs.ts` 与它的键名/结构必须保持一致（`xmas.prefs.v1`），改动时要同步更新，并在 PR 里互相引用。

---

## 7. 关键接口与扩展点

### 7.1 持久化适配器（上下层唯一契约）

```ts
export interface PersistenceAdapter {
  load(): Promise<PersistedState | null>;
  save(state: PersistedState): Promise<void>;
  clear(): Promise<void>;
  putPhoto(id: string, blob: Blob, thumb: Blob): Promise<void>;
  getPhoto(id: string): Promise<{ blob: Blob; thumb: Blob } | null>;
  deletePhoto(id: string): Promise<void>;
  estimate(): Promise<{ usage: number; quota: number } | null>;
  isPersistent(): boolean;                       // 内存实现返回 false → 触发降级提示
}
```

IndexedDB 实现与内存实现同签名，`store` 只依赖接口：这就是「禁用存储仍可用」的全部机制。

### 7.2 扩展点

| 需求变化 | 改动位置 | 是否动架构 |
|---|---|---|
| 加第 5 套主题 | `styles/tokens.css` 增 `[data-theme="x"]` 块 + `ThemeId` 联合类型 + 选择器列表 | 否 |
| 加装饰（如雪花） | `features/ornaments/catalog.tsx` 增一条（SVG + 默认尺寸/挂点） | 否 |
| 换默认文案 / 加「换一句」 | `features/copy/defaults.ts` 加常量，`GreetingCard` 加一个按钮切换 | 否 |
| 存新字段（如「飘雪开关」） | `PersistedState.version` +1，`migrate.ts` 加一条 `1 → 2`；`prefs.ts` 与内联脚本同步 | 否（走迁移） |
| 照片上限 / 装饰上限调整 | `types/limits.ts` 常量 | 否 |
| 未来「导出分享海报」「生成二维码」 | 新增 `features/share/`，只读 store 与 blob，不触碰持久化层 | 否（当前不写） |
| 未来接后端多人协作 | 在 `persistence/` 旁加 `remote/` 适配器，store 仍是唯一真源 | 是（但隔离在 persistence 层） |

---

## 8. 移动端与性能注意点

### 8.1 预算

| 指标 | 目标 | 手段 |
|---|---|---|
| 首屏主视觉可见 | ≤1.5s（中端 4G） | 树为内联 SVG + CSS，无图片、无字体请求；路由与 IO 均不在关键路径 |
| JS gzip 总量 | ≤110KB（React 19 + 业务代码） | 不引路由、动效库、UI 库、lodash；`idb` 约 1KB |
| CSS gzip | ≤15KB | 单文件 tokens + modules，构建期合并 |
| 长任务 | 单次 ≤50ms | 照片压缩逐张串行（不并发 10 张一起解码） |
| 动画帧率 | 60fps | 只动 `transform` / `opacity`；不做大范围 `filter: blur()` 飘雪 |

### 8.2 移动端清单

- **布局**：用 `100dvh` 而非 `100vh`（iOS 地址栏）；底部工具条 `padding-bottom: max(12px, env(safe-area-inset-bottom))`；`overscroll-behavior: contain` 防止横向回顾区带动整页回弹。
- **热区**：树的点击监听放在**整棵树的容器**上（一次 pointer 事件），不依赖细灯串命中（F1 边界）；所有按钮 ≥44×44px。
- **手势**：`useSwipe` 用 Pointer Events 实现（水平位移 >48px 且横向占优才翻页），不引手势库；`touch-action: pan-y` 交给浏览器处理纵向滚动。
- **拖拽挂饰**：Pointer Events + `setPointerCapture`，移动中只改 `transform`，`requestAnimationFrame` 合帧，松手才 `clampToCrown` 并写 store。
- **输入**：文案编辑用受控 `textarea`，移动端 `inputmode` 与 `enterkeyhint` 明确；编辑容器 `stopPropagation` + 阻止树的 pointer 处理（F7 边界）。
- **滚动锁定**：灯箱打开时记录 `scrollY`、`body{position:fixed;top:-Ypx}`，关闭还原——比单纯 `overflow:hidden` 在 iOS 上更可靠。
- **图片**：`decoding="async"`、回顾区非首屏缩略图 `loading="lazy"`；缩略图用 240px 小图；统一 `object-fit: cover` 防止变形。
- **降级**：`prefers-reduced-motion: reduce` 时通过全局 CSS 关掉 keyframes（`animation: none !important; transition-duration: 1ms !important`），并把灯串点亮改为瞬时；`navigator.deviceMemory ≤ 4` 时默认关闭飘雪粒子层（可选增强，不影响验收）。
- **视觉稳定性**：树上挂饰与照片用绝对定位 + `aspect-ratio`，避免图片加载后布局抖动（CLS）。
- **无网络依赖**：不加载 Google Fonts / CDN 脚本 / 远程 SVG；字体用系统字体栈，若必须用装饰字体则**子集化并 self-host + preload + `font-display: swap`**。

---

## 9. 工程规范

### 9.1 运行时与包管理

```jsonc
// package.json 关键字段
{
  "type": "module",
  "packageManager": "pnpm@10.12.4",
  "engines": { "node": "^22.12.0 || >=24.0.0" }
}
```

- 实测本机 Node **v22.23.4**、pnpm **10.12.4**，满足 Vite 8 的 `node ^20.19.0 || >=22.12.0` 与 Vitest 5 的 `^22.12.0 || ^24.0.0 || >=26.0.0`。
- **只用 pnpm**，提交 `pnpm-lock.yaml`；`.gitignore` 已覆盖 npm/yarn/pnpm 产物，无需改。

### 9.2 依赖版本（2026-12-22 实测）

| 分类 | 包 | 版本 |
|---|---|---|
| 运行时 | `react` / `react-dom` | 19.3.1 |
| 状态 | `zustand` | 5.1.1 |
| 存储 | `idb` | 8.0.4 |
| 构建 | `vite` / `@vitejs/plugin-react-swc` | 8.4.5 / 4.3.3 |
| 语言 | `typescript` | **5.9.3（锁定，见 §2.2）** |
| 类型 | `@types/react` / `@types/react-dom` | 19.3.4 / 19.3.0 |
| Lint | `eslint` / `typescript-eslint` / `eslint-plugin-react-hooks` | 10.17.0 / 8.77.0 / 7.1.1 |
| 格式化 | `prettier` | 3.10.3 |
| 单测 | `vitest` / `jsdom` / `@testing-library/react` / `@testing-library/user-event` / `fake-indexeddb` | 5.1.2 / 31.3.0 / 16.3.3 / 14.6.15 / 6.2.9 |
| E2E | `@playwright/test` | 1.66.1 |

### 9.3 TypeScript 配置要点

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client"],
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  },
  "include": ["src", "e2e", "vite.config.ts", "playwright.config.ts"]
}
```

`@/*` 别名的 `resolve.alias` 同步配到 `vite.config.ts`，避免两处漂移。

### 9.4 代码与命名约定

- 组件文件 `PascalCase.tsx`，hooks `useXxx.ts`，纯逻辑 `kebab/camel.ts`（如 `placement.ts`），类型集中在 `types/`。
- 单文件 ≤200 行、单函数 ≤50 行；超了就拆 `features/`。
- 组件不写业务规则；魔法数字（800ms、12 张、30 字）一律进 `types/limits.ts`。
- 注释只解释「为什么」，不解释「做了什么」；`TODO` 必须带负责人与条件（`// TODO(全栈): 待 iOS 实测 canvas 压缩`）。
- 所有面向用户的文案集中在组件内常量或 `defaults.ts`，便于统一校对中文标点。

### 9.5 分支与提交

- 分支：`main`（可部署）+ `feat/<scope>`、`fix/<scope>`、`chore/<scope>`；一个 PR 只做一件事，建议 ≤400 行 diff。
- 提交：Conventional Commits，中文正文可，标题英文类型前缀。
  ```
  feat(tree): 灯串逐点点亮与 800ms 节流
  feat(photos): 多选上传 + canvas 压缩 + IndexedDB 落库
  fix(lightbox): 删除照片后索引收敛到有效范围
  chore(deps): 锁定 typescript 5.9.3（typescript-eslint peer 限制）
  ```
- PR 描述固定三栏：变更点 / 验收清单勾选（对应 product-spec 第五节）/ 影响面（是否动持久化结构）。

### 9.6 完成定义（DoD）

1. `pnpm typecheck`、`pnpm lint`、`pnpm test` 全绿；
2. 需求第五节对应条目全部勾选，且 360 / 768 / 1440 三档无横向滚动；
3. 动持久化结构必须带 `migrate` 与一条迁移单测；
4. 新增交互必须验证键盘可达 + `prefers-reduced-motion` 下的表现。

---

## 10. 命令（dev / build / preview）

```jsonc
// package.json scripts
{
  "dev": "vite --host 0.0.0.0 --port 5173",
  "build": "tsc -p tsconfig.json --noEmit && vite build",
  "preview": "vite preview --host 0.0.0.0 --port 4173",
  "typecheck": "tsc -p tsconfig.json --noEmit",
  "lint": "eslint .",
  "lint:fix": "eslint . --fix",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test"
}
```

| 场景 | 命令 | 说明 |
|---|---|---|
| 本地开发 | `pnpm i && pnpm dev` | http://localhost:5173 ；`--host 0.0.0.0` 便于手机同网段真机验证触控 |
| 构建 | `pnpm build` | 先 `tsc --noEmit` 守门再产 `dist/`；构建失败即类型错误 |
| 预览 | `pnpm preview` | http://localhost:4173 服务 `dist/`，用于交付前走验收清单 |
| 交付预览链接 | `pnpm build && pnpm preview` | 纯静态，无需环境变量与后端进程 |
| 单测 | `pnpm test` | Vitest（jsdom + fake-indexeddb） |
| E2E | `pnpm test:e2e` | Playwright，按验收清单分文件 |

---

## 11. 部署

- 产物：`dist/`（`index.html` + 带 hash 的 `assets/*`），直接丢给任意静态托管：Vercel / Netlify / GitHub Pages / 对象存储 + CDN。
- `base`：根路径部署保持默认；若发到 GitHub Pages 子路径，`vite.config.ts` 设 `base: '/christmas/'`（一处改动）。
- 缓存策略：`index.html` `no-cache`（保证拿到新引用），`assets/*` 长缓存 immutable（文件名带 hash）。
- 无环境变量、无 SSR、无运行时配置；一张网卡死也不影响已下载页面（无任何外链资源）。

---

## 12. 风险与待确认

| 风险 | 影响 | 应对 |
|---|---|---|
| iOS Safari 的 canvas 压缩路径差异（`OffscreenCanvas`/`convertToBlob` 支持程度） | 上传失败或压缩不生效 | `compress.ts` 做特性检测双路径，回退 `HTMLCanvasElement.toBlob`；真机实测后记录到本文 |
| localStorage 与 IndexedDB 的 theme/lit 不一致 | 首屏主题与实际状态不符 | hydrate 时以库为准静默修正（§5.2） |
| 隐私模式下 IndexedDB 行为不一（有的可开但退出即清） | 用户误以为已保存 | 启动时 `navigator.storage.persist()` 探测 + `isPersistent()`；内存实现下常驻提示条 |
| 装饰 20 vs 30、照片 12 张的视觉密度 | 小屏拥挤 | 先按 20 实现，真机复验后可只改常量 |
| TS 7 升级 | lint 工具链不兼容 | 固定 5.9.3，等 `typescript-eslint` peer 放开（§2.2） |
| 500KB 级压缩图在低端机解码卡顿 | 拖动掉帧 | 树上与回顾区只用 240px 缩略图，大图仅灯箱按需解码 |

---

## 13. 需求 → 架构落点映射

| 需求 | 落点 | 关键文件 |
|---|---|---|
| F1 点亮灯串 | store `tree.lit` + CSS delay 灯串 + 800ms 节流 + 整树热区 | `store/useTreeStore.ts`、`components/tree/LightString.tsx`、`lib/useThrottle.ts` |
| F2 换配色 | `data-theme` + CSS 变量 + 内联 bootstrap 防闪变 + localStorage 镜像 | `styles/tokens.css`、`index.html`、`persistence/prefs.ts` |
| F3 装饰增删拖动 | 拒绝采样落位 + 归一化坐标 + `clampToCrown` + 上限常量 | `features/tree/placement.ts`、`features/ornaments/catalog.tsx` |
| F4 上传照片 | 白名单校验 → 压缩 → putPhoto → 回滚/配额 → 12/30 上限 | `features/photos/*`、`persistence/quota.ts` |
| F5 灯箱 | 原生 `<dialog>` + scroll lock + 手势/键盘 + 循环索引 | `components/lightbox/Lightbox.tsx`、`lib/useSwipe.ts` |
| F6 翻页回顾 | 与灯箱共享 `photos` + `lightboxIndex`，删除后索引收敛 | `store/selectors.ts`、`store/actions/*` |
| F7 文案编辑 | 受控编辑 + 失焦保存 + 上限截断 + 清空回退默认 | `components/greeting/EditableText.tsx`、`features/copy/defaults.ts` |
| F8 持久化与重置 | 双通道 + 版本迁移 + 适配器降级 + 原子重置 | `persistence/*` |
| F9 响应式与可达性 | Mobile-first 布局、44px 热区、底部安全区、焦点可见 | `styles/global.css`、`components/layout/*` |

---

## 附录 A：版本与兼容性校验记录（2026-12-22，本机执行）

```
node -v            → v22.23.4
npm -v             → 10.9.9
pnpm -v            → 10.12.4

npm view vite version                          → 8.4.5
npm view vite engines                          → { node: '^20.19.0 || >=22.12.0' }
npm view react version                         → 19.3.1
npm view react-dom version                     → 19.3.1
npm view typescript dist-tags.latest           → 7.1.2
npm view typescript@5 version                  → 5.9.3（取 5.x 末位稳定）
npm view typescript-eslint version             → 8.77.0
npm view typescript-eslint peerDependencies    → { eslint: '…', typescript: '>=4.8.4 <6.1.0' }   ← TS 7 不兼容，故锁 5.9.3
npm view zustand version                       → 5.1.1
npm view idb version                           → 8.0.4
npm view @vitejs/plugin-react-swc version      → 4.3.3（peer: vite ^4–^8）
npm view vitest version                        → 5.1.2
npm view vitest engines                        → { node: '^22.12.0 || ^24.0.0 || >=26.0.0' }
npm view @playwright/test version              → 1.66.1
npm view eslint version                        → 10.17.0
npm view eslint-plugin-react-hooks version     → 7.1.1
npm view prettier version                      → 3.10.3
npm view jsdom version                         → 31.3.0
npm view @testing-library/react version        → 16.3.3
npm view @testing-library/user-event version   → 14.6.15
npm view fake-indexeddb version                → 6.2.9
npm view @types/react version                  → 19.3.4
npm view @types/react-dom version              → 19.3.0
```

> 未验证项（不写进结论）：具体浏览器的 localStorage 精确配额、IndexedDB 配额百分比、`OffscreenCanvas.convertToBlob` 在各移动浏览器的支持度。这些均改为运行时特性检测或 `navigator.storage.estimate()` 实测取值，不写死假设。
