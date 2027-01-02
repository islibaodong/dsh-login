# 发布手册：插件市场收录 + npm 发布

> 实战沉淀于 2026-08-21 ~ 08-27 的首次发布（PR [awesome-dsh-plugin#2555](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/2555) + npm `@islibaodong/dsh-login@0.1.0`）。
> 后续再发新插件、或更新本插件时照此清单走，可避开我们踩过的每一个坑。

---

## 一、发布到插件市场（awesome-dsh-plugin）

### 硬性要求（CI 自动查）

| 要求 | 我们的解法 | 坑点 |
|---|---|---|
| `package.json` 声明 `dsh.bundle.patch` | 已声明，指向 `./cordis.patch.yml` | **最常见的被拒原因**：只声明 `dsh.client` 不可安装。dsh.client 仅带浏览器 UI 时才需要 |
| 仓库 ≥1 天且 ≥10 commits | 天然满足 | 建好后先把功能做完再提 PR |
| repo 加 `dsh-plugin` topic | `gh repo edit --add-topic dsh-plugin` | 忘加会卡在评审 |
| 描述只说功能、必须与代码一致 | en/zh 描述逐句对照过源码 | **夸大是 otherwise-good 插件被打回的第一原因**；描述含 `: （冒号+空格）必须加引号，否则 YAML 解析炸 |
| 分类贴合实际功能 | `security`（与 dsh-auth-gateway 同类但差异化：我们是多用户+会话隔离，它是单用户+TOTP） | 分类不准不会被拒，维护者直接改 |
| 一个 PR ≤3 条 | 我们只有 1 条 | 多插件要拆 PR |

### 流程（照抄可用）

```bash
# 1. fork awesome-dsh-plugin/awesome-dsh-plugin 并 clone
gh repo fork awesome-dsh-plugin/awesome-dsh-plugin --clone=false
git clone https://github.com/<you>/awesome-dsh-plugin.git && cd awesome-dsh-plugin
git remote add upstream https://github.com/awesome-dsh-plugin/awesome-dsh-plugin.git

# 2. ⚠️ 先 fetch 最新的 upstream/main，从它切分支（见下方坑 1）
git fetch upstream main --unshallow   # 浅克隆必须补全历史，否则 fetch 会抖
git checkout -B add-<plugin> upstream/main

# 3. 写条目文件：data/plugins/<owner>__<repo>.yml
cat > data/plugins/islibaodong__dsh-login.yml <<'EOF'
url: https://github.com/islibaodong/dsh-login
name: islibaodong/dsh-login
category: security
description:
  en: 'Multi-user login gateway for the DSH web UI: the first visit creates the admin account, admins add and manage users in the GUI settings panel, ordinary users see only their own conversations, and unauthenticated visitors are redirected to /login.'
  zh: '为 DSH Web 界面提供多用户登录网关：首次访问创建管理员账户，管理员在 GUI 设置面板中添加和管理用户，普通用户只能看到自己的会话，未登录访问重定向到 /login。'
EOF

# 4. 截图：不要动市场的 data/screenshots.json（见坑 2）！
#    在插件自己仓库根放 screenshots.json（相对路径）：
#    ["images/login.png", "images/users.png"]

# 5. 重新生成两个 README（README 是生成物，禁止手编）
npm ci && node scripts/generate-readme.mjs

# 6. 本地预演 CI（四项全过再推）
node scripts/generate-readme.mjs --check          # README 同步
npx awesome-lint README.md                        # 注意：Windows 绝对路径会误报
                                                  # "Invalid GitHub repo URL"（盘符冒号
                                                  # 被当 URL scheme），用相对路径跑
SKIP_PUBLISH_CHECKS=1 node scripts/build-site.mjs # 站点构建 + 截图校验
GITHUB_TOKEN=$(gh auth token) node scripts/check-submission.mjs --base upstream/main
                                                  # Windows 下此脚本路径比较 bug（正/反斜杠），
                                                  # 用 --only-list 文件绕过

# 7. 提交推送开 PR（一个 PR 的 diff 应该只有：yml + 2 个 README）
git add -A && git commit -m "Add <owner>/<repo>"
git push -u origin add-<plugin>
gh pr create --repo awesome-dsh-plugin/awesome-dsh-plugin --base main \
  --head <you>:add-<plugin> --title "Add <owner>/<repo>" --body-file pr-body.md
```

### 踩过的坑（按痛的程度排序）

1. **分支基底污染**：我们从 main 拉分支时恰逢 main 短暂带过一批后来被 revert 的
   site/ 广告位实验代码，PR 于是带着 `site/assets/ads.txt` 等文件 → 触发
   `Repository config guard` 失败，维护者挂起 PR。**解法**：永远从最新
   `upstream/main` 重建分支（`git checkout -B <branch> upstream/main`），
   只把自己的文件带回来。**不要用 GitHub 的 Sync fork 按钮**（merge 进来会把
   已撤销的改动留在分支上）。修复后 force-push，PR 自动更新。

2. **共享文件冲突**：`data/screenshots.json` 所有投稿人共用且无排序，108 个
   PR 在抢同一处，先合的让其余全部 rebase。**现行做法**（维护者 2026-08-26 起）：
   截图在插件自己仓库根目录放 `screenshots.json`（相对路径数组），
   好处是换图只需 push 自己仓库、不再提 PR。market 端的旧机制仍兼容但别再用。

3. **市场搜不到 ≠ 需要发 Release/tag**：CI 通过（绿色 ✅）只是合并的**前置条件**，
   合并由维护者人工评审（会实际读源码核对描述的每一句）。收录列表
   （= 市场可搜索）完全取决于 PR 是否合并。tag/Release/tarball 只是可选的
   安装体验加分项，仅当仓库无法源码安装时才必须。

4. **网络抖动**：GitHub API（TLS EOF）和 npm registry 都会间歇抖，
   所有 gh/curl/pnpm 操作包一层重试循环。

5. **维护者反馈很快且具体**：会以 PR 评论给出精确改法（我们遇到两次：分支重建、
   截图机制变更）。照做 → force-push → 评论里 ping 他（他会 first review）。

---

## 二、npm 发布（可选，但推荐）

> 好处：市场自动显示下载量排序；安装免 allowBuilds 构建授权。
> 收录与 npm **无关**——不发 npm 照样能被收录，GitHub 安装照常。

### 一次性准备

1. **`package.json` 必须有 `repository` 字段回指本仓库**——市场 probe-npm 靠它自动
   建立 GitHub↔npm 映射；没有它两者不关联。
   ```json
   "repository": { "type": "git", "url": "git+https://github.com/islibaodong/dsh-login.git" }
   ```
2. **`files` 白名单**（不带就整个仓库进包）：
   ```json
   "files": ["src", "dist", "cordis.patch.yml", "screenshots.json", "LICENSE", "README.md", "README.zh.md"]
   ```
3. 预构建产物必须已提交：`dist/index.js`（含 `.map`）和 `dist/client.js` 都是生成物且提交进 git
   （`npm run build` 生成，`prepack` 会跑 `npm run build && npm run assert:release`），因此从
   npm 安装插件时**不需要 allowBuilds 构建授权**。

### 当前发布通道：staged publishing（2026-12-31 实测，npm 11.19.1）

本仓库长期配置的 `NPM_ACCESS_TOKENS` 是 **stage-only** granular token。它可以提交待发布版本，
但**不能直接发布，也不能代替维护者完成 2FA 批准**。不要打印 token、提交 `.env` 或临时 npmrc；
认证配置只放在仓库外的临时文件，并在 `finally` 中删除。

1. 用 Node 24.22.3 先完成本地验证与 `git diff --exit-code -- dist/`；推送源码和 tag，等待
   GitHub Actions 全绿。必须先过 CI，再提交发布（见下方第 6 条）。
2. 用临时 npmrc 认证并确认账号：
   `npm whoami --registry=https://registry.npmjs.org`。
3. 先查同版本是否已在队列：
   `npm stage list @islibaodong/dsh-login --json --registry=https://registry.npmjs.org/`。
   已有同版本 stage 时不要重复提交（会返回 `E409`），继续核对包并送审即可。
4. 尚未暂存时提交：
   `npm stage publish --access public --tag latest --registry=https://registry.npmjs.org/`。
   `prepack` 会运行构建和 release 校验。记录 stage id，并核对响应中的 `version`、`tag`、
   `access` 和 `status: staged`。
5. 核对真正待批准的包：
   `npm stage view <stage-id> --json --registry=https://registry.npmjs.org/` 与
   `npm stage download <stage-id> --registry=https://registry.npmjs.org/`；检查打包内容与源码树，
   比对下载 tarball 的 SHA-1 / integrity。之后审阅的必须是官方队列里的 tarball，而不是本地
   另行打包的近似产物。
6. **由有维护权限且能完成账号 2FA 的人批准**：在 npmjs.com → Staged Packages 批准，或在
   交互终端执行 `npm stage approve <stage-id> --registry=https://registry.npmjs.org/` 并完成
    npm 的 2FA 提示。仅凭 stage-only token 会得到 `E404`（2026-12-31、2027-01-01 实测；
    2027-01-02 对 `0.3.38` 重试结果相同），stage 保持 `staged`。不要绕过 2FA，也不要在
    批准前声称已经发布。
7. 批准后按下方坑点 8 轮询**官方** packument 和 tarball（预算 8–10 分钟），确认 `latest`
   与对应 tarball 均可读后再宣布可从 npm 安装。GitHub Release 仍引用同一 commit / tag 的
   绿色 CI。

**2027-01-02 当前状态：** `0.3.38` 的官方公开 `latest` stage 为
`d75bebad-9a7b-45a6-bb3f-1a2b7444bb72`（创建于 `2027-01-02T04:21:45.813Z`，SHA-1
`75c8617ba99c2798bcc5a8238cb4a2835a363895`），校验后状态为 `staged`，仍待维护者 2FA 批准。
已下载该 stage 的 373,816 字节 tarball，SHA-1 相同，解包的 42 个文件与 release commit
`a268e68` 逐字节一致；其 GitHub Actions run `53247414129` 的两个 Node 24 任务全过。
2027-01-02 用现有 stage-only token 重试批准返回 `E404`，stage 仍为 `staged`，官方 `latest`
还是 `0.3.35`。旧的 `0.3.37` stage `20abde1d-3321-4f63-972c-8e28fa8b0593` 也仍在队列；
应批准的是 `0.3.38`。当前记录以 README 与
[`adapt-dsh-0.4.1-alpha.2.md`](adapt-dsh-0.4.1-alpha.2.md) §6 为准。暂存 tarball 封存于
`a268e68`，不含之后补充的发布状态文字。

### 直接发布（历史流程；当前 stage-only token 会报 `E403 E_STAGE_REQUIRED`）

```bash
npm pack --dry-run        # 先看包内容（只看 files 白名单内容，不能出现 node_modules / tests / .env）
npm publish --access public --registry=https://registry.npmjs.org
```

### 坑点

1. **默认 registry 是镜像**：本机 npm 默认指向 npmmirror.com，镜像不能登录/发布。
   一切命令显式加 `--registry=https://registry.npmjs.org`。

2. **2FA / 403 Forbidden（历史 bypass-2FA token 流程）**：本仓库当前长期 token 是 stage-only，
   应走上面的 staged publishing 并由维护者完成 2FA；不要把本节当成绕过批准的方法。
   旧的 bypass-2FA granular token 账户开启 2FA 时，直接 `publish` 会报
   `Two-factor authentication or granular access token with bypass 2fa enabled`。
   - `--otp=<6位码>` 只对验证器 App 的 TOTP 有效（注意是 **6 位**，不是 8 位恢复码）
   - 没有验证器 App 时走 **granular access token**：
     npmjs.com → Settings → Access Tokens → Granular Access Token：
     Read and write + 勾 `@islibaodong` scope + **启用 bypass 2FA**。
     然后临时 npmrc 发布（临时文件用完即删；token 是否撤销见下方修订说明）：
     ```bash
     cat > .npmrc.publish <<EOF
     //registry.npmjs.org/:_authToken=npm_xxx
     EOF
     npm publish --access public --registry=https://registry.npmjs.org --userconfig .npmrc.publish
     rm .npmrc.publish
     ```
      > **2026-12 起修订（覆盖上面"用完 Revoke token"的旧做法）：**
      > 本仓库 `.env`（已 gitignore）中的 `NPM_ACCESS_TOKENS` 是**定时自动发布巡检长期使用的持久 token**，
      > **发布后千万不要在 npm 网页端 Revoke 它**，否则后续定时任务自动发布会 401/403。
      > 用完即删的是**临时 `.npmrc` 文件**（放在 `$env:TEMP` 下、仓库目录之外，`finally` 里删除），
      > token 本身只在内存与临时文件里短暂存在，**永不打印到 stdout/日志、永不写进 git 跟踪文件**。
   - 环境变量方式 `NPM_CONFIG_//registry.../:_authToken` 在 bash 里非法（变量名带斜杠），
     必须走 npmrc 文件。

3. **scope 包必须 `--access public`**（`@islibaodong/dsh-login` 默认会按私有包计费拒绝）。

4. 发布后无需通知市场：probe-npm 从 registry 自动采集，**yml 里手写 `npm:` 字段
   会被校验拒收**。

5. **`--userconfig` 会覆盖掉用户级 `.npmrc` 的全部配置（含 `cache`）**（2026-12-26 实测）：
   本机用户 `.npmrc` 配置了 `cache=E:\dev-cache\npm-cache`，一旦传 `--userconfig <临时文件>`，
   npm 只读该临时文件，缓存回退到默认目录（可能报缓存权限错误或重新拉元数据）。临时 npmrc 应写全：
   ```ini
   registry=https://registry.npmjs.org/
   cache=E:\dev-cache\npm-cache
   //registry.npmjs.org/:_authToken=${NPM_ACCESS_TOKENS}
   ```
   （`cache` 路径按本机实际 npm 缓存目录填写。）

6. **必须先等 CI 绿再提交发布；不要指望事后补救同版本**（2026-12-26 `0.3.33` 教训）：
   `0.3.33` 在 CI 结果出来前就执行了 `npm publish`，随后 CI 的 `git diff --exit-code -- dist/`
   失败（见下条）。npm 版本号不可覆盖，只能升 `0.3.34` 修复并 deprecate 旧版。正确顺序固定为：
   `本地全套测试/build/assert:release` → `commit + push master + push tag vX.Y.Z` →
   `gh run list / gh run watch` 确认 CI 全绿 → `npm stage publish` → 维护者 2FA 批准 →
   轮询确认官方 registry 可读 → 创建 GitHub Release（引用绿 CI 链接）。

7. **`tsconfig.json` `paths` 会让 esbuild 在本地与 CI 打出不同的 `dist/`**（2026-12-26 实测根因）：
   本仓库 `tsconfig.json` 用 `paths` 把 `@deepseek-ai/*` 指到 `E:/code/deepseek-harness` 仅供类型检查；
   但 esbuild 默认读取 `tsconfig.json` 并把 `paths` 用于**运行时模块解析**——在存在该 checkout 的
   机器上会把 `@deepseek-ai/*` 从 checkout 源码打进 `dist/index.js` 并写入 checkout 绝对路径的
   sourcemap `sources`，而 CI 上没有 `E:/code/deepseek-harness`，于是 `dist/` 不一致。
   - 修复：`scripts/build-host.mjs` 传 `tsconfigRaw`（去掉 `paths`）；
     `scripts/assert-release-lib.mjs` 校验 `dist/index.js.map` 的 `sources` 全部在仓库 `src/` 内
     （拒绝盘符/UNC 绝对路径与越出仓库的 `../`）；
     跨机验证：`npm run build` 后确认连续两次构建字节一致，且 `git diff --exit-code -- dist/` 为 0。

8. **npm registry 异步处理，`+ pkg@ver` 与立刻 `npm view` 都不可信**（2026-12-26 实测）：
   - `npm publish` 退出码 0 并打印 `+ @islibaodong/dsh-login@0.3.33` 只代表上传请求被受理，
     **不代表包文档已经可读**：实测发布成功后立即 `npm view` 连续约 **5 分钟**返回 `404 Not Found`
     （或查到旧版），官方 `https://registry.npmjs.org/@islibaodong%2fdsh-login` 的
     `dist-tags.latest` / `time` 和 tarball CDN 也是约 5 分钟后才同步完成。
   - 发布后写轮询循环（预算 **8–10 分钟**），每 15–20s 拉一次**官方** packument（带
     `Cache-Control: no-cache`，不要用 npmmirror 镜像判断）：确认 `dist-tags.latest === '<版本号>'`
     且对应 `dist.tarball` URL HEAD/GET 返回 `200`，再宣布发布完成。不要只盯 `npm view` 单次失败重发。

9. **bypass-2FA token 的弃用公告与 `npm deprecate` 权限**（历史实测；已被 2026-12-31 的 stage-only 实测更新）：
   - 2026-12-31 当前长期 `NPM_ACCESS_TOKENS` 是 stage-only：直接 `publish` 返回
     `E403 E_STAGE_REQUIRED`，必须使用上面的 `npm stage publish` 并由维护者批准。
   - 旧的 `bypass 2FA` granular token 直接 `npm publish` 曾成功，但 npm 会输出弃用提醒。
   - `npm deprecate` 走的是另一条写接口，bypass-2FA token 若未开放该接口权限可能返回 `403`。
     对 supersede 的旧版本（如 `0.3.33`）**尝试一次** deprecate（同样用 `$env:TEMP` 临时 npmrc，
     `finally` 删除）：成功最好；若 403 则如实记录"deprecate 因权限被拒"，**不影响已成功的 `publish`**，
     并在 README 兼容表里明确标注旧版不要用。

---

## 三、发新版本（更新流程）

- **代码更新**：commit + push 即可；npm 用户要发新版本：bump version → 按当前 staged publishing 流程发布。
  GitHub 安装用户跑 `dsh plugin --profile web update` 才会拉新 commit。
- **换截图**：只改本仓库 `screenshots.json` / `images/`，push 即可，无需市场 PR。
- **改市场描述/分类**：改自己那条 `data/plugins/<slug>.yml` → 重新生成 README → PR。
  **绝不动别的条目**（gate 会列出 PR 修改的每个既有条目）。

---

## 四、相关的其它坑（harness 兼容）

- **harness 升级可能静默破坏插件**：0.1.0-rc.8 → 0.1.1-rc.1 时，
  `applyIndexTaps`（旧 API）语义变化导致登录后
  `window.__ModuleLoader__ bootstrap facade is missing`。
  gateway 已改为优先 `renderIndex`、回退 `applyIndexTaps`（commit c043090）。
- **本机 harness 以 src/tsx 模式直跑**（`node --import tsx/esm apps/cli/src/bin.ts`）：
  git pull 后重启立即生效，**lib/ 构建产物可能滞后**——vitest 须把 webserver/
  frontend-static 别名到 checkout 的 src（见 vitest.config.ts），否则测试跑的是旧 lib。
- **peerDependencies 与预发布版本**：`>=0.1.0` 这类范围**静默排除一切 prerelease**
  （node-semver 规则：预发布版本只能被同 major.minor.patch 元组且带 prerelease 标签的
  比较符匹配）。harness 实际以 0.1.0-rc.x / 0.1.1-rc.1 发布，须写成显式分支：
  `">=0.1.0-rc.1 <0.1.1 || >=0.1.1-rc.0 <0.2.0-0"`（commit 1941096）。
