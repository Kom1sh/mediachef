import { useWords } from "./words";
import { JobActions, active, problemText, withinLimit } from "./Jobs";
import { cancelJob } from "../lib/ipc";
import { useLocale, useT } from "../lib/i18n";
import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  ChevronDown,
  Copy,
  File,
  Film,
  Folder,
  FolderOpen,
  Headphones,
  Music,
  Repeat,
  Terminal,
  X,
} from "lucide-react";
import type { JobView, ModelView, Recipe } from "../lib/types";
import { isText } from "./tasks";
import { revealFile } from "../lib/ipc";
import {
  bytes,
  Choice,
  fileName,
  speechLanguages,
  media,
  Modal,
  ordered,
  pad,
  seconds,
  stem,
  time,
  type Entry,
  type Span,
} from "./shared";
export type Params = Record<string, string>;
export function jobArgs(
  op: Recipe,
  input: string,
  params: Params,
  clip: Span | null,
) {
  let values = { ...params };
  if (op.id === "trim-lossless" && clip)
    values = { start: clip[0].toFixed(4), end: clip[1].toFixed(4) };
  return {
    recipeId: op.id,
    input,
    params: values,
    clip: op.id === "custom-ffmpeg" ? null : clip,
  };
}

const status = (j?: JobView) =>
  j
    ? {
        done: "Готово",
        running: Math.round(j.percent) + " %",
        queued: "В очереди",
        cancelled: "Отменено",
        error: "Ошибка",
      }[j.status]
    : "—";
export function Batch({
  focusFile,
  files,
  jobMap,
  remove,
  locked,
  r,
}: {
  files: Entry[];
  jobMap: Map<string, JobView>;
  focusFile: (i: number) => void;
  remove: (i: number) => void;
  locked: boolean;
  r: Recipe;
}) {
  const w = useWords();
  const t = useT();
  return (
    <section id="batch">
      <div className="row spread">
        <h1>
          {w("Очередь") + " "}
          <small>{files.length}</small>
        </h1>
        <p>{w("Файлы целиком")}</p>
      </div>
      <div className="qrow qhead">
        <span>{w("Исходный файл")}</span>
        <span>{w("Результат")}</span>
        <span>{w("Статус")}</span>
        <span />
      </div>
      <div className="qbody">
        {files.map((f, i) => {
          const j = jobMap.get(f.path);
          return (
            <div className="qrow" key={f.path}>
              <span className="row">
                <span className="qpic">
                  {f.info.media_type === "audio" ? (
                    <Music size={20} />
                  ) : (
                    <Film size={20} />
                  )}
                </span>
                <span className="ell" title={f.path}>
                  <button
                    disabled={locked}
                    className="quiet focusFile"
                    onClick={() => focusFile(i)}
                  >
                    {f.name}
                  </button>
                  <small>{bytes(f.info.size_bytes || 0)}</small>
                </span>
              </span>
              <span className="ell" title={j?.output}>
                {j?.status === "done" ? (
                  <button
                    className="quiet focusFile"
                    title={t("showInFinder")}
                    onClick={() => revealFile(j.output)}
                  >
                    {fileName(j.output)}
                  </button>
                ) : j?.error ? (
                  "—"
                ) : j ? (
                  fileName(j.output)
                ) : (
                  stem(f, r)
                )}
              </span>
              <span
                className={
                  withinLimit(j)
                    ? "skip"
                    : j?.status === "error"
                      ? "error"
                      : j?.status === "done"
                        ? "lit"
                        : ""
                }
                title={j?.error ? problemText(j.error, w) : ""}
              >
                {withinLimit(j) ? w("Пропущено") : w(status(j))}
              </span>
              {j && active(j) ? (
                <button
                  title={t("cancel")}
                  className="quiet cancelOne"
                  onClick={() => cancelJob(j.id)}
                >
                  <X size={17} />
                </button>
              ) : (
                <button
                  aria-label={w("Убрать файл") + " " + (i + 1)}
                  className="quiet remove"
                  disabled={locked}
                  onClick={() => remove(i)}
                >
                  <X size={16} />
                </button>
              )}
              {j?.error && (
                <div
                  className={withinLimit(j) ? "problem skip" : "problem error"}
                >
                  {problemText(j.error, w)}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="footnote">
        {w("Нажмите на имя файла для отдельной обработки.") + " "}
      </p>
    </section>
  );
}
export function Options({
  r,
  params: p,
  models,
  change,
  choose,
  disabled,
  entry,
  clip,
  multi,
  listen,
  report,
}: {
  r: Recipe;
  params: Params;
  models: ModelView[];
  change: (p: Params) => void;
  choose: (id: string) => void;
  disabled: boolean;
  entry: Entry;
  clip: Span | null;
  multi: boolean;
  listen: () => void;
  report: (s: string) => void;
}) {
  const w = useWords();
  const [gif, setGif] = useState(""),
    [generating, setGenerating] = useState(false);
  const locale = useLocale();
  const op = r.id,
    d = clip ? clip[1] - clip[0] : entry.info.duration_s || 0,
    m = models.find((x) => x.id === p.model);
  const update = (k: string, v: string) => change({ ...p, [k]: v });
  const tip: Record<string, string> = {
    "compress-video-size": validSize(p)
      ? w("До") +
        " " +
        p.size_mb +
        (" " + w("МБ")) +
        (multi ? " " + w("на файл") : " · H.264 + AAC")
      : w("Введите целое число от 1 до 4000 МБ."),
    "compress-video-crf": w("Меньше CRF — выше качество."),
    "extract-audio-mp3": multi
      ? w("Один MP3 на каждый файл")
      : w("Около") +
        " " +
        bytes(d * parseInt(p.bitrate) * 125) +
        " · " +
        seconds(d),
    "video-to-gif": multi
      ? w("По одному GIF на файл")
      : w("Кадров —") +
        " " +
        Math.round(+p.fps * d) +
        " · " +
        seconds(d) +
        (" " + w("· без звука")),
    "trim-lossless": w(
      "Без перекодирования. Границы могут сместиться до ключевых кадров.",
    ),
    "custom-ffmpeg": w(
      "Укажите {input} и {output}. Команда применяется ко всему файлу.",
    ),
  };
  async function preview() {
    setGenerating(true);
    try {
      setGif(
        await media(entry.path, "gif", { clip, fps: +p.fps, width: +p.width }),
      );
    } catch (e) {
      report(String(e));
    } finally {
      setGenerating(false);
    }
  }
  return (
    <section className="panel" id="options">
      <h2>
        {isText(op) && multi
          ? w("Речь в текст")
          : locale === "ru"
            ? ordered[op][1]
            : r.title[locale] || r.title.en}
      </h2>
      {op.startsWith("compress-video-") && (
        <div className="tabs">
          {["size", "crf"].map((k, i) => (
            <button
              disabled={disabled}
              key={k}
              aria-pressed={op.endsWith(k)}
              onClick={() => choose("compress-video-" + k)}
            >
              {i ? w("По качеству") : w("По размеру")}
            </button>
          ))}
        </div>
      )}
      {r.engine === "whisper" && (
        <>
          <Choice
            id="language"
            label={w("Язык")}
            options={speechLanguages(locale)}
            value={p.language}
            onChange={(v) => update("language", v)}
            disabled={disabled}
          />
          <Choice
            id="model"
            label={w("Модель")}
            value={p.model}
            options={Object.fromEntries(
              models.map((m) => [
                m.id,
                m.id === "large-v3-turbo" ? m.id : "Whisper " + m.id,
              ]),
            )}
            onChange={(v) => update("model", v)}
            disabled={disabled}
          />
        </>
      )}
      {op === "compress-video-size" && (
        <label className="choice">
          {w("Размер, МБ") + " "}
          <span className="control">
            <input
              required
              type="number"
              disabled={disabled}
              id="size"
              min="1"
              max="4000"
              value={p.size_mb}
              onChange={(e) => update("size_mb", e.target.value)}
            />
          </span>
        </label>
      )}
      {r.params
        .filter((x) => x.type === "enum")
        .map((x) => (
          <Choice
            key={x.key}
            id={x.key}
            label={
              (
                {
                  crf: "CRF",
                  bitrate: w("Битрейт"),
                  fps: w("Частота"),
                  width: w("Ширина"),
                } as Params
              )[x.key] ||
              x.label[locale] ||
              x.key
            }
            options={Object.fromEntries(
              (x.values || []).map((v) => [
                v,
                x.key === "bitrate"
                  ? parseInt(v) + (" " + w("кбит/с"))
                  : x.key === "crf"
                    ? v +
                      " · " +
                      (
                        {
                          23: w("Высокое"),
                          28: w("Среднее"),
                          33: w("Низкое"),
                        } as Params
                      )[v]
                    : x.key === "fps"
                      ? v + (" " + w("кадр/с"))
                      : v + " px",
              ]),
            )}
            value={p[x.key]}
            onChange={(v) => update(x.key, v)}
            disabled={disabled}
          />
        ))}
      {op === "custom-ffmpeg" && (
        <label className="expert">
          {w("Аргументы FFmpeg") + " "}
          <textarea
            rows={2}
            id="custom"
            spellCheck={false}
            value={p.cmd}
            disabled={disabled}
            onChange={(e) => update("cmd", e.target.value)}
          />
        </label>
      )}
      <div
        className={
          "fieldhint " +
          (op === "compress-video-size" && !validSize(p) ? "error" : "")
        }
        id="estimate"
      >
        {m
          ? m.installed
            ? isText(op)
              ? multi
                ? w("Отдельный TXT для каждого файла")
                : w("Текст речи без таймкодов · TXT")
              : w("Модель установлена")
            : bytes(m.approx_bytes) + (" " + w("при первом запуске"))
          : tip[op] || r.description[locale] || r.description.en}
      </div>
      {op === "extract-audio-mp3" && !multi && (
        <button id="audition" className="quiet" onClick={listen}>
          <Headphones size={16} />
          {w("Прослушать звук") + " "}
        </button>
      )}
      {op === "video-to-gif" && !multi && (
        <button
          id="checkLoop"
          className="quiet"
          disabled={generating}
          onClick={preview}
        >
          <Repeat size={16} />
          {generating ? w("Подготовка…") : w("Посмотреть цикл")}
        </button>
      )}
      {gif && (
        <Modal title={w("Предпросмотр GIF")} close={() => setGif("")}>
          <img id="previewgif" src={gif} alt={w("Предпросмотр")} />
          <p>
            {p.width} px · {p.fps}
            {" " + w("кадр/с ·")} {d > 10 ? w("первые 10 с") : seconds(d)}
          </p>
        </Modal>
      )}
    </section>
  );
}
export const validSize = (p: Params) =>
  Number.isInteger(+p.size_mb) && +p.size_mb > 0 && +p.size_mb <= 4000;
export function Output({
  files,
  r,
  p,
  clip,
  index,
  jobs,
  busy,
  folder,
  setFolder,
  start,
  cancel,
  report,
  reset,
}: {
  files: Entry[];
  r: Recipe;
  p: Params;
  clip: Span | null;
  index: number;
  jobs: JobView[];
  busy: boolean;
  folder: string;
  setFolder: () => void;
  start: () => void;
  cancel: () => void;
  report: (v: string) => void;
  reset: () => void;
}) {
  const w = useWords();
  const t = useT();
  const locale = useLocale();
  const multi = files.length > 1,
    running = jobs.some(active),
    done = jobs.length > 0 && !running && !busy;
  const completed = jobs.filter((j) => j.status === "done"),
    failed = jobs.filter((j) => j.status === "error");
  const skipped = failed.length > 0 && failed.every(withinLimit);
  const focus =
    jobs.find((j) => j.status === "running") || completed[0] || jobs[0];
  const percent = Math.round(
    jobs.reduce((s, j) => s + (active(j) ? j.percent : 100), 0) / files.length,
  );
  const [transcript, setTranscript] = useState<{
    name: string;
    text: string;
  }>();
  async function readText(job: JobView) {
    try {
      const text = await invoke<string>("studio_text", { id: job.id });
      setTranscript({ name: fileName(job.output), text });
    } catch (e) {
      report(String(e));
    }
  }
  const [more, setMore] = useState(false),
    [cmd, setCmd] = useState(""),
    [errors, setErrors] = useState(false);
  const request = useRef(0);
  useEffect(() => {
    setMore(false);
    request.current++;
  }, [p, r, files, clip?.[0], clip?.[1]]);
  const label = multi
    ? done
      ? "" + completed.length + (" " + w("из") + " ") + files.length
      : w("Файлов ·") + " " + files.length
    : index < 0 || !clip
      ? w("Весь файл")
      : w("Фрагмент") +
        " " +
        pad(index + 1) +
        " · " +
        seconds(clip[1] - clip[0]);
  const out = focus?.output
    ? fileName(focus.output)
    : done
      ? files[0].name
      : stem(files[0], r);
  async function details() {
    setMore(true);
    setCmd("");
    const seq = ++request.current;
    try {
      const args = await invoke<string[]>(
        "preview",
        jobArgs(r, files[0].path, p, clip),
      );
      if (request.current === seq)
        setCmd(
          (r.engine === "ffmpeg" ? "ffmpeg " : "") +
            args.map((x) => (/\s/.test(x) ? JSON.stringify(x) : x)).join(" "),
        );
    } catch (e) {
      if (request.current === seq) setCmd(String(e));
    }
  }
  return (
    <section className="panel" id="output" aria-live="polite">
      <small>
        {done && skipped ? (
          (multi ? w("Готово") + " " + label + " · " : "") +
          w("Пропущено") +
          " " +
          failed.length
        ) : (
          <>
            {done
              ? failed.length
                ? w("Есть ошибки")
                : completed.length === files.length
                  ? w("Готово")
                  : w("Остановлено")
              : running
                ? w("Обработка")
                : w("Результат")}{" "}
            · {label}
          </>
        )}
      </small>
      <div className="row">
        <File size={17} />
        <span className="ell" id="outName" title={focus?.output || out}>
          {out}
        </span>
        {(done ? completed.length : files.length) > 1
          ? " + " + ((done ? completed.length : files.length) - 1)
          : ""}
      </div>
      {busy || running ? (
        <>
          <progress max="100" value={percent} />
          <button id="cancel" onClick={cancel}>
            {w("Отменить ·") + " "}
            {percent}%
          </button>
        </>
      ) : done ? (
        <>
          {failed.length > 0 && (
            <button
              className={skipped ? "quiet" : "error"}
              onClick={() => setErrors(true)}
            >
              {skipped
                ? w("Подробности") + " · "
                : w("Показать ошибки ·") + " "}
              {failed.length}
            </button>
          )}
          {completed.length > 0 && r.output.ext === "txt" ? (
            <div className="open-text">
              <button
                id="openText"
                className="primary"
                onClick={() => readText(completed[0])}
              >
                {w("Открыть текст") + " "}
              </button>
              <button
                id="view"
                aria-label={w("Открыть папку")}
                title={w("Открыть папку")}
                onClick={() =>
                  revealFile(completed[0].output).catch((e) =>
                    report(String(e)),
                  )
                }
              >
                <FolderOpen size={18} />
              </button>
            </div>
          ) : (
            completed.length > 0 && (
              <button
                className="primary"
                id="view"
                onClick={() =>
                  revealFile(completed[0].output).catch((e) =>
                    report(String(e)),
                  )
                }
              >
                <FolderOpen size={18} />
                {w("Открыть папку") + " "}
              </button>
            )
          )}
          <div className="row spread">
            <button id="again" className="quiet" onClick={start}>
              {failed.length || jobs.some((j) => j.status === "cancelled")
                ? t("retryN", { n: files.length - completed.length })
                : t("retryOne")}
            </button>
            <button className="quiet" onClick={reset}>
              {w("К параметрам") + " "}
            </button>
          </div>
        </>
      ) : (
        <>
          <button id="folder" title={folder} onClick={setFolder}>
            <Folder size={17} />
            <span className="ell">{folder}</span>
            <span className="space" />
            <ChevronDown size={16} />
          </button>
          <button
            className="primary"
            id="go"
            onClick={start}
            disabled={
              (r.id === "compress-video-size" && !validSize(p)) ||
              (r.id === "custom-ffmpeg" &&
                (!p.cmd.includes("{input}") || !p.cmd.includes("{output}")))
            }
          >
            {locale === "ru" ? ordered[r.id][2] : r.title[locale] || r.title.en}
          </button>
          <button className="quiet" id="more" onClick={details}>
            <Terminal size={15} />
            {w("Подробнее") + " "}
          </button>
        </>
      )}
      {transcript && (
        <Modal title={w("Расшифровка")} close={() => setTranscript(undefined)}>
          {completed.length > 1 ? (
            <Choice
              label={w("Файл")}
              id="readFile"
              value={String(
                completed.find((j) => fileName(j.output) === transcript.name)
                  ?.id,
              )}
              options={Object.fromEntries(
                completed.map((j) => [j.id, fileName(j.output)]),
              )}
              onChange={(id) =>
                readText(completed.find((j) => j.id === Number(id))!)
              }
            />
          ) : (
            <small>{transcript.name}</small>
          )}
          <pre id="textResult">{transcript.text}</pre>
          <button
            className="primary"
            onClick={async (e) => {
              const el = e.currentTarget;
              try {
                await navigator.clipboard.writeText(transcript.text);
                el.textContent = w("Скопировано");
              } catch {
                el.textContent = w("Выделите текст и нажмите ⌘C");
              }
            }}
          >
            <Copy size={17} />
            {w("Скопировать текст") + " "}
          </button>
        </Modal>
      )}
      {more && (
        <Modal title={w("Сведения об обработке")} close={() => setMore(false)}>
          <p>
            {files[0].name} → {out}
          </p>
          <p>{clip ? time(clip[0]) + " – " + time(clip[1]) : label}</p>
          <details>
            <summary>{w("Предпросмотр команды")}</summary>
            <pre>{cmd || w("Подготовка…")}</pre>
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(cmd)
                  .then(() => setMore(false))
                  .catch(() => setMore(false))
              }
            >
              <Copy size={16} />
              {w("Скопировать") + " "}
            </button>
          </details>
        </Modal>
      )}
      {errors && (
        <Modal
          title={skipped ? w("Пропущено") : w("Ошибки обработки")}
          close={() => setErrors(false)}
        >
          {failed.map((j) => (
            <div key={j.id}>
              <b>{fileName(j.input)}</b>
              <p>{problemText(j.error || "", w)}</p>
              <JobActions job={j} />
              <details>
                <summary>{w("Подробности")}</summary>
                <pre>{j.error_detail}</pre>
              </details>
            </div>
          ))}
        </Modal>
      )}
    </section>
  );
}
