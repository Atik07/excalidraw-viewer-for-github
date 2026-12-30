/**
 * Images in Obsidian drawings. The scene only holds file ids; an "Embedded
 * Files" section maps each id to a link in the vault:
 *
 *   ## Embedded Files
 *   0123abcd: [[../Attachments/photo.png]]
 *
 * Links are resolved relative to the drawing's folder (Obsidian's "Relative
 * path to file" link format). Web addresses are never loaded, so opening a
 * drawing contacts nothing but GitHub.
 */
import type { EmbeddedImage, FetchResult, FileContent } from "./protocol";

const IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp",
  bmp: "image/bmp",
  avif: "image/avif",
  ico: "image/x-icon",
};

const MAX_IMAGES = 100;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
/** Base64 characters in total: Chrome limits extension messages to 64 MiB. */
const MAX_TOTAL_CHARS = 40 * 1024 * 1024;

export interface ImageLink {
  id: string;
  path: string;
  mimeType: string;
}

/** Image links listed in the "Embedded Files" section of an Obsidian drawing. */
export function parseEmbeddedImages(markdown: string): ImageLink[] {
  const text = markdown.replace(/\r\n?/g, "\n");
  const heading = /^#{1,6}[ \t]+Embedded files[ \t]*$/im.exec(text);
  if (!heading) return [];
  const rest = text.slice(heading.index + heading[0].length);
  const end = /^(#{1,6}[ \t]|%%)/m.exec(rest);
  const links: ImageLink[] = [];
  for (const m of rest.slice(0, end?.index).matchAll(/^([\w-]+):[ \t]*\[\[([^\]\n]+)\]\]/gm)) {
    // `[[path#section|alias]]`: only the path matters here.
    const path = m[2]!.split(/[|#]/)[0]!.trim();
    const mimeType = IMAGE_MIME[/\.(\w+)$/.exec(path)?.[1]?.toLowerCase() ?? ""];
    if (mimeType) links.push({ id: m[1]!, path, mimeType });
  }
  return links;
}

/**
 * Raw URL of a file linked from the drawing at `drawingUrl`
 * (`https://github.com/o/r/raw/<ref>/<path>`), or null if the link leaves the
 * repository or is not relative.
 */
export function resolveRelative(drawingUrl: string, path: string): string | null {
  const m = /^(https:\/\/github\.com\/[^/]+\/[^/]+\/raw\/)([^?#]+)/.exec(drawingUrl);
  if (!m || path.startsWith("/")) return null;
  const segments = m[2]!.split("/").slice(0, -1);
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      // The first segment belongs to the ref: never climb out of it.
      if (segments.length <= 1) return null;
      segments.pop();
    } else {
      segments.push(encodeURIComponent(part));
    }
  }
  return m[1]! + segments.join("/");
}

/**
 * Add the images an Obsidian drawing links to. Images that can't be loaded are
 * left out; Excalidraw draws a placeholder for them.
 */
export async function withEmbeddedImages(
  content: FileContent,
  drawingUrl: string,
  fetchImage: (url: string, maxBytes: number) => Promise<FetchResult>,
): Promise<FileContent> {
  if (content.encoding !== "text") return content;
  const links = parseEmbeddedImages(content.data).slice(0, MAX_IMAGES);
  const loaded = await Promise.all(
    links.map(async ({ id, path, mimeType }): Promise<[string, EmbeddedImage] | null> => {
      const url = resolveRelative(drawingUrl, path);
      if (!url) return null;
      const result = await fetchImage(url, MAX_IMAGE_BYTES).catch(() => null);
      return result?.ok ? [id, { mimeType, data: result.content.data }] : null;
    }),
  );
  const images: Record<string, EmbeddedImage> = {};
  let total = 0;
  for (const entry of loaded) {
    if (!entry || total + entry[1].data.length > MAX_TOTAL_CHARS) continue;
    total += entry[1].data.length;
    images[entry[0]] = entry[1];
  }
  return Object.keys(images).length > 0 ? { ...content, images } : content;
}
