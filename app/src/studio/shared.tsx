import { makeT, type Locale } from "../lib/i18n";
import { useWords } from "./words";
import { isEscape } from "./escape";
import { useEffect, useRef, type ReactNode } from "react";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import {
  AudioLines,
  Captions,
  ChevronDown,
  FileMusic,
  FileText,
  FileVideoCamera,
  Images,
  Languages,
  Scissors,
  Shrink,
  Terminal,
  VolumeX,
  X,
  Scaling,
  Braces,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { ProbeInfo, Recipe } from "../lib/types";
import { size } from "../lib/format";

export interface Entry {
  path: string;
  name: string;
  info: ProbeInfo;
}
export type Span = [number, number];
export type Selection = { spans: Span[]; index: number };
export const initial = (d: number, sample = false): Selection => ({
  spans:
    sample && d >= 24.9
      ? [
          [0, 6.52],
          [6.52, 15.12],
          [15.12, d],
        ]
      : [[0, d]],
  index: -1,
});
export const fileName = (p: string) => p.split(/[\\/]/).pop() || p;
const rus = () =>
  typeof document === "undefined" || document.documentElement.lang === "ru";
export const bytes = (b: number) =>
  size(
    b,
    rus() ? { kb: "КБ", mb: "МБ", gb: "ГБ" } : { kb: "KB", mb: "MB", gb: "GB" },
  );
export const pad = (n: number) => String(n).padStart(2, "0");
export const time = (s: number, short = false) => {
  const t = Math.round(s * 1000);
  return (
    pad(Math.floor(t / 60000)) +
    ":" +
    pad(Math.floor(t / 1000) % 60) +
    (short ? "" : "." + String(t % 1000).padStart(3, "0"))
  );
};
export const seconds = (s: number) =>
  rus() ? s.toFixed(2).replace(".", ",") + " с" : s.toFixed(2) + " s";
export const stem = (f: Entry, r: Recipe) =>
  f.name.replace(/\.[^.]*$/, "") +
  "." +
  (r.output.suffix || r.id) +
  "." +
  r.output.ext;
export const languages: Record<string, string> = {
  auto: "Автоопределение",
  ru: "Русский",
  en: "Английский",
  de: "Немецкий",
  fr: "Французский",
  es: "Испанский",
  it: "Итальянский",
  pt: "Португальский",
  pl: "Польский",
  uk: "Украинский",
  kk: "Казахский",
  zh: "Китайский",
  ja: "Японский",
  ar: "Арабский",
  tr: "Турецкий",
  hi: "Хинди",
  ko: "Корейский",
};
export function speechLanguages(locale: Locale) {
  if (locale === "ru") return languages;
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return Object.fromEntries(
    Object.keys(languages).map((id) => [
      id,
      id === "auto" ? makeT(locale)("optLangAuto") : names.of(id) || id,
    ]),
  );
}
export const ordered: Record<string, [LucideIcon, string, string]> = {
  "compress-video-size": [Shrink, "Сжатие видео", "Сжать видео"],
  "trim-lossless": [Scissors, "Обрезка видео", "Сохранить фрагмент"],
  "extract-audio-mp3": [AudioLines, "Извлечение MP3", "Извлечь MP3"],
  "video-to-gif": [Images, "Видео в GIF", "Создать GIF"],
  "video-subtitles-srt": [Captions, "Субтитры к видео", "Создать SRT"],
  "convert-mp4-mkv": [FileVideoCamera, "MP4 в MKV", "Сохранить MKV"],
  "compress-video-crf": [SlidersHorizontal, "Сжатие видео", "Сжать видео"],
  "remove-audio": [VolumeX, "Удаление звука", "Убрать звук"],
  "resize-720p": [Scaling, "Разрешение 720p", "Уменьшить до 720p"],
  "convert-mp3-wav": [FileMusic, "MP3 в WAV", "Сохранить WAV"],
  "video-to-text": [FileText, "Видео в текст", "Создать TXT"],
  "transcribe-to-srt": [Captions, "Аудио в SRT", "Создать SRT"],
  "transcribe-to-vtt": [Captions, "Субтитры WebVTT", "Создать WebVTT"],
  "video-burn-subtitles": [Captions, "Вшивание субтитров", "Вшить субтитры"],
  "transcribe-to-txt": [FileText, "Аудио в текст", "Создать TXT"],
  "transcribe-to-json": [Braces, "JSON с таймкодами", "Экспортировать JSON"],
  "translate-to-en-srt": [Languages, "Английские субтитры", "Перевести в SRT"],
  "translate-to-en-txt": [
    Languages,
    "Перевод на английский",
    "Перевести в TXT",
  ],
  "custom-ffmpeg": [Terminal, "Своя команда FFmpeg", "Запустить FFmpeg"],
};
export const ids = Object.keys(ordered);
export function Choice({
  id,
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  options: Record<string, string>;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="choice">
      {label}
      <span className="control">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          {Object.entries(options).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
  kind,
  icon,
  subtitle,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  kind?: string;
  icon?: ReactNode;
  subtitle?: string;
}) {
  const w = useWords();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    (el.querySelector<HTMLInputElement>("input[type=search]") ?? el).focus({
      preventScroll: true,
    });
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      data-kind={kind}
      tabIndex={-1}
      className={wide ? "library" : ""}
      onKeyDownCapture={(e) => {
        if (!isEscape(e.nativeEvent)) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row modalHead">
        {icon}
        <div className="modalTitle">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <button
          className="quiet modalClose"
          onClick={close}
          aria-label={w("Закрыть")}
          title={w("Закрыть (Esc)")}
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export async function media(
  path: string,
  kind: string,
  extra: Record<string, unknown> = {},
) {
  const file = await invoke<string>("studio_preview", { path, kind, ...extra });
  return convertFileSrc(file);
}
export function videoMeta(f: Entry) {
  const streams =
    (
      f.info.raw as {
        streams?: {
          codec_type: string;
          width: number;
          height: number;
          avg_frame_rate: string;
        }[];
      }
    ).streams || [];
  const v = streams.find((x) => x.codec_type === "video" && x.width);
  const [n, d] = (v?.avg_frame_rate || "").split("/").map(Number);
  const fps = n / d || 30;
  return {
    audio: streams.some((x) => x.codec_type === "audio"),
    fps,
    summary:
      (f.info.media_type === "video" && v
        ? v.width +
          " × " +
          v.height +
          " · " +
          Math.round(fps * 100) / 100 +
          (rus() ? " кадр/с" : " fps")
        : f.info.media_type === "audio"
          ? rus()
            ? "Аудио"
            : "Audio"
          : f.info.media_type.toUpperCase()) +
      " · " +
      bytes(f.info.size_bytes || 0),
  };
}
