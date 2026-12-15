import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { load } from "js-yaml";
import { resolveTask, visibleTasks, TXT, SRT } from "./tasks";
import type { Recipe } from "../lib/types";
import type { Entry } from "./shared";
const recipes = readdirSync("../recipes")
  .filter((f) => f.endsWith(".yaml"))
  .map((f) => load(readFileSync("../recipes/" + f, "utf8")) as Recipe);
function sample(
  name: string,
  v: boolean,
  a: string | null,
  height = 1080,
): Entry {
  return {
    name,
    path: name,
    info: {
      duration_s: 30,
      size_bytes: 123,
      summary: "",
      media_type: v ? "video" : "audio",
      raw: {
        format: { format_name: v ? "mov,mp4,m4a,3gp,3g2,mj2" : a },
        streams: [
          ...(v ? [{ codec_type: "video", height }] : []),
          ...(a ? [{ codec_type: "audio", codec_name: a }] : []),
        ],
      },
    },
  };
}
const mp3 = sample("song.mp3", false, "mp3"),
  wav = sample("talk.wav", false, "pcm_s16le"),
  video = sample("clip.mp4", true, "aac"),
  silent = sample("mute.mp4", true, null);
const available = (...f: Entry[]) => visibleTasks(recipes, f).map((r) => r.id);
describe("file-aware first run", () => {
  it("shows transcription before compression with no duplicate shortcuts", () => {
    expect(recipes.length).toBe(19);
    expect(available().slice(0, 2)).toEqual([TXT, SRT]);
    expect(
      available().filter(
        (x) => x.endsWith("-txt") && !x.startsWith("translate"),
      ),
    ).toEqual([TXT]);
  });
  it("prioritizes the right recipe for video and mixed imports", () => {
    expect(available(video).slice(0, 2)).toEqual([
      "video-to-text",
      "video-subtitles-srt",
    ]);
    expect(available(video)).not.toContain("transcribe-to-srt");
    expect(available(video, mp3).slice(0, 2)).toEqual([TXT, SRT]);
    expect(resolveTask("video-to-text", [video, wav])).toBe(TXT);
    expect(resolveTask(SRT, [video])).toBe("video-subtitles-srt");
    expect(resolveTask("video-to-text", [])).toBe(TXT);
  });
  it("omits unsupported operations entirely for MP3 and WAV", () => {
    expect(available(mp3)).toContain("convert-mp3-wav");
    expect(available(wav)).not.toContain("convert-mp3-wav");
    for (const op of [
      "compress-video-size",
      "extract-audio-mp3",
      "video-to-gif",
      "trim-lossless",
      "video-burn-subtitles",
      "convert-mp4-mkv",
    ])
      expect(available(mp3)).not.toContain(op);
  });
  it("checks streams, container and resolution rather than trusting a suffix", () => {
    expect(
      available(silent).every(
        (id) => !recipes.find((r) => r.id === id && r.engine === "whisper"),
      ),
    ).toBe(true);
    expect(available(silent)).not.toContain("extract-audio-mp3");
    expect(available(silent)).not.toContain("remove-audio");
    expect(available(mp3, silent)).toEqual(["custom-ffmpeg"]);
    expect(available(sample("clip.mov", true, "aac", 720))).not.toContain(
      "convert-mp4-mkv",
    );
    expect(available(sample("small.mp4", true, "aac", 480))).not.toContain(
      "resize-720p",
    );
  });
  it("checks every member regardless of order, restoring actions on removal", () => {
    expect(available(mp3, video)).toEqual(available(video, mp3));
    expect(available(wav, video)).not.toContain("trim-lossless");
    expect(available(video)).toContain("trim-lossless");
    expect(available(silent, video)).not.toContain("video-to-text");
  });
});
