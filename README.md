# 圣诞主题互动网页

一棵可以「点亮、换色、挂装饰、挂照片、写祝福」的圣诞树，用来替代群发祝福。
纯静态单页，无后端、无账号；照片只存在你自己的浏览器里。

- 需求与验收标准：[docs/product-spec.md](docs/product-spec.md)
- 技术方案与模块边界：[docs/architecture.md](docs/architecture.md)

## 快速开始

环境要求：Node.js `^22.12.0 || >=24.0.0`、pnpm 10（`packageManager` 已锁定 `pnpm@10.12.4`）。

```bash
pnpm install       # 安装依赖
pnpm dev           # 开发模式，http://localhost:5173
pnpm build         # 类型检查 + 产物到 dist/
pnpm preview       # 预览构建产物，http://localhost:4173
```

开发与预览服务都绑定 `0.0.0.0`，同一局域网的手机可以通过 `http://<电脑内网 IP>:5173` 直接访问。

其他命令：

```bash
pnpm typecheck     # 仅 TypeScript 检查
pnpm test          # Vitest 单元测试（落位算法、索引收敛、数据迁移、灯串坐标）
```

## 已实现功能

| 功能 | 说明 |
|---|---|
| 点亮 / 熄灭灯串 | 点击树体或「轻触点亮」按钮，20 颗灯泡按 800ms 逐点点亮；800ms 内连点会被忽略；状态持久化 |
| 4 套配色 | 经典红绿金 / 冰蓝银 / 香槟暖白 / 极光紫，`data-theme` + CSS 变量整体过渡 400ms，首屏由内联脚本提前恢复主题 |
| 装饰挂件 | 糖果杖、铃铛、星星、礼物盒、冬青叶、雪人 6 种；拒绝采样落在树冠内，可拖动微调（不出树冠），可点选移除，上限 20 个 |
| 照片上传 | 多选 JPG / PNG / WebP，单张 ≤10MB；canvas 压缩到长边 800 / JPEG 0.8，另存 240px 缩略图；解码失败与超限会逐张跳过并提示 |
| 照片挂树 | 树上最多 12 张，第 13 张起只在回顾区出现并给出「还有 N 张」入口；刷新后照片与位置从 IndexedDB 还原 |
| 灯箱与翻页 | 原生 `<dialog>`，支持关闭按钮、点遮罩、Esc；←/→ 键与移动端左右滑动翻页并首尾循环；单张时隐藏箭头；打开时锁定页面滚动 |
| 照片回顾 | 横向卡片流，与灯箱共用同一份数据与索引；删除后索引自动收敛，不停留在已删项 |
| 文案编辑 | 标题 ≤30 字、正文 ≤300 字、署名 ≤20 字；点击编辑，失焦 / Enter 保存（正文 Ctrl/⌘+Enter），Esc 取消；清空自动回退默认 |
| 恢复默认文案 / 重新开始 | 都有二次确认；默认文案为产品确认的 A 版 |
| 本地持久化与降级 | IndexedDB 存全量状态与照片 Blob，localStorage 只镜像 `{ theme, lit }` 防首屏闪变；浏览器禁用存储时自动降级为内存并显示提示条 |
| 响应式与可达性 | 360 / 768 / 1440 三档无横向滚动；移动端控制条吸附底部并适配安全区；交互热区 ≥44px；键盘可操作并有可见焦点；`prefers-reduced-motion` 下关闭逐点动画与飘雪 |

## 数据与隐私

- 照片只在浏览器本地处理，**不会发起任何上传请求**。
- IndexedDB：库名 `christmas`（version 1），`kv` 存文案、主题、灯串、装饰、照片元数据，`photos` 存压缩图与缩略图 Blob。
- localStorage：键 `xmas.prefs.v1`，仅存 `{ theme, lit }`；`index.html` 的内联脚本会在首屏绘制前读取，避免「先默认色再跳色」。
- 限制：单张 10MB、总数 30 张、树上 12 张；写入前用 `navigator.storage.estimate()` 预检（超配额 92% 提前失败），写入失败会回滚本次上传并提示。
- 清除浏览器站点数据、换浏览器或换设备后数据不会跟随。

## 目录结构

```
index.html                 # 唯一 HTML，含首屏主题 bootstrap
src/
  App.tsx                  # 区块编排与响应式栅格
  components/              # 树、控制条、回顾区、灯箱、祝福卡、通用组件
  features/                # 树冠/落位/灯串、照片压缩与校验、装饰 SVG、默认文案、主题元数据
  persistence/             # IndexedDB / 内存适配器、localStorage 镜像、迁移、配额
  store/useTreeStore.ts    # Zustand 单一真源与业务动作
  styles/                  # 主题令牌、全局样式、关键帧
  lib/                     # reduced-motion、滚动锁定、滑动手势、id
  types/                   # 领域类型与所有上限常量
docs/                      # 产品需求与架构文档
```

## 已知限制

- 未做 iOS Safari / Android 真机实测；图片压缩优先 `createImageBitmap`，失败时回退 `<img>` + canvas。
- IndexedDB 配额由浏览器决定，超大照片仍可能触发 `QuotaExceededError`；此时本次上传会整体回滚。
- 不支持 HEIC / GIF / SVG；透明 PNG 会被铺白后转 JPEG。
- 装饰 20 个 + 树上照片 12 张在 360px 宽的小屏上密度较高，属于已确认的上限取舍。
- 拖拽依赖 Pointer Events，极端老浏览器（不支持 `setPointerCapture`）只能点选，不能拖动。
- 无音频、无海报导出、无二维码、无分享卡片、无中英切换（均为产品明确不做的范围）。
- 默认文案之外没有「换一句」入口；B 版文案常量已在 `src/features/copy/defaults.ts` 中预留。
- 仓库内单测覆盖纯逻辑（22 条）；交互验收用 Chromium 浏览器逐项自测通过，未提交 Playwright 用例。
