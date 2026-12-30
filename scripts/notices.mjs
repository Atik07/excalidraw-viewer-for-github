// Writes THIRD_PARTY_NOTICES.txt for everything bundled into the extension:
// all production npm dependencies (with their license texts when shipped) and
// the Excalidraw fonts.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FONTS = "Font licences are in FONT_LICENSES.txt.";

/** Copyright holders of packages that ship no licence file and name no author. */
const HOLDERS = [
  [/^@excalidraw\//, "2020 Excalidraw"],
  [/^@radix-ui\//, "2022 WorkOS"],
];

/** The MIT licence for packages that declare it but don't include its text. */
function mitText(pkg) {
  const author = typeof pkg.author === "string" ? pkg.author : pkg.author?.name;
  const holder = HOLDERS.find(([re]) => re.test(pkg.name))?.[1] ?? author ?? `${pkg.name} contributors`;
  return `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
}

export function writeNotices(root, outFile) {
  const out = execFileSync("npm", ["ls", "--omit=dev", "--all", "--parseable"], {
    cwd: root,
    encoding: "utf8",
    // npm is a .cmd script on Windows, which only runs through a shell.
    shell: process.platform === "win32",
  });
  const dirs = [...new Set(out.split(/\r?\n/).filter((d) => d && d !== root))].sort();
  const sections = [];
  const seen = new Set();
  for (const dir of dirs) {
    const pkgFile = join(dir, "package.json");
    if (!existsSync(pkgFile)) continue;
    const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
    const id = `${pkg.name}@${pkg.version}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const declared =
      typeof pkg.license === "string"
        ? pkg.license
        : (pkg.license?.type ?? pkg.licenses?.map((l) => l.type ?? l).join(" OR "));
    const licenseFile = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f));
    const text = licenseFile
      ? readFileSync(join(dir, licenseFile), "utf8").trim()
      : declared === "MIT"
        ? mitText(pkg)
        : "";
    const license = declared ?? (/^(The )?MIT License/i.test(text) ? "MIT" : undefined);
    // Never ship something whose terms we can't state.
    if (!license || !text) throw new Error(`No licence information for ${id}`);
    sections.push(`${id} — ${license}${pkg.homepage ? `\n${pkg.homepage}` : ""}${text ? `\n\n${text}` : ""}`);
  }
  const header =
    "Excalidraw Viewer for GitHub bundles the following third-party software.\n" +
    "Development-only tools are not included in the extension package.";
  writeFileSync(outFile, [header, FONTS, ...sections].join(`\n\n${"-".repeat(72)}\n\n`) + "\n");
  return sections.length;
}
