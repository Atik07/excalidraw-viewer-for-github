// Builds the extension into dist/.
//   node scripts/build.mjs           production build
//   node scripts/build.mjs --watch   rebuild on change (reload the extension in chrome://extensions)
//   node scripts/build.mjs --firefox build for Firefox, into dist-firefox/
// XGP_OUT_DIR=<dir> builds somewhere other than dist/.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { build as viteBuild } from "vite";
import { firefoxManifest } from "./firefox-manifest.mjs";
import { writeNotices } from "./notices.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const firefox = process.argv.includes("--firefox");
const browser = firefox ? "firefox" : "chrome";
const target = firefox ? "firefox140" : "chrome120";
const dist = resolve(root, process.env.XGP_OUT_DIR ?? (firefox ? "dist-firefox" : "dist"));
const watch = process.argv.includes("--watch");
// --dev: unminified development build (readable React errors) without watching.
const dev = watch || process.argv.includes("--dev");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

// 1. Static files: manifest (version synced from package.json), icons, Excalidraw fonts.
const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(join(root, "static/manifest.json"), "utf8"));
manifest.version = pkg.version;
await writeFile(
  join(dist, "manifest.json"),
  JSON.stringify(firefox ? firefoxManifest(manifest) : manifest, null, 2) + "\n",
);
await cp(join(root, "static/icons"), join(dist, "icons"), { recursive: true });
await cp(join(root, "static/_locales"), join(dist, "_locales"), { recursive: true });
await cp(join(root, "node_modules/@excalidraw/excalidraw/dist/prod/fonts"), join(dist, "fonts"), {
  recursive: true,
  // Only used for server-side exports, and this build of it predates its open licence.
  filter: (path) => basename(path) !== "Liberation",
});
await cp(join(root, "LICENSE"), join(dist, "LICENSE.txt"));
await cp(join(root, "static/FONT_LICENSES.txt"), join(dist, "FONT_LICENSES.txt"));
writeNotices(root, join(dist, "THIRD_PARTY_NOTICES.txt"));

// 2. Content script (classic script, IIFE) and service worker (ES module).
const esbuildOptions = {
  absWorkingDir: root,
  bundle: true,
  target,
  minify: !dev,
  legalComments: "none",
  logLevel: "info",
  define: {
    "process.env.NODE_ENV": JSON.stringify(dev ? "development" : "production"),
    "process.env.XGP_BROWSER": JSON.stringify(browser),
  },
};
const scripts = [
  { ...esbuildOptions, entryPoints: { content: "src/content/index.ts" }, format: "iife", outdir: dist },
  { ...esbuildOptions, entryPoints: { content: "src/content/content.css" }, outdir: dist },
  { ...esbuildOptions, entryPoints: { background: "src/background/index.ts" }, format: "esm", outdir: dist },
];
if (watch) {
  for (const options of scripts) await (await esbuild.context(options)).watch();
} else {
  await Promise.all(scripts.map((options) => esbuild.build(options)));
}

// 3. Extension pages (viewer, options, popup) with Vite.
// `vite build` bundles React's production build unless NODE_ENV says otherwise.
if (dev) process.env.NODE_ENV = "development";
await viteBuild({
  configFile: join(root, "vite.config.ts"),
  mode: dev ? "development" : "production",
  logLevel: "warn",
  define: { "process.env.XGP_BROWSER": JSON.stringify(browser) },
  build: { outDir: dist, target, ...(dev ? { minify: false } : {}), ...(watch ? { watch: {} } : {}) },
});

if (!watch) console.log(`\nBuilt extension ${pkg.version} into ${dist}`);
