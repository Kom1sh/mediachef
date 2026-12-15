import type { Recipe } from "../lib/types";
import { applicable } from "../lib/search";
import type { Entry } from "./shared";

export const TXT = "transcribe-to-txt";
export const SRT = "transcribe-to-srt";
export function isText(id: string) {
  return id === TXT || id === "video-to-text";
}
export function isSrt(id: string) {
  return id === SRT || id === "video-subtitles-srt";
}

// Keep one visible choice per result. The video-specific recipes and the
// general ones share Whisper settings, but use different output suffixes.
export function resolveTask(id: string, files: Entry[]) {
  const video =
    files.length > 0 && files.every((f) => f.info.media_type === "video");
  if (isText(id)) return video ? "video-to-text" : TXT;
  if (isSrt(id)) return video ? "video-subtitles-srt" : SRT;
  return id;
}

type Metadata = {
  format?: { format_name?: string };
  streams?: Array<{
    codec_type: string;
    codec_name?: string;
    height?: number;
    disposition?: { attached_pic?: number };
  }>;
};
export function accepts(r: Recipe, f: Entry) {
  if (!applicable(r, f.info.media_type)) return false;
  if (r.id === "custom-ffmpeg") return true;
  if (!f.info.duration_s) return false;
  const raw = f.info.raw as Metadata;
  const audio = raw.streams?.find((s) => s.codec_type === "audio");
  const video = raw.streams?.find(
    (s) => s.codec_type === "video" && !s.disposition?.attached_pic,
  );
  if (
    (r.engine === "whisper" ||
      r.id === "extract-audio-mp3" ||
      r.id === "remove-audio") &&
    !audio
  )
    return false;
  if (r.id === "convert-mp3-wav") return audio?.codec_name === "mp3";
  if (r.id === "convert-mp4-mkv")
    return (
      !!raw.format?.format_name?.split(",").includes("mp4") &&
      /\.mp4$/i.test(f.name)
    );
  if (r.id === "resize-720p" && video?.height && video.height <= 720)
    return false;
  return true;
}

export function visibleTasks(recipes: Recipe[], files: Entry[]) {
  const compatible = recipes.filter(
    (r) =>
      r.id === resolveTask(r.id, files) && files.every((f) => accepts(r, f)),
  );
  const priority = (id: string) => (isText(id) ? 0 : isSrt(id) ? 1 : 2);
  return compatible.sort((a, b) => priority(a.id) - priority(b.id));
}

export function displayTask(r: Recipe, files: Entry[]) {
  const video = files.every((f) => f.info.media_type === "video");
  const audio = files.every((f) => f.info.media_type === "audio");
  const media =
    files.length === 0 || (!video && !audio)
      ? "Видео и аудио"
      : video
        ? "Видео"
        : "Аудио";
  if (isText(r.id)) return media + " в текст";
  if (isSrt(r.id)) return "Субтитры SRT";
  if (r.id === "transcribe-to-vtt") return "Субтитры WebVTT";
  if (r.id === "transcribe-to-json") return "Расшифровка с таймкодами в JSON";
  if (r.id === "compress-video-size") return "Сжать видео до нужного размера";
  return r.title.ru || r.title.en;
}
