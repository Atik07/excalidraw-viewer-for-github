import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS build script without types
import { firefoxManifest } from "../../scripts/firefox-manifest.mjs";
import { readParams } from "../../src/viewer/params";

describe("firefoxManifest", () => {
  const chrome = JSON.parse(readFileSync(resolve(__dirname, "../../static/manifest.json"), "utf8"));
  const firefox = firefoxManifest(chrome);

  it("runs the background script as an event page", () => {
    expect(firefox.background).toEqual({ scripts: ["background.js"], type: "module" });
  });

  it("swaps the browser-specific keys and keeps the rest", () => {
    expect(firefox.minimum_chrome_version).toBeUndefined();
    expect(firefox.browser_specific_settings.gecko.id).toBeTruthy();
    expect(firefox.host_permissions).toEqual(chrome.host_permissions);
    expect(chrome.background.service_worker).toBe("background.js");
  });
});

describe("embed host", () => {
  it("only accepts GitHub origins", () => {
    expect(readParams("?host=https%3A%2F%2Fgithub.com").host).toBe("https://github.com");
    expect(readParams("?host=https%3A%2F%2Fgist.github.com").host).toBe("https://gist.github.com");
    expect(readParams("?host=https%3A%2F%2Fgithub.com.evil.example").host).toBeNull();
    expect(readParams("").host).toBeNull();
  });
});
