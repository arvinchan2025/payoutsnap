# PayoutSnap 项目级约定

> 本文件优先级低于用户全局 `~/.claude/CLAUDE.md` 与本轮明确指令。
> 改站前先更新下面的项目参数，不要在全局配置里写死项目值。

## 项目 SEO / 运营参数

```text
站点域名：https://payoutsnap.com
本站主攻词（首页）：fee calculators for online sellers（枢纽页）；
核心工具词 ebay fee calculator 由 /ebay-fee-calculator/ 承载
私有内容路径（noindex）：/404.html（错误页，noindex；本期无账户、无用户私有内容页）
目标语言 / 地区：en-US / United States
渲染方式：Astro 静态构建 → Cloudflare Workers static assets（5 个固定公开页 + 404；
页面数量固定，不做批量 SSG 内容矩阵；不使用 Pages 项目）
每页分享卡：/og/home.png、/og/ebay-fee-calculator.png、/og/about.png、/og/privacy.png、/og/terms.png；文案 = 页面标题 + 一句邀请语
价格或商业模式：免费使用、无账号；变现方式未定（TODO，未确定前不得在页面宣称）
费率核对日：2026-12-07
部署平台：Cloudflare Workers static assets（wrangler.jsonc；不使用 Pages 项目）
```

## 不可回退的工程约束

1. 技术栈固定为 Astro 静态输出 + 原生 TypeScript/JS，不引入 React、Next、UI 框架或组件库。
2. 计算器纯前端运行，不调用后端、不上传销售数据。主站零后端：不写 Worker 接口或
   Pages Functions，不使用 D1 或任何数据库，不读取 Cloudflare 后台分析数据。
   唯一例外是 `workers/www-redirect.js`：仅处理 www → 裸域的 301，不处理站点内容或
   用户数据。`src/lib/reports.ts` 仅是第二期报告功能的注释占位，不得在本期实现或引用。
3. 所有金额在内部使用美元整数分（cents）；展示时才格式化为 `$1,234.56`。
4. 费率只来自 `src/data/ebay-fees-us.ts`。每条费率有 rate（`rule` 内的 `ratePct`）、
   `effectiveDate`、`sourceUrl`。常规费率更新只改这三类字段；首页/About 文案、费率表、
   内页 FAQ 和 `llms.txt` 均从该文件派生；sitemap URL 结构不随费率变化。不要为费率更新改
   `src/lib/calc-ebay.ts` 的计算逻辑。类目结构变化时才重新生成 OG 图。
5. 计算顺序固定：total → FVF → per-order fee → ad fee → feeTotal → payout（扣销售税）
   → netProfit → feeRate。销售税不是卖家收入。
6. FVF 分段累进（tiered）与按金额整体切换（whole）不能混用。运动鞋 ≥ $150 免每单费。
7. Store 类目缺失时回退到非 Store 费率，并在结果卡显示警告。
8. 公开页面必须服务端直出完整正文；当前 5 个固定公开页可静态化，但不得扩成批量页面矩阵。
9. `/llms.txt`、`/robots.txt`、`/sitemap.xml` 必须在静态层直接返回，不得回退 HTML。
    `/sitemap.xml` 由 `@astrojs/sitemap` 生成后经 `scripts/finalize-sitemap.mjs` 固化；
    只允许 `/`、`/ebay-fee-calculator/`、`/about/`、`/privacy/`、`/terms/`，全部带尾斜杠，
    `/404.html` 不入 sitemap。
10. 每个公开页面必须有独立分享图、自指 canonical、完整 OG/Twitter 元数据。
11. 英文品牌名保持 `PayoutSnap`；面向用户的英文文案不得出现中文。
12. 页面 URL 上线后不改；改版必须 301，且一次只改一个变量。
13. 不允许新增 paypal / etsy / grailed / price 页面，除非对应官方费率已完成回源核对。
    URL 结构上线后 14 天内冻结，不改 Title / H1 / URL 结构。
14. 除生产环境 pvuv.ai 访问统计外，不接入其他统计/广告脚本；不读取 Cloudflare 后台
    分析数据，也不用任何统计数据参与页面、计算或内容判断。pvuv.ai 只在 Base.astro
    以 `is:inline` + `import.meta.env.PROD` 注入，参数不得增删。
15. 首页是枢纽页：不放完整费率表、不放 FAQ；核心工具词由 `/ebay-fee-calculator/`
    承载。首页保留 Organization + WebApplication，不添加 FAQPage。完整个人卖家费率表
    位于 `/ebay-fee-calculator/#rate-table`，必须从数据文件派生。
16. 不存在已核实的第三方主页时，结构化数据不得输出 `sameAs` 字段，也不留 TODO 注释。
17. 内页费率表必须包含 11 个非 Store 类目、核对日期与官方来源链接；不得在组件中手写
    费率数字。Heavy equipment 按官方页面的 3%（≤ $15,000）+ 0.5%（超出）两档展示。
18. Coins & paper money 的独立个人卖家费率由 eBay Help Center 单列（13.25% 至
    $7,500，之后 2.35%），不得并回 Most categories；Women's bags & handbags 个人卖家
    为 15%（≤ $2,000）/ 9%（>$2,000）全额切换，Store 为 13% / 7%。
19. 部署固定为 Cloudflare Workers static assets：`wrangler.jsonc` 必须保留
    `assets.directory`、`html_handling: "force-trailing-slash"`、
    `not_found_handling: "404-page"` 与当天 `compatibility_date`；不加 `main` /
    `assets.binding`，不安装 `@astrojs/cloudflare`，不建 Pages 项目。
    Workers 内建尾斜杠跳转是 307，故 `public/_redirects` 对已知路径显式写 301。
    当前 Wrangler 4.171 需要 Node 22.12+；任务书的 `NODE_VERSION=20` 无法同时满足
    `compatibility_date: 2026-12-07`。

## 上线前必须处理（TODO）

- [ ] 任务书第六节被截断，未提供 4 个 eBay 官方算例的完整原文。已按两个指定官方
      来源页还原 6 个官方算例（Seller Center 的 Marco / Val / Chad / Jodie，
      Help Center 的 $400 与 $9,500 例），46 个测试全部通过；拿到原始第六节后
      逐条比对，确认四个目标算例的输入拆分一致。Chad 只断言官方公布的 $21.60
      费用，因为官方未公布税前/税拆分明细。
- [ ] 任务书第八节（About 页要求）被截断。当前 About 页按品牌说明、费率方法、独立性、
      局限性与反馈编写，需与原始第八节逐条对照。
- [x] Privacy 页与隐私 OG 图已更新（2026-12-07）：披露 pvuv.ai，新增收集范围、
      IP/位置、保留期与选择三节，加入不含具体名称的 Cookie 清单、pvuv.ai 隐私政策链接，
      OG 图改为 “Analytics: pvuv.ai · no ad trackers”。未写法律合规或匿名化结论。
- [x] `feedback@payoutsnap.com` 的 Cloudflare Email Routing 转发已配置；页面保留该联系入口。
- [ ] eBay 来源页未逐条给出费率调整的生效日；当前 `effectiveDate` 按任务书给定的
      核对日 2026-12-07 记录。上线前如能取得官方生效日，应逐条替换。
- [ ] 确认商业/变现方式并更新项目参数与 About 页；当前页面只陈述“免费、无广告、
      无联盟链接”这一事实。
- [ ] 重设备任务书只列 3%，但 eBay Seller Center 的完整规则是 3%（≤ $15,000）+
      0.5%（超出）。数据文件、计算器与内页表格已按官方两档实现；上线前确认产品/任务书
      接受这一口径。
- [ ] 内页 `<title>`（58 字符）与 `og:title`/`twitter:title`（56 字符）分别采用任务
      指定的两个不同字符串，因此全站标题差异清单不是严格为空；若要求逐字一致，需要
      决定统一到哪一个字符串。
- [x] 新增 `wrangler.jsonc`（Workers static assets；无 `main`、无 binding）、
      `public/_redirects`（四条 301）以及 `npm run preview` / `npm run deploy`。
      本地 `wrangler dev` 七项检查通过；46 个测试全部通过。
- [x] 创建并部署 Worker `payoutsnap`（当前版本
      `d5d84c95-10bc-46d5-b58c-dd2795a225c6`，`workers_dev: true`）；`payoutsnap.com`
      自定义域名已绑定并返回 200，线上 `verify-seo.mjs` 53/53。workers.dev 在本机
      网络无法解析，但不是生产目标。
- [ ] 在 Cloudflare 后台按 `DEPLOY.md` 连接 Workers Git integration、设置
      `NODE_VERSION=22`（当前 Wrangler 4.171 需要 22.12+，任务书的 20 无法运行当前
      Wrangler 并同时支持 compatibility_date 2026-12-07）、部署 Preview 后再发布
      Production。全部为人工控制台操作；CLI 生产部署已存在。
- [x] `www.payoutsnap.com` 已绑定 `payoutsnap-www` redirect Worker（版本
      `683773e6-dd21-4f50-852c-f5698f8232bd`），保留路径/查询串 301 到裸域；使用独立
      Worker 是因为当前凭据无 Zone Redirect Rule 写权限。若以后改用 Zone Redirect
      Rule，需停用该 Worker 路由，避免重复跳转。Always Use HTTPS 仍待控制台确认。
- [ ] 处理早先工作区误建的 `payoutsnap` Pages 项目：其两个 pending custom domain
      已从 Pages 解绑；项目本身仍未删除，需在确认不再使用后手动删除。不要新建
      Pages 项目，也不要使用 Pages 部署。
- [ ] 按 `DEPLOY.md` 完成 GSC / Bing / pvuv.ai 控制台操作，并从外部邮箱向
      `feedback@payoutsnap.com` 发信确认转发；这些均无法在本环境验证。
- [ ] 使用 `https://payoutsnap.com` 复跑全局 `verify-seo.mjs`（当前本地 Wrangler
      53/53；域名 DNS、证书、301、缓存行为仍需确认）。
- [x] 调整全局验证器为项目配置：首页 Organization + WebApplication/SoftwareApplication、
      禁止 FAQPage/费率表、H1 不含核心词；内页 WebApplication + FAQPage、FAQ ≥ 6、
      费率表 id/核对日期/官方来源、H1 含核心词；并检查内链目标与 “on the homepage”
      锚文本。本地 preview 53/53，73 个内链 0 坏链。
- [x] 内页费率表扩展为 11 个非 Store 类目（含 7 个特殊类目）、核对日期与官方来源；
      6 条 FAQ 与 JSON-LD 逐条一致；内页 Title 为 2026 版，H1、URL、canonical、OG 图
      保持不变。

## 验证命令

```bash
npm run test          # vitest
npx astro check       # 类型检查
npm run build         # 生产构建
npm run preview       # build + wrangler dev，http://127.0.0.1:8787
npx wrangler dev      # 需要 Node 22.12+
npm run deploy        # build + wrangler deploy（人工确认后）
node scripts/visual-check.mjs   # 需要 Wrangler preview + 本机 Chrome

node ~/.claude/scripts/verify-seo.mjs http://127.0.0.1:8787 \
  http://127.0.0.1:8787/ebay-fee-calculator/ http://127.0.0.1:8787/about/ \
  http://127.0.0.1:8787/privacy/ http://127.0.0.1:8787/terms/ \
  --core http://127.0.0.1:8787/ebay-fee-calculator/ --source .
```

Git Bash 会把 `/about/` 当成 Windows 路径；给 verifier 传完整同源 URL，或使用
`MSYS_NO_PATHCONV=1` 并注意脚本路径也会被转换。
