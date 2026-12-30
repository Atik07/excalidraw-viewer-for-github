# Store listing

Text for the public page on addons.mozilla.org.

## Name

Excalidraw Viewer for GitHub

## Summary

View Excalidraw drawings on GitHub, including Obsidian .excalidraw.md files. Unofficial; based on a project by TingGeorge.

## Description

GitHub shows Excalidraw files as raw text. This extension shows them as drawings, right on the page.

Features

- Open an Excalidraw file on GitHub and the drawing appears in place of the text. One click switches back to the source.
- Works with Obsidian Excalidraw files (.excalidraw.md), as well as .excalidraw, .excalidrawlib, and SVG or PNG files exported with "Embed scene".
- Open a drawing in its own tab with pan, zoom, and light or dark theme.
- Compare the old and new version side by side in pull requests and commits.
- Works in private repositories you have access to, and in gists.
- Export a drawing as PNG, SVG or .excalidraw.

Known limits

- It is a viewer: you cannot edit drawings or save changes to GitHub.
- Images in Obsidian drawings appear only if they are in the same repository and linked by relative path. In Obsidian, choose Settings > Files and links > New link format > Relative path to file. Images linked only by name from another folder show a placeholder.
- Web images, equations, PDFs and notes embedded in Obsidian drawings are not shown.
- GitHub Enterprise Server is not supported.

If drawings don't appear

Your browser may not be letting the extension run on GitHub. Click the extension's toolbar icon and choose "Allow access", or open the browser's add-ons page, select this extension, and turn on access to GitHub under Permissions. Then reload the GitHub page.

Privacy

Drawings are rendered on your computer. Nothing is collected or uploaded, there is no tracking, and the extension contacts only GitHub. It needs access to GitHub pages to add its buttons and to download the files you view, using your existing GitHub login. Recently viewed drawings are kept in the browser, for up to about 7 days, so that a reloaded tab still works.

Credits

Based on "Excalidraw Preview for GitHub" by TingGeorge, used under the MIT License: https://github.com/TingGeorge/excalidraw-github-extension-on-chrome

This is an unofficial extension. It is not affiliated with or endorsed by GitHub or Excalidraw.

## Other fields

- Homepage: https://github.com/Atik07/excalidraw-viewer-for-github
- Support site: https://github.com/Atik07/excalidraw-viewer-for-github/issues
- License: MIT
- Category: Web Development
- Data collection: none

## Notes to reviewer

Firefox build of an MIT-licensed project, with changes.
Build with Node.js 24 and npm 11: npm ci && npm run build:firefox
Output is in dist-firefox/. The eval and innerHTML warnings come mostly from bundled libraries (Excalidraw, Mermaid, React).
To test without an account, open:
https://github.com/TingGeorge/excalidraw-github-extension-on-chrome/blob/main/samples/obsidian-note.excalidraw.md
