// Zips dist/ into release/excalidraw-github-viewer-<version>.zip, ready for
// "Load unpacked" (after unzipping) or upload to the Chrome Web Store.
// With --firefox: zips dist-firefox/ into excalidraw-github-viewer-firefox-<version>.zip,
// ready to be signed on addons.mozilla.org.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const firefox = process.argv.includes("--firefox");
const dist = join(root, firefox ? "dist-firefox" : "dist");
if (!existsSync(join(dist, "manifest.json"))) {
  console.error(`${dist} is missing — run \`npm run build${firefox ? ":firefox" : ""}\` first.`);
  process.exit(1);
}
const { version } = JSON.parse(readFileSync(join(dist, "manifest.json"), "utf8"));
const outDir = join(root, "release");
const zip = join(outDir, `excalidraw-github-viewer-${firefox ? "firefox-" : ""}${version}.zip`);
mkdirSync(outDir, { recursive: true });
rmSync(zip, { force: true });
// List the entries rather than ".": manifest.json must sit at the archive root.
const entries = readdirSync(dist);
if (process.platform === "win32") {
  // Windows has no zip command, but its bundled bsdtar writes zip files.
  const tar = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe");
  execFileSync(tar, ["-a", "-c", "-f", zip, ...entries], { cwd: dist, stdio: "inherit" });
} else {
  execFileSync("zip", ["-r", "-q", "-X", zip, ...entries], { cwd: dist, stdio: "inherit" });
}
console.log(`${zip} (${(statSync(zip).size / 1024 / 1024).toFixed(1)} MB)`);
