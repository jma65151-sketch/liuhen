// 把 Vite 的 dist 产物做成单文件内联 index.html，写到安卓壳的 assets/www/。
// 原因：Android WebView 从 file:// 加载外链 <script type="module"> 会被 CORS 拦截导致黑屏，
// 所以 CSS 进 <style>、JS 进页面末尾的普通内联 <script>；并在 bundle 之前注入
// ResizeObserver 兜底与错误浮层，保证任何环境下都不是纯黑屏。
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const spaDir = dirname(fileURLToPath(import.meta.url));
const distDir = join(spaDir, "dist");
const assets = readdirSync(join(distDir, "assets"));
const jsFile = assets.find((f) => f.endsWith(".js"));
const cssFile = assets.find((f) => f.endsWith(".css"));
if (!jsFile || !cssFile) throw new Error("dist/assets 里找不到 js/css 产物");

let js = readFileSync(join(distDir, "assets", jsFile), "utf8");
const css = readFileSync(join(distDir, "assets", cssFile), "utf8");
if (js.includes("</script")) throw new Error("bundle 里出现 </script，已中止以免截断页面");
if (/^\s*(import|export)\s/m.test(js.slice(0, 2000)))
  throw new Error("bundle 顶部出现 import/export，不能当普通脚本内联");

const guard = `<script>
(function () {
  if (typeof window.ResizeObserver === "undefined") {
    window.ResizeObserver = function () {};
    window.ResizeObserver.prototype.observe = function () {};
    window.ResizeObserver.prototype.unobserve = function () {};
    window.ResizeObserver.prototype.disconnect = function () {};
  }
  function showErr(msg) {
    var el = document.getElementById("err");
    if (el) {
      el.style.display = "block";
      el.textContent = "出错了：" + msg;
    }
  }
  window.addEventListener("error", function (e) {
    showErr((e.message || "未知错误") + (e.filename ? " @" + e.filename + ":" + e.lineno : ""));
  });
  window.addEventListener("unhandledrejection", function (e) {
    showErr("Promise: " + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
  });
})();
</script>`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>流痕</title>
<style>
html,body{background:#0c0c0d;margin:0;padding:0}
#err{display:none;position:fixed;top:0;left:0;right:0;z-index:9999;background:#3d0a0a;color:#ffb4b4;font:13px/1.5 monospace;padding:10px 12px;white-space:pre-wrap;word-break:break-all}
#root .loading{color:#f0efe8;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;font-size:16px;letter-spacing:.1em}
</style>
<style>
${css}
</style>
</head>
<body>
<div id="err"></div>
<div id="root"><div class="loading">流痕加载中…</div></div>
${guard}
<script>
${js}
</script>
</body>
</html>
`;

const outDir = join(spaDir, "..", "shell", "assets", "www");
mkdirSync(outDir, { recursive: true });
const out = join(outDir, "index.html");
writeFileSync(out, html);
console.log("inline html written:", out, html.length, "bytes; js:", js.length, "css:", css.length);
