import { describe, expect, it } from "vitest";
import { mergeJobs, problemText, retryInputs } from "./Jobs";
import type { JobView } from "../lib/types";
import { words } from "./words";
import { LOCALES } from "../lib/i18n";
const job: JobView = {
  id: 1,
  status: "done",
  input: "a",
  output: "a.small.mp4",
  kind: "ffmpeg",
  recipe_id: "compress-video-size",
  percent: 100,
};
describe("Studio queue", () => {
  it("only retries rejected or cancelled files", () => {
    expect([
      ...retryInputs([
        job,
        { ...job, id: -1, input: "b", status: "error" },
        { ...job, id: 4, input: "c", status: "cancelled" },
      ]),
    ]).toEqual(["b", "c"]);
    expect(retryInputs([job]).size).toBe(0);
  });
  it("keeps terminal states when the job list races with events", () => {
    const failed = { ...job, id: -1, status: "error" as const };
    expect(
      mergeJobs({ 1: job, [-1]: failed }, [{ ...job, status: "queued" }]),
    ).toEqual({ 1: job, [-1]: failed });
  });
  it("explains early refusals", () => {
    expect(
      problemText(
        "the file is already 4.4 MB — within the 10 MB target, there is nothing to compress",
      ),
    ).toContain("10 МБ");
    expect(problemText("No speech detected in the file.")).toContain("Речь");
    expect(problemText("no_speech: nothing recognisable")).toContain("Речь");
  });
  it.each(LOCALES)("localizes the new workspace in %s", (locale) => {
    const w = words(locale);
    for (const text of [
      "Рецепты",
      "В текст",
      "Субтитры",
      "Голосовой ввод",
      "Выбрать файлы",
      "Все рецепты",
      "Два нажатия",
      "Закрыть",
    ]) {
      expect(w(text).length).toBeGreaterThan(0);
      if (locale !== "ru") expect(w(text)).not.toMatch(/[а-яё]/i);
    }
  });
});
