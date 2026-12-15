import { describe, it, expect } from "vitest";
import { adjust } from "./Player";
import { initial, time } from "./shared";
import { jobArgs, validSize } from "./Operations";
import type { Recipe } from "../lib/types";
describe("Studio timeline", () => {
  it("moves a shared boundary on both sides while preserving neighbouring cuts", () => {
    const s = initial(25, true);
    s.index = 1;
    const a = adjust(s, 0, 7.22, 25);
    expect(a.spans).toEqual([
      [0, 7.22],
      [7.22, 15.12],
      [15.12, 25],
    ]);
    expect(adjust(a, 1, 29, 25).spans[1][1]).toBeLessThan(25);
    expect(s.spans[0][1]).toBe(6.52);
  });
  it("keeps cuts when editing the whole-file handles", () => {
    const s = initial(25, true);
    expect(adjust(s, 1, 20, 25)).toEqual({
      index: 2,
      spans: [
        [0, 6.52],
        [6.52, 15.12],
        [15.12, 20],
      ],
    });
  });
  it("uses the same bounds in the UI and queue", () => {
    expect(time(15.12 - 6.52)).toEqual("00:08.600");
    expect(
      jobArgs({ id: "trim-lossless" } as Recipe, "clip.mp4", {}, [6.52, 15.12])
        .params,
    ).toEqual({ start: "6.5200", end: "15.1200" });
    expect(
      jobArgs({ id: "custom-ffmpeg" } as Recipe, "clip.mp4", {}, [1, 2]).clip,
    ).toBeNull();
  });
  it("rejects invalid compression sizes", () => {
    expect(
      ["", "0", "0.9", "4001", "bad"].every(
        (size_mb) => !validSize({ size_mb }),
      ),
    ).toBe(true);
    expect(validSize({ size_mb: "10" })).toBe(true);
  });
});
