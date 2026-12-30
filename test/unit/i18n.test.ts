import { describe, expect, it } from "vitest";
import { t } from "../../src/shared/i18n";

describe("t", () => {
  it("returns a non-empty string", () => {
    expect(typeof t("preview")).toBe("string");
    expect(t("preview").length).toBeGreaterThan(0);
  });

  it("interpolates {n}", () => {
    const out = t("libraryItems", { n: 12 });
    expect(out).toContain("12");
    expect(out).not.toContain("{n}");
    expect(t("libraryItems", { n: "x" })).toContain("x");
  });

  it("leaves the string alone without vars", () => {
    expect(t("libraryItems")).toContain("{n}");
  });
});
