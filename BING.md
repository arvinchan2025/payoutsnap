# BING.md — Bing Webmaster Tools 提交与复查

本文件是人工操作清单；IndexNow 的自动提交按钮仍然关闭。

## 1. 从 Google Search Console 导入（推荐入口）

1. 登录 https://www.bing.com/webmasters/
2. 进入 **My Sites**，选择 **Import from Google Search Console**（也显示为
   **Import your sites from GSC**）。
3. 授权 Bing 读取 Google Search Console；选择 `payoutsnap.com` 并导入。
4. 导入后检查站点是否已自动验证；GSC 的 sitemap 通常会一并带入，但仍按下节确认。
5. 不要为了“自动化”开启 Cloudflare Crawler Hints 或 Bing 的自动 IndexNow 提交；
   本项目使用 `npm run indexnow` 手动提交。

官方导入说明：
https://blogs.bing.com/webmaster/september-2019/Import-sites-from-Search-Console-to-Bing-Webmaster-Tools

如果导入入口不可用，改用 **Add site** 手动验证并提交。

## 2. 提交 sitemap

1. Bing Webmaster Tools → 选择 `payoutsnap.com` → **Sitemaps**。
2. 提交：`https://payoutsnap.com/sitemap.xml`
3. 确认状态为成功/已发现，且 URL 数为 5；不要提交 `/404.html`。
4. 可同时确认 `https://payoutsnap.com/robots.txt` 包含
   `Sitemap: https://payoutsnap.com/sitemap.xml`。

## 3. URL 检查与请求收录

在 **URL Inspection** 中依次检查：

1. `https://payoutsnap.com/`
2. `https://payoutsnap.com/ebay-fee-calculator/`

每个 URL：

- 先看 index status、last crawl 与 canonical。
- 若显示 **We cannot connect to this URL's DNS** / “无法连接到此 URL 的 DNS”：
  1. 先点 **Live URL**，让 Bing 实际抓取一次；
  2. 如果 Live URL 能正常渲染，再在 Live URL 面板点 **Request Indexing**；
  3. 不要反复连续提交；等待 Bing 的 DNS 缓存/抓取队列更新。
- 若 Live URL 也失败，先检查站点的 DNS、Cloudflare 证书和 `robots.txt`；
  仍失败再走 Bing 的 Support → 提交 DNS/crawl 支持请求。

Live URL 是诊断/验证步骤，不能替代 Request Indexing。

## 4. IndexNow 手动提交

```bash
npm run indexnow
```

脚本会向 `https://api.indexnow.org/indexnow` 提交：

```text
https://payoutsnap.com/
https://payoutsnap.com/ebay-fee-calculator/
https://payoutsnap.com/about/
https://payoutsnap.com/privacy/
https://payoutsnap.com/terms/
```

提交前确认 key 文件可访问：

```bash
curl -I https://payoutsnap.com/2c432310f277e128a628c8ad1fcd74b1.txt
```

应返回 200 和 `Content-Type: text/plain`。脚本会打印实际 HTTP 状态码和响应体；
非 2xx 会以非零状态退出。

## 5. 一周后复查

在 Bing 搜索框执行：

```text
site:payoutsnap.com
```

复查：

- 首页与 `/ebay-fee-calculator/` 是否已被收录；
- sitemap 是否仍为成功状态；
- URL Inspection 的 last crawl 是否更新；
- 是否出现 DNS、robots、canonical 或重复内容错误。

不要用 `site:` 结果数量推断排名或流量；它只用于发现索引覆盖问题。
