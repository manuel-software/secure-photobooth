// Build the browser demo into dist/ (synced to /demo/ by website/scripts/sync.mjs):
// - index.html with the front end (src/main.ts) and the design tokens inlined
// - pyodide/: CPython as WebAssembly from the pinned npm package, plus the Pillow wheel
// - booth/: the app's own app/compose.py, app/frames.py and sticker PNGs, unchanged
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";

const git = (...a) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch { return ""; } };
const sha = process.env.GITHUB_SHA || git("rev-parse", "HEAD") || "unknown";
const version = git("describe", "--tags", "--always", "--dirty") || sha.slice(0, 7);
const siteUrl = (process.env.SITE_URL ?? "https://secure-photobooth.manuel.software").replace(/\/$/, "");

// The stickers, in the app's order, read from app/frames.py.
const stickers = [...readFileSync("../app/frames.py", "utf8").matchAll(/\("([a-z])", "([^"]+)"\)/g)].map((m) => [m[1], m[2]]);
if (stickers.length === 0) throw new Error("no stickers found in app/frames.py");
const pyFiles = ["__init__.py", "compose.py", "frames.py"];

execFileSync("npx", ["tsc", "--noEmit"], { stdio: "inherit" });
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/pyodide", { recursive: true });
mkdirSync("dist/booth/app", { recursive: true });
mkdirSync("dist/booth/public/frames", { recursive: true });

// Pyodide: the files loadPyodide() and loadPackage("pillow") fetch.
const py = "node_modules/pyodide";
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) copyFileSync(`${py}/${f}`, `dist/pyodide/${f}`);
const lock = JSON.parse(readFileSync(`${py}/pyodide-lock.json`, "utf8"));
const pyVersion = JSON.parse(readFileSync(`${py}/package.json`, "utf8")).version;
const pillow = lock.packages.pillow;
// Pillow's WebAssembly wheel is not in the npm package. It comes from Pyodide's
// release CDN once, is checked against the sha256 in the lock file, and is cached.
const cached = `.cache/${pillow.file_name}`;
if (!existsSync(cached)) {
  mkdirSync(".cache", { recursive: true });
  const url = `https://cdn.jsdelivr.net/pyodide/v${pyVersion}/full/${pillow.file_name}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  writeFileSync(cached, Buffer.from(await r.arrayBuffer()));
}
const got = createHash("sha256").update(readFileSync(cached)).digest("hex");
if (got !== pillow.sha256) throw new Error(`${cached}: sha256 ${got}, expected ${pillow.sha256}`);
copyFileSync(cached, `dist/pyodide/${pillow.file_name}`);

for (const f of pyFiles) copyFileSync(`../app/${f}`, `dist/booth/app/${f}`);
for (const [k] of stickers) copyFileSync(`../public/frames/${k}.png`, `dist/booth/public/frames/${k}.png`);
copyFileSync("../public/base.png", "dist/sample.png");

const out = await build({
  entryPoints: ["src/main.ts"], bundle: true, format: "esm", minify: true, write: false, target: "es2022",
  define: { STICKERS: JSON.stringify(stickers), PY_FILES: JSON.stringify(pyFiles) },
});
const js = out.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
const tokens = readFileSync("node_modules/@manuel-software/tokens/dist/tokens.css", "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const picks = stickers.map(([k, label]) =>
  `        <label><input type="checkbox" name="sticker" value="${k}" data-testid="demo-sticker-${k}"><img src="booth/public/frames/${k}.png" alt=""> ${esc(label)}</label>`).join("\n");
const overlays = stickers.map(([k]) => `      <img class="over" id="over-${k}" src="booth/public/frames/${k}.png" alt="" hidden>`).join("\n");
const html = readFileSync("index.template.html", "utf8")
  .replace("/*TOKENS*/", () => tokens)
  .replace("<!--STICKERS-->", () => picks)
  .replace("<!--OVERLAYS-->", () => overlays)
  .replace("<!--APP-->", () => `<script type="module">${js}</script>`)
  .replaceAll("__VERSION__", version)
  .replaceAll("__SITE_URL__", siteUrl);
writeFileSync("dist/index.html", html);
writeFileSync("dist/version.json", JSON.stringify({ version, sha, built: new Date().toISOString() }, null, 2) + "\n");
console.log("dist/index.html", version, html.length, "bytes;", stickers.length, "stickers; pyodide", pyVersion);
