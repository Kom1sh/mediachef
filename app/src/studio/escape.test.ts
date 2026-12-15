import { describe, expect, it } from "vitest";
import { isEscape, escapeAction, type WorkspaceState } from "./escape";
const base: WorkspaceState = {
  notice: false,
  voice: false,
  busy: false,
  playing: false,
  results: false,
  queue: false,
  file: true,
  selection: false,
  defaultTask: true,
};
describe("Esc in MediaChef", () => {
  it("takes exactly one step", () => {
    expect(escapeAction({ ...base, notice: true, voice: true })).toBe(
      "dismiss",
    );
    expect(escapeAction({ ...base, voice: true })).toBe("back");
    expect(escapeAction({ ...base, results: true, playing: true })).toBe(
      "pause",
    );
    expect(escapeAction({ ...base, results: true, selection: true })).toBe(
      "parameters",
    );
    expect(escapeAction({ ...base, selection: true })).toBe("all");
    expect(escapeAction(base)).toBe("home");
    expect(escapeAction({ ...base, file: false, defaultTask: false })).toBe(
      "defaultTask",
    );
    expect(escapeAction({ ...base, file: false })).toBe("keep");
  });
  it("never discards a queue or interrupts a running export", () => {
    expect(escapeAction({ ...base, busy: true, queue: true })).toBe("keep");
    expect(escapeAction({ ...base, queue: true })).toBe("confirmClear");
  });
  it("allows editors and composition to handle their own events", () => {
    const key = { key: "Escape" } as KeyboardEvent;
    expect(isEscape(key)).toBe(true);
    for (const prop of [
      "isComposing",
      "metaKey",
      "altKey",
      "ctrlKey",
      "shiftKey",
      "defaultPrevented",
    ])
      expect(isEscape({ ...key, [prop]: true } as KeyboardEvent)).toBe(false);
    expect(isEscape({ key: "Enter" } as KeyboardEvent)).toBe(false);
  });
});
