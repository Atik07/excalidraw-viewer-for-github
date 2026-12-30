import { describe, expect, it, vi } from "vitest";
import { parseEmbeddedImages, resolveRelative, withEmbeddedImages } from "../../src/shared/embedded";
import type { FetchResult } from "../../src/shared/protocol";

const DRAWING = "https://github.com/o/r/raw/refs/heads/main/vault/Drawings/plan.excalidraw.md";
const note = `# Excalidraw Data

## Text Elements
fake: [[not-this.png]] ^abc

## Embedded Files
aaa111: [[../Attachments/my photo.png]]

bbb222: [[same-folder.JPG|100%]]
ccc333: [[icon.svg]] {"#000":"#fff"}
ddd444: https://example.com/x.png
eee555: $$x^2$$
fff666: [[Other note#Section]]
ggg777: [[paper.pdf#page=2]]

%%
## Drawing
zzz: [[nor-this.png]]
%%
`;

describe("parseEmbeddedImages", () => {
  it("lists only image links of the Embedded Files section", () => {
    const expected = [
      { id: "aaa111", path: "../Attachments/my photo.png", mimeType: "image/png" },
      { id: "bbb222", path: "same-folder.JPG", mimeType: "image/jpeg" },
      { id: "ccc333", path: "icon.svg", mimeType: "image/svg+xml" },
    ];
    expect(parseEmbeddedImages(note)).toEqual(expected);
    expect(parseEmbeddedImages(note.replace(/\n/g, "\r\n"))).toEqual(expected);
  });

  it("returns nothing without the section", () => {
    expect(parseEmbeddedImages("# Drawing\nabc: [[x.png]]")).toEqual([]);
  });
});

describe("resolveRelative", () => {
  const base = "https://github.com/o/r/raw/refs/heads/main/vault";
  it("resolves against the drawing's folder", () => {
    expect(resolveRelative(DRAWING, "a.png")).toBe(`${base}/Drawings/a.png`);
    expect(resolveRelative(DRAWING, "./sub/a.png")).toBe(`${base}/Drawings/sub/a.png`);
    expect(resolveRelative(DRAWING, "../Attachments/my photo.png")).toBe(
      `${base}/Attachments/my%20photo.png`,
    );
    expect(resolveRelative(DRAWING, "50% done?.png")).toBe(`${base}/Drawings/50%25%20done%3F.png`);
  });

  it("never leaves the repository", () => {
    expect(resolveRelative(DRAWING, "../".repeat(9) + "x/y/raw/main/a.png")).toBeNull();
    expect(resolveRelative(DRAWING, "/a.png")).toBeNull();
    expect(resolveRelative("https://example.com/o/r/raw/main/a.md", "a.png")).toBeNull();
  });
});

describe("withEmbeddedImages", () => {
  it("adds the images that load and skips the ones that fail", async () => {
    const fetchImage = vi.fn(async (url: string): Promise<FetchResult> => {
      if (url.endsWith("icon.svg")) throw new Error("offline");
      if (url.endsWith(".JPG")) return { ok: false, status: 404, error: "missing" };
      return { ok: true, content: { encoding: "base64", data: "QUJD" }, finalUrl: url };
    });
    const out = await withEmbeddedImages({ encoding: "text", data: note }, DRAWING, fetchImage);
    expect(fetchImage).toHaveBeenCalledTimes(3);
    expect(out.data).toBe(note);
    expect(out.images).toEqual({ aaa111: { mimeType: "image/png", data: "QUJD" } });
  });

  it("leaves drawings without images untouched", async () => {
    const content = { encoding: "text", data: "# Drawing" } as const;
    expect(await withEmbeddedImages(content, DRAWING, vi.fn())).toBe(content);
  });
});
