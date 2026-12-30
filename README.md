# Excalidraw Viewer for GitHub

A Firefox and Chrome extension that shows [Excalidraw](https://excalidraw.com) drawings on GitHub as drawings
instead of hundreds of lines of text: on the file page, in a new tab, or side by side in pull requests. It is
made for viewing and includes [Obsidian Excalidraw](https://github.com/zsviczian/obsidian-excalidraw-plugin)
`.excalidraw.md` files. Everything is rendered locally in your browser, so it works for **private repositories**
too and nothing is uploaded anywhere.

> Based on [Excalidraw Preview for GitHub](https://github.com/TingGeorge/excalidraw-github-extension-on-chrome)
> by TingGeorge, used under the MIT License. This is an unofficial extension, not affiliated with or endorsed
> by GitHub or Excalidraw.

Found a problem? [Open an issue](https://github.com/Atik07/excalidraw-viewer-for-github/issues).

![Preview and Inline buttons next to Raw on a GitHub file page](docs/images/toolbar.png)

## Features

- **Preview button** on every Excalidraw file on GitHub, next to _Raw · Copy · Download_. Opens the diagram in
  a new tab with pan, zoom and a light/dark theme.
- **Inline preview** — render the diagram right on the GitHub page instead of the source (resizable; can be
  turned on automatically for every diagram).
- **Pull request, commit and compare diffs** — a _Preview diff_ button on each changed Excalidraw file opens
  the old and new version side by side, with synchronised pan/zoom, added/removed/modified elements outlined,
  and a clickable list of changes.
- **Export** the diagram as PNG or SVG (with the scene embedded, so it stays editable in Excalidraw), copy it
  to the clipboard, or download it as a `.excalidraw` file.
- **Gists** — the same Preview / Inline buttons on every Excalidraw file of a gist.
- **Right-click any link** to an Excalidraw file on GitHub → _Preview Excalidraw diagram_.
- **Open local files** — drop a file onto the viewer (extension icon → _Open a local file…_).
- Follows GitHub's light/dark theme.

![The viewer tab](docs/images/viewer.png)

![Side-by-side diff of a pull request](docs/images/diff.png)

### Supported files

| File                                   | Notes                                                                                   |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| `*.excalidraw`, `*.excalidraw.json`    | Scenes saved by Excalidraw                                                              |
| `*.excalidraw.svg`, `*.excalidraw.png` | Images exported with **Embed scene**                                                    |
| any `*.svg` / `*.png` with a scene     | Detected automatically (can be turned off in settings)                                  |
| `*.excalidraw.md`                      | [Obsidian Excalidraw](https://github.com/zsviczian/obsidian-excalidraw-plugin) drawings |
| `*.excalidrawlib`                      | Libraries — all items are laid out in a grid                                            |

Try it on the files in [`samples/`](samples).

## Install

### Firefox (version 140+)

Built with Node.js 24 and npm 11:

```sh
npm ci
npm run package:firefox   # builds dist-firefox/ and a zip in release/
```

- **To try it:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and select
  `dist-firefox/manifest.json`. Firefox removes temporary add-ons when it closes.
- **To keep it installed:** release versions of Firefox only accept signed add-ons. Submit the zip on
  [addons.mozilla.org](https://addons.mozilla.org/developers/) as an unlisted ("On your own") add-on and
  install the signed `.xpi` you get back.

In Firefox, drawings are shown on the file page automatically; this can be turned off in the settings.

### Chrome and other Chromium browsers (from source)

```sh
npm ci
npm run build        # builds the extension into dist/
```

Then **Load unpacked** the `dist/` folder as above. `npm run dev` rebuilds on every change (click the reload
icon on `chrome://extensions` afterwards).

Works in Chrome, Edge, Brave, Arc and other Chromium browsers (version 120+).

## Drawings don't appear?

The browser may not be letting the extension run on GitHub. Click the extension's toolbar icon and choose
**Allow access**, or turn on access to GitHub under the extension's **Permissions** on the browser's add-ons
page. Then reload the GitHub page.

## Usage

| Where                                         | What to do                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| A file page (`/blob/…`)                       | Click **Preview** to open a tab, or **Inline** to show the drawing on the page |
| Pull request _Files changed_, commit, compare | Click **Preview diff** in the header of a changed Excalidraw file              |
| A gist                                        | Click **Preview** or **Inline** next to the file's **Raw** button              |
| Any link to an Excalidraw file                | Right-click → **Preview Excalidraw diagram**                                   |
| Your computer                                 | Extension icon → **Open a local file…**, then drop or choose a file            |

In the viewer: drag to pan, <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + scroll to zoom, <kbd>Shift</kbd>+<kbd>1</kbd> or the
fit button to fit the drawing. In the inline preview, the mouse wheel scrolls the GitHub page until you click
the drawing.

Settings (extension icon → **All settings**): automatic inline preview, inline height, theme, diff buttons,
and detection of scenes embedded in plain `.svg`/`.png` files.

## Privacy and permissions

- **Read and change your data on github.com, gist.github.com and githubusercontent.com** — to add the buttons and to download
  the files you preview, using your existing GitHub session (that is what makes private repositories work).
- **Storage** — your settings, and the file you are previewing (kept locally for up to 7 days so a reload of
  the viewer tab works).
- **Context menus** — the right-click _Preview Excalidraw diagram_ entry.

The extension has no analytics and makes no requests to anything but GitHub. Excalidraw and its fonts are
bundled with the extension.

## How it works

![How it works](samples/how-it-works.excalidraw.svg)

- `src/content/` — content script on github.com. Detects Excalidraw files on file pages and diff pages, adds
  the buttons, downloads the file with the page's own session and hands it to the service worker. Handles
  GitHub's client-side navigation and both the classic and React diff views.
- `src/background/` — service worker. Stores previews in IndexedDB, opens viewer tabs, provides the context
  menu, and falls back to fetching files itself when needed.
- `src/viewer/` — the viewer page (React + `@excalidraw/excalidraw` in view mode), used both as a tab and as
  the inline iframe. Includes the diff view.
- `src/shared/` — file-type detection, GitHub URL parsing, scene diffing, settings and translations.

## Development

```sh
npm run typecheck     # TypeScript
npm run lint          # ESLint
npm run format        # Prettier
npm test              # unit tests (Vitest)
npm run build && npm run test:e2e   # end-to-end tests (Playwright + the real extension in Chromium)
npm run package       # build + zip into release/
npm run screenshots   # regenerate the images in docs/images (after npm run build)
```

The end-to-end tests load the built extension into Chromium and run it against **real GitHub pages captured
into `test/fixtures/github/`** (refresh them with `scripts/capture-fixtures.mjs`), so changes to GitHub's markup
show up as test failures. Sample files are generated by `scripts/make-samples.mjs` and
`scripts/export-samples.mjs`.

CI (`.github/workflows/ci.yml`) runs all checks and uploads the packaged extension for every push and pull
request. To publish a GitHub release, push a tag that matches the `package.json` version (`v<version>`) or run
the Release workflow by hand; it attaches the Chrome and Firefox zips.

### Known limitations

- GitHub Enterprise Server (custom domains) is not supported yet.
- Images in Obsidian drawings are shown when they are in the same repository and linked by relative path
  (Obsidian: _Files and links → New link format → Relative path to file_). Images linked by name only from
  another folder, web images, equations, PDFs and embedded notes are not shown.
- SVG exports embed full fonts instead of subsets (the font subsetter needs `eval`, which extensions may not
  use), so they are somewhat larger than exports from excalidraw.com.
