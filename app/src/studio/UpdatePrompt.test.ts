import { describe, it, expect } from "vitest";
import { shouldOffer, skipVersion } from "../lib/useUpdater";
import { releaseLines } from "./UpdatePrompt";

describe("Update prompts", () => {
  it("only skips the selected version across sessions, and allows manual checking", () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        data.set(k, v);
      },
    };
    expect(shouldOffer("1.0.2", false, "", storage)).toBe(true);
    skipVersion("1.0.2", storage);
    expect(shouldOffer("1.0.2", false, "", storage)).toBe(false);
    expect(shouldOffer("1.0.2", true, "", storage)).toBe(true);
    expect(shouldOffer("1.0.3", false, "1.0.2", storage)).toBe(true);
  });
  it("still respects a session dismissal if storage is unavailable", () => {
    const blocked = () => {
      throw Error("unavailable");
    };
    const storage = { getItem: blocked, setItem: blocked };
    skipVersion("1.0.2", storage);
    expect(shouldOffer("1.0.2", false, "1.0.2", storage)).toBe(false);
    expect(shouldOffer("1.0.3", false, "1.0.2", storage)).toBe(true);
  });
  it("shows a single language and removes redundant headers and link destinations", () => {
    const notes =
      "**MediaChef 1.0.2**\n- Исправление\n\n---\n\n**MediaChef 1.0.2**\n- [Fixed](https://example.com)";
    expect(releaseLines(notes, "ru")).toEqual(["- Исправление"]);
    expect(releaseLines(notes, "de")).toEqual(["- Fixed"]);
    expect(releaseLines("", "ru")).toEqual([]);
  });
});
