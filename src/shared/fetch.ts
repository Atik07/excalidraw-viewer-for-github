import { bytesToBase64 } from "./files";
import { t } from "./i18n";
import type { FetchResult } from "./protocol";

/**
 * URLs the extension may download diagrams from: GitHub "raw" endpoints and
 * GitHub's user-content hosts (raw files, LFS media, gists). Nothing else, so
 * the service worker's fetch can't be used as a general proxy.
 */
export function isAllowedFetchUrl(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return false;
  if (u.hostname === "github.com") {
    // raw downloads and release assets (which redirect to *.githubusercontent.com)
    return /^\/[^/]+\/[^/]+\/(raw|releases\/download)\//.test(u.pathname);
  }
  if (u.hostname === "gist.github.com") return /^\/[^/]+\/[^/]+\/raw\//.test(u.pathname);
  return u.hostname.endsWith(".githubusercontent.com");
}

/**
 * Larger files are not something to render in a tab — and base64 of a bigger
 * PNG would exceed Chrome's 64 MiB extension message limit.
 */
export const MAX_FILE_BYTES = 40 * 1024 * 1024;

/**
 * How long to wait for GitHub to start answering, per attempt. One of its file
 * servers can be unreachable while the others work, and browsers wait a minute or
 * more for it; a new attempt usually reaches another one.
 */
export const ATTEMPT_TIMEOUTS_MS = [5_000, 5_000, 30_000];

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  for (const [i, ms] of ATTEMPT_TIMEOUTS_MS.entries()) {
    const abort = new AbortController();
    // Only covers the wait for the response headers: slow downloads may take longer.
    const timer = setTimeout(() => abort.abort(), ms);
    try {
      return await fetch(url, { ...init, signal: abort.signal });
    } catch (err) {
      if (!abort.signal.aborted) throw err;
      if (i === ATTEMPT_TIMEOUTS_MS.length - 1) throw new Error(t("noAnswer"));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(t("noAnswer"));
}

export async function fetchFileContent(
  url: string,
  binary: boolean,
  credentials: RequestCredentials = "same-origin",
  maxBytes = MAX_FILE_BYTES,
): Promise<FetchResult> {
  if (!isAllowedFetchUrl(url)) {
    return { ok: false, status: 0, error: t("urlNotAllowed") };
  }
  let res: Response;
  try {
    res = await fetchWithRetry(url, { credentials, redirect: "follow", cache: "no-cache" });
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : String(err) };
  }
  // Status first: GitHub serves a missing raw file as its HTML 404 page, and
  // callers rely on 404 meaning "not in this version". (Private files also
  // answer 404 when the session can't read them, hence the hint.)
  if (!res.ok) {
    const error = res.status === 404 ? t("signedOut") : `HTTP ${res.status} ${res.statusText}`.trim();
    return { ok: false, status: res.status, error };
  }
  // Redirected to a login page (or anywhere but a file): the session cannot read it.
  const finalUrl = res.url || url;
  const type = res.headers.get("content-type") ?? "";
  if (
    !isAllowedFetchUrl(finalUrl) ||
    (type.startsWith("text/html") && new URL(finalUrl).hostname === "github.com")
  ) {
    return { ok: false, status: 401, error: t("signedOut") };
  }
  const tooLarge = (n: number) => n > maxBytes;
  if (tooLarge(Number(res.headers.get("content-length") ?? 0))) {
    return { ok: false, status: 413, error: t("fileTooLarge") };
  }
  // Copy into an array of our own: in Firefox content scripts the fetched buffer
  // belongs to the page, and methods like subarray() throw "Permission denied" on it.
  const fetched = new Uint8Array(await res.arrayBuffer());
  const bytes = new Uint8Array(fetched.length);
  bytes.set(fetched);
  if (tooLarge(bytes.length)) return { ok: false, status: 413, error: t("fileTooLarge") };
  if (binary) {
    return { ok: true, content: { encoding: "base64", data: bytesToBase64(bytes) }, finalUrl };
  }
  return { ok: true, content: { encoding: "text", data: new TextDecoder().decode(bytes) }, finalUrl };
}
