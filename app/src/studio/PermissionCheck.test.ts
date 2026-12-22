import { describe, expect, it } from "vitest";
import type { Dictation, DictationStatus } from "../lib/types";
import { permissionState, needsUpgradeNotice } from "./PermissionCheck";
import { LOCALES } from "../lib/i18n";
import { words } from "./words";

const d = {
  enabled: true,
  hotkey: "RightOption",
  delivery: "type",
} as Dictation;
const current = {
  accessibility: true,
  microphone: "authorized",
  active_key: "RightOption",
} as DictationStatus;
describe("Mac dictation recovery", () => {
  it("notices upgrades from unmarked profiles, not first installs or repeat launches", () => {
    expect(needsUpgradeNotice(null, "1.0.3", true, true)).toBe(true);
    expect(needsUpgradeNotice(null, "1.0.3", false, true)).toBe(false);
    expect(needsUpgradeNotice("1.0.2", "1.0.3", false, true)).toBe(true);
    expect(needsUpgradeNotice("1.0.3", "1.0.3", true, true)).toBe(false);
    expect(needsUpgradeNotice("1.0.2", "1.0.3", true, false)).toBe(false);
  });
  it("separates a disconnected shortcut from missing OS permissions", () => {
    expect(permissionState(d, current).ready).toBe(true);
    for (const active_key of [null, "RightCommand"]) {
      expect(permissionState(d, { ...current, active_key })).toMatchObject({
        hotkey: true,
        ready: false,
        resetMic: false,
        ax: false,
      });
    }
    expect(
      permissionState(d, { ...current, accessibility: false }),
    ).toMatchObject({ ready: false, ax: true, resetMic: false });
  });
  it("never resets Access for clipboard combinations, or restricted microphones", () => {
    const hotkey = "Ctrl+Option+D";
    expect(
      permissionState(
        { ...d, hotkey, delivery: "clipboard" },
        { ...current, active_key: hotkey, accessibility: false },
      ).ready,
    ).toBe(true);
    expect(
      permissionState(
        { ...d, enabled: false },
        { ...current, active_key: null, accessibility: false },
      ).ready,
    ).toBe(true);
    expect(
      permissionState(d, { ...current, microphone: "restricted" }),
    ).toMatchObject({ ready: false, resetMic: false });
    expect(
      permissionState(d, { ...current, microphone: "denied" }),
    ).toMatchObject({ ready: false, resetMic: true, ax: false });
  });
  it("offers a localized recovery action in all languages", () => {
    for (const locale of LOCALES.filter((l) => l !== "ru"))
      expect(words(locale)("Восстановить разрешения")).not.toMatch(/[а-яё]/i);
  });
});
