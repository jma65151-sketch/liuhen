# 流痕

交互式流场粒子页面：粒子沿 simplex 噪声流场留下轨迹，可调速度与轨迹长度、切换配色（素纸/潮汐/晚霞/霜蓝/朱砂）、换种子、暂停，并可导出图片。拖动画布可搅动流场。

## 下载安装

到 Releases 下载：Android 用 `Liuhen.apk`（或流痕.apk），Windows 64 位用 `Liuhen-Setup-x64.exe`（免管理员安装；未签名，SmartScreen 拦截时点「更多信息 → 仍要运行」）。

## 源码结构

- `spa/`：React + Vite + Tailwind 前端（核心 `src/components/flow-canvas.tsx`、`src/components/studio-dock.tsx`、`src/lib/palettes.ts`、`src/lib/simplex.ts`），`make-inline.mjs` 把构建产物内联成单文件页面
- `shell/`：Android WebView 壳（包名 com.majx.liuhen）
- `windows/`：Electron 主进程与 NSIS 安装脚本（installer.nsi 内含本机构建绝对路径，复现时需调整）

页面完全离线，无网络请求。
