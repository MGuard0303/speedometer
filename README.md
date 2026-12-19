# Speedometer

## English

**Live site** · [speedometer.mulixuan0303.workers.dev](https://speedometer.mulixuan0303.workers.dev/)

A mobile web speedometer built with TypeScript, Vite and the browser
[Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API).
The shipped app needs no server-side code or external map service.

The phone layout uses a central speed dial with large white digits, a yellow
pointer and red upper ticks. The scale expands as the trip peak increases.
The dial has no road speed limit data.
Short phone landscape screens place controls beside the gauge. Larger
screens keep the same 460 px maximum width with no desktop dashboard.

### Run locally

Use Node.js 22.x (22.13 or later) or 24+ and pnpm 11.25.0. In PowerShell, run

```powershell
Set-Location 'C:\Projects\speedometer'
pnpm install --frozen-lockfile
pnpm dev
```

Open the loopback URL printed by Vite on the same computer. To check a
production build, run `pnpm build` followed by `pnpm preview`.

### Deploy to Cloudflare Workers

This project uses [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/).
The root `wrangler.jsonc` serves only `dist/`. The browser handles location
and trip calculations. No server script, API keys or database are required.

For [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/),
use the directory containing `package.json` and `wrangler.jsonc` as the
project root. Keep the Worker name in sync with `wrangler.jsonc`.

| Setting | Value |
| --- | --- |
| Worker name | `speedometer` |
| Build command | `pnpm build` |
| Deploy command | `npx wrangler deploy` |
| Build variable | `NODE_VERSION=24` |
| Package manager | `pnpm@11.25.0` from `package.json` |

To check the deployment locally without publishing, run these commands
from the project root after installing dependencies.

```powershell
pnpm build
pnpm dlx wrangler@4 deploy --dry-run
```

The deploy command in the table publishes the site. After deployment,
open the HTTPS URL directly on a phone and tap **Start tracking**.
If you customize response headers, keep [geolocation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/geolocation)
available to the same origin. The default policy allows this.

### Try it on a phone

1. Run `pnpm build` and serve the contents of `dist/` from a static HTTPS
   host with a certificate the phone trusts. Relative assets support a
   subdirectory. Only the built files are needed.
2. Open that HTTPS address in the phone browser. A plain HTTP address on a
   different computer's LAN IP generally cannot use location. Localhost on
   a phone points to that phone. See [MDN on secure contexts](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts).
3. Tap **Start tracking**, allow precise location and keep the page visible.
   **Live** indicates a device speed. **Estimated** indicates a calculation
   from position changes. Tap **mph** or **km/h** to change units.
4. Use **Pause** and **Resume** to interrupt a trip. Switching apps also
   pauses tracking. The circular arrow resets the trip and asks for
   confirmation once there is data.

### Reading the instrument

- The page requests accurate, uncached locations with
  [watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition).
  If blocked, enable location for the site and the browser in system settings.
  On a weak signal, try a clear outdoor location. We reject positions with
  reported horizontal uncertainty over 50 m.
- A valid [device speed](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/speed)
  is in m/s. Zero is valid. If speed is missing, the app compares points
  1–10 seconds apart using great-circle distance. Displacements smaller than
  the larger accuracy radius or 1 m are treated as noise. Short movements
  may be missed and estimates may lag or fluctuate.
- Distance integrates consecutive device speeds or sums filtered position
  changes. Duration starts at the first accepted fix of each tracking period
  and includes temporary signal loss. A dash indicates no current speed.
  A fix expires after 10 seconds. Pauses and long gaps break continuity.
  The accuracy shown below the controls describes horizontal position.
- Location samples are processed in page memory. The app does not send
  coordinates to a server or save a trip. Reloading or leaving clears it.
  Browser and operating system location services have their own settings.

### Checks and release notes

Run `pnpm typecheck`, `pnpm test` and `pnpm build`. Tests cover measurement,
unit conversion, permission and watch handling, timing and stale data.
For a real-device check, verify a stationary reading, walk in an open area,
rotate the phone, pause, move and resume. Confirm the pause adds no distance
and that a fresh page asks for no location until tracking starts.

**0.2.0** replaces the wide layout and mountain background with a phone-only
instrument panel, locally drawn digits and a compact trip summary.
The unit selector is in the header. Tap the information line below the
controls for help.

**0.1.0** introduces a responsive gauge, device and estimated speed, metric
and imperial units, trip distance, duration, top speed and privacy controls.

---

## 中文

**在线访问** · [speedometer.mulixuan0303.workers.dev](https://speedometer.mulixuan0303.workers.dev/)

这是一个使用 TypeScript、Vite 和浏览器
[Geolocation API](https://developer.mozilla.org/zh-CN/docs/Web/API/Geolocation_API)
开发的手机测速网页。运行时无需后端程序或第三方地图服务。

手机界面以中央速度表为主，搭配白色大号数字、黄色指针和红色高段刻度。
量程会随行程最高速度扩大。表盘不提供道路限速信息。手机横屏且高度较小时，
控件与仪表并排。大屏沿用宽度上限为 460 像素的手机布局，不设桌面版仪表盘。

### 本机运行

使用 Node.js 22.x（至少 22.13）或 24 及更新版本，并安装 pnpm 11.25.0。
在 PowerShell 中运行以下命令。

```powershell
Set-Location 'C:\Projects\speedometer'
pnpm install --frozen-lockfile
pnpm dev
```

在同一台电脑上打开 Vite 输出的回环地址。如需检查生产构建，
先运行 `pnpm build`，再运行 `pnpm preview`。

### 部署到 Cloudflare Workers

本项目使用 [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)。
根目录的 `wrangler.jsonc` 仅指定发布 `dist/` 中的静态文件。定位与行程计算均由
浏览器完成，无需服务端脚本、API 密钥或数据库。

使用 [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) 时，
将包含 `package.json` 和 `wrangler.jsonc` 的目录设为项目根目录。
Worker 名称需与 `wrangler.jsonc` 中的名称一致。

| 配置项 | 设置值 |
| --- | --- |
| Worker 名称 | `speedometer` |
| 构建命令 | `pnpm build` |
| 部署命令 | `npx wrangler deploy` |
| 构建环境变量 | `NODE_VERSION=24` |
| 包管理器 | 由 `package.json` 指定的 `pnpm@11.25.0` |

安装依赖后，可在项目根目录执行以下命令进行本地预检。预检不会发布网站。

```powershell
pnpm build
pnpm dlx wrangler@4 deploy --dry-run
```

表格中的部署命令会正式发布网站。发布后，用手机浏览器直接打开 HTTPS 地址，
点击 **Start tracking** 并允许定位。若自定义响应头，请保留同源页面的
[定位权限](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/geolocation)。
默认策略已经允许同源页面请求定位。

### 在手机上试用

1. 执行 `pnpm build`，将 `dist/` 中的内容放到使用手机信任证书的 HTTPS 静态站点。
   资源采用相对路径，支持子目录部署。只需要构建产物。
2. 用手机浏览器打开该 HTTPS 地址。通过另一台电脑的局域网 IP 直接访问普通
   HTTP 页面通常无法使用定位。手机上的 localhost 指向手机自身。
   详见 [MDN 安全上下文说明](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)。
3. 点击 **Start tracking**，允许精确定位，并保持页面可见。**Live** 表示读取
   设备速度，**Estimated** 表示根据位置变化估算。点击 **mph** 或 **km/h** 切换单位。
4. 用 **Pause** 暂停，用 **Resume** 继续。切换到其他应用也会暂停定位。
   点击环形箭头可重置行程。已有行程数据时会先请求确认。

### 读数与限制

- 页面通过 [watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition)
  请求高精度、不使用缓存的定位。若授权被拒，请检查站点和系统中的浏览器定位权限。
  信号弱时可移至室外开阔处。水平定位误差半径超过 50 米的定位点将被过滤。
- [设备速度](https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/speed)
  的单位为米每秒。零是有效速度。设备缺少速度时，根据间隔 1 至 10 秒的定位点
  计算球面距离并估速。小于两个定位误差半径中较大值或小于 1 米的位移会被视为噪声。
  短距离移动可能被忽略，估算速度可能存在延迟或波动。
- 里程根据相邻设备速度进行积分，或累加过滤后的定位点位移。每次开始或继续后，
  从首个有效定位点起计时。暂时失去信号期间仍会计时。横线表示暂无速度读数。
  定位点超过 10 秒后过期。暂停和长时间断点之间不累计里程。按钮下方显示的是
  水平位置的精度。
- 定位点只在当前页面内存中处理。网页不向服务器发送坐标，也不保存行程。
  刷新或离开页面会清空行程。浏览器和操作系统的定位服务各有独立设置。

### 检查与版本说明

运行 `pnpm typecheck`、`pnpm test` 和 `pnpm build`。测试覆盖测量、单位换算、
权限与监听管理、计时和过期数据。真机检查时，可在开阔处先静止后步行，旋转屏幕，
暂停后移动一段距离再继续。确认暂停期间没有累计里程，重新加载后在点击开始前
没有请求定位。

**0.2.0** 移除宽屏布局和山景背景，采用手机专用仪表盘、原创本地数字字形
和紧凑的行程数据栏。单位切换移至顶部。点击操作按钮下方的信息行可查看帮助。

**0.1.0** 提供响应式仪表盘、设备测速和位置估速、公英制切换、行程里程、用时、
最高速度和定位隐私控制。
