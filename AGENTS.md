# Project Maintenance Instructions

## English

- Maintain Speedometer in `C:\Projects\speedometer`. The current version is
  `0.2.0`. Keep this file, `package.json` and the release notes in
  `README.md` in sync. Vite reads the version for the information dialog
  from `package.json`.
- Use English filenames, code, comments, interface text and configuration.
  Write complete Markdown documentation in English first and Chinese second.
  Use TypeScript for application logic. Document important functions and
  unusual browser behavior with concise English comments.
- Keep the application phone-only and client-side. Process location fixes
  and trip totals in the current page's memory. Do not log coordinates,
  upload them, add analytics or persist journeys in browser storage, cookies
  or a service worker. Ask before changing the privacy model.
- Use the browser Geolocation API in a secure context. Start a single
  high-accuracy `watchPosition` only after the user starts or resumes
  tracking. Handle permission denial, unsupported browsers, insecure origins,
  weak accuracy, timeouts and temporary loss of position with actionable text.
- Use `clearWatch` on pause, reset, permission denial and page exit. Pause on
  document hide. Require manual resumption after returning and ignore callbacks
  from previous watches. On navigation, reload and back-forward cache restore,
  start with an empty trip, km/h and no active watch.
- Use metres, seconds and m/s internally, with timestamps and elapsed time
  in milliseconds. Prefer finite, nonnegative `coords.speed`, including zero.
  If speed is unavailable, estimate it from fresh, ordered fixes and label
  the estimate. Respect accuracy thresholds and reject stale fixes and jumps.
  Clear stale speed promptly. A brief position error may retain a fresh
  baseline until it expires. Do not add distance across pauses or long gaps.
- Switch between km/h and mph at display time. Preserve the same trip across
  unit changes, viewport changes and rotation. Keep the live number, scale,
  marker, distance and top speed consistent. Distinguish waiting for a
  reading from a measured zero.
- Design only for phones. Use the same centred layout up to 460 CSS pixels
  wide on larger displays. Only short, touch-enabled phone layouts may put
  the dial and controls side by side in landscape. Do not add desktop layouts.
- Keep the graphite dial, white numerals, yellow pointer and primary action,
  and red upper ticks. Serve both digit fonts locally and use system fonts
  for text. Keep the active unit under the speed and use the trip peak to
  expand the scale. Never show a stale pointer.
- Check phones from 320 CSS pixels wide and short landscape viewports.
  Keep touch targets at least 44 × 44 CSS pixels, respect safe areas and
  reduced motion, and support keyboard operation and accessible status text.
- Keep position filtering and measurements in `src/lib/measurement.ts`,
  location and timer lifecycle in `src/lib/trip.ts`, formatting and the
  dial in `src/lib/units.ts` and `src/lib/gauge.ts`, and DOM interactions in
  `src/main.ts`. Put regression tests in `tests/`.
- Use Node.js 22.x (22.13 or later) or 24+ with pnpm 11.25.0. Run `pnpm typecheck`,
  `pnpm test` and `pnpm build`. Inspect the app with `pnpm dev` or
  `pnpm preview`. Use loopback for same-device development and trusted HTTPS
  for phones reaching another computer. Do not publish without a request.
- Report only checks actually performed. Distinguish unit tests, browser
  emulation and outdoor measurements on a physical device. Avoid claims
  about real-world precision based on simulated data.
- Inspect files directly. Only perform Git operations that the user has
  explicitly requested. Respect third-party licenses.
- Use direct Chinese phrasing and avoid the two constructions listed in the
  Chinese section.

---

## 中文

- Speedometer 的项目目录为 `C:\Projects\speedometer`。当前版本为 `0.2.0`。
  保持本文件、`package.json` 和 `README.md` 的版本说明一致。
  Vite 从 `package.json` 读取信息窗口中显示的版本号。
- 文件名、代码、注释、界面文字和配置均使用英文。Markdown 文档提供完整的
  中英文版本，英文在前，中文在后。应用逻辑使用 TypeScript。为重要函数和
  特殊浏览器行为编写简洁的英文注释。
- 只适配手机，保留纯前端架构。定位点和行程数据仅在当前页面内存中处理。
  不记录或上传坐标，不接入分析服务，不通过浏览器存储、Cookie 或
  Service Worker 保存行程。改变隐私处理方式前先征得用户同意。
- 在安全上下文中使用浏览器 Geolocation API。仅在用户主动开始或继续测速时
  启动高精度 `watchPosition`，同时最多保留一个监听。对拒绝授权、浏览器不支持、
  非安全来源、定位精度不足、超时和暂时无法定位给出可操作的提示。
- 暂停、重置、权限被拒和离开页面时调用 `clearWatch`。页面隐藏时自动暂停，
  返回后由用户主动继续。忽略来自旧监听的回调。导航、刷新和前进后退缓存恢复后
  从空行程、km/h 和未启动定位的状态开始。
- 内部使用米、秒和米每秒，时间戳和累计用时以毫秒表示。优先使用有限且非负的
  `coords.speed`，包括零。设备缺少速度时，基于新鲜且时间递增的定位点估速并
  标明估算状态。保留精度过滤，拒绝过期点和异常跳点。速度过期后及时清除读数。
  短暂定位错误可保留仍在有效期内的基准点。暂停和长时间断点之间不累计里程。
- 仅在显示时切换 km/h 与 mph。切换单位、缩放和旋转屏幕时保留同一行程。
  保持速度数值、表盘刻度、指示点、里程和最高速度的单位一致。区分等待读数与
  实测零速。
- 仅为手机设计。大屏沿用同一套居中布局，宽度上限为 460 CSS 像素。仅在
  较矮的触屏手机横屏状态下并排放置仪表和控件。不增加桌面端布局。
- 保留石墨黑表盘、白色数字、黄色指针和主按钮，以及红色高段刻度。
  两套数字字体从本地加载，其他文字使用系统字体。速度下方显示当前单位，
  量程根据行程最高速度扩展。读数失效时隐藏指针。
- 检查宽度从 320 CSS 像素起的手机竖屏及较矮的横屏窗口。触摸目标至少为
  44 × 44 CSS 像素，适配安全区域与减少动态效果偏好，支持键盘操作和无障碍状态提示。
- `src/lib/measurement.ts` 负责定位过滤及测量，`src/lib/trip.ts` 负责定位监听
  与计时生命周期，`src/lib/units.ts` 和 `src/lib/gauge.ts` 分别负责格式化及
  表盘绘制，`src/main.ts` 负责页面交互。回归测试放在 `tests/`。
- 使用 Node.js 22.x（至少 22.13）或 24 及更新版本，配合 pnpm 11.25.0。运行
  `pnpm typecheck`、`pnpm test` 和 `pnpm build`。通过 `pnpm dev` 或
  `pnpm preview` 检查界面。本机开发使用回环地址，手机跨设备访问时使用
  受信任的 HTTPS。未经用户要求不发布项目。
- 如实说明实际执行过的检查。区分单元测试、浏览器模拟与实体设备户外实测。
  不用模拟数据推断真实测速精度。
- 直接检查文件。只有用户明确要求具体 Git 操作时才执行该操作。遵守第三方
  许可证的义务。
- 中文回复使用直接的表达，避免使用“不是，而是”和“我反而”。
