import { PermissionCheck, usePermissionCheck } from "./PermissionCheck";
import { words } from "./words";
import { JobList, mergeJobs, active, retryInputs } from "./Jobs";
import { appStorage, recordJobDone } from "../lib/ask";
import { Preferences, Reminder, notifyDone } from "./Preferences";
import { UpdatePrompt } from "./UpdatePrompt";
import { useUpdater } from "../lib/useUpdater";
import { LocaleProvider, resolveLocale, makeT, localeDir } from "../lib/i18n";
import { applyTheme } from "../lib/theme";
import { ListChecks, File as FileIcon } from "lucide-react";

import { escapeAction, isEscape } from "./escape";
import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  AudioLines,
  FileText,
  FileMusic,
  Music,
  Languages,
  BrainCircuit,
  Captions,
  Film,
  FolderOpen,
  Images,
  LayoutGrid,
  MousePointerClick,
  BookOpen,
  ChevronDown,
  Trash2,
  Mic,
  Plus,
  Scissors,
  Settings,
  Shrink,
  X,
  Check,
  ArrowLeft,
} from "lucide-react";
import * as ipc from "../lib/ipc";
import type { AppSettings, Recipe, ModelView, JobView } from "../lib/types";
import { accepts, visibleTasks, resolveTask, TXT, SRT } from "./tasks";
import {
  bytes,
  fileName,
  ids,
  initial,
  media,
  Modal,
  videoMeta,
  type Entry,
  type Selection,
  type Span,
} from "./shared";
import { Player, Segments } from "./Player";
import { AutoPick, Home, Catalog } from "./Catalog";
import { Voice } from "./Voice";
import { Options, Output, Batch, jobArgs, type Params } from "./Operations";
import "./desk.css";
import "./tokens.css";
import "./workspace.css";
import "./native.css";
import "./home.css";
import "./restore.css";
import "./dialogs.css";

type Dialog =
  | "catalog"
  | "jobs"
  | "recipes"
  | "folder"
  | "models"
  | "prefs"
  | "download"
  | "clear"
  | "closeFile"
  | "removeModel"
  | "add";
const shortcuts = [
  ["auto", MousePointerClick, "Авто"],
  [TXT, FileText, "В текст"],
  [SRT, Captions, "Субтитры"],
  [ids[0], Shrink, "Сжатие"],
  [ids[1], Scissors, "Обрезка"],
  [ids[2], AudioLines, "MP3"],
  [ids[3], Images, "GIF"],
  ["convert-mp3-wav", FileMusic, "В WAV"],
  ["translate-to-en-txt", Languages, "Перевод"],
  ["voice", Mic, "Диктовка"],
  ["catalog", LayoutGrid, "Все задачи"],
] as const;
const defaults = (r: Recipe) =>
  Object.fromEntries(r.params.map((x) => [x.key, String(x.default ?? "")]));
export default function Studio() {
  const [recipes, setRecipes] = useState<Recipe[]>([]),
    [settings, setSettings] = useState<AppSettings>(),
    [models, setModels] = useState<ModelView[]>([]);
  const [shelf, setShelf] = useState<Entry[]>([]);
  const [os, setOS] = useState("ru");
  const locale = resolveLocale(settings?.language || "ru", os);
  const t = makeT(locale);
  const w = words(locale);
  const updater = useUpdater();
  const access = usePermissionCheck(
    settings?.dictation,
    updater.current,
    models.some((m) => m.installed),
  );
  const [ask, setAsk] = useState(false);
  const seen = useRef(new Set<number>());
  const starts = useRef(new Map<number, number>());
  const rejectedId = useRef(-1);
  const [files, setFiles] = useState<Entry[]>([]),
    [op, setOp] = useState(TXT),
    [params, setParams] = useState<Record<string, Params>>({});
  const [sel, setSel] = useState(initial(0)),
    [point, setPoint] = useState(0),
    [strip, setStrip] = useState(""),
    [wave, setWave] = useState("");
  const [autoStage, setAutoStage] = useState<"off" | "choose" | "edit">("off");
  const picking = autoStage === "choose";
  const initialSpans = useRef<Span[]>([]);
  const [voiceText, setVoiceText] = useState("");
  const [voice, setVoice] = useState(false),
    [voiceBusy, setVoiceBusy] = useState(false),
    [loading, setLoading] = useState(false);
  const [panel, setPanel] = useState<Dialog>(),
    [notice, setNotice] = useState(""),
    [problem, setProblem] = useState("");
  const [history, setHistory] = useState<Record<number, JobView>>({}),
    [batch, setBatch] = useState<number[]>([]),
    [enqueuing, setEnqueuing] = useState(false);
  const [downloads, setDownloads] = useState<Record<string, number>>({}),
    [remove, setRemove] = useState("");
  const player = useRef<HTMLVideoElement>(null),
    lastTimer = useRef(0),
    cancelled = useRef(false),
    runningIds = useRef<number[]>([]);
  const overlayActive = useRef(false);
  const [dictating, setDictating] = useState(false);
  const canDrop = useRef(false),
    importing = useRef(false);
  const importRef = useRef<(paths: string[]) => void>(() => {}),
    resume = useRef<{ model: string; fn: () => void } | null>(null);
  const available = useMemo(
    () => visibleTasks(recipes, files),
    [recipes, files],
  );
  const rail = shortcuts.flatMap(([task, icon, label]) => {
    if (task === "catalog" && !voice && (!files.length || picking)) return [];

    if (
      (task === "convert-mp3-wav" || task === "translate-to-en-txt") &&
      (!files.length || files.every((f) => f.info.media_type === "video"))
    )
      return [];
    const id = resolveTask(task, files);
    if (
      task !== "auto" &&
      task !== "catalog" &&
      task !== "voice" &&
      !available.some((r) => r.id === id)
    )
      return [];
    return [
      [
        id,
        icon,
        task === "catalog" && files.length
          ? files.length === 1
            ? w("Для файла")
            : w("Для файлов")
          : label,
      ] as const,
    ];
  });
  const selected = recipes.find((x) => x.id === op),
    first = files[0],
    multi = files.length > 1;
  const jobs = batch.map((id) => history[id]).filter(Boolean);
  const processing =
    enqueuing || jobs.length < batch.length || jobs.some(active);
  const allJobs = Object.values(history).reverse();
  const pendingCount = allJobs.filter(active).length;
  const canImport = !enqueuing && !loading && !voiceBusy;
  const locked = processing || loading || voiceBusy;
  const updateBusy =
    locked ||
    dictating ||
    pendingCount > 0 ||
    Object.keys(downloads).length > 0 ||
    models.some((m) => m.downloading);
  const showUpdate =
    updater.prompt === "manual" ||
    (updater.prompt === "auto" &&
      !panel &&
      !updateBusy &&
      !files.length &&
      !voice);
  const showAccess =
    access.dialog &&
    !panel &&
    !showUpdate &&
    (access.dialog === "manual" || (!updateBusy && !first));
  canDrop.current = canImport && !!selected;
  useEffect(() => {
    function menu(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.code === "KeyK" &&
        !locked &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        player.current?.pause();
        setPanel("recipes");
      }
    }
    window.addEventListener("keydown", menu);
    return () => window.removeEventListener("keydown", menu);
  }, [locked]);
  const report = useCallback((msg: string) => {
    setNotice(msg);
    clearTimeout(lastTimer.current);
    lastTimer.current = window.setTimeout(() => setNotice(""), 5500);
  }, []);
  const reset = () => setBatch([]);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = localeDir(locale);
  }, [locale]);
  useEffect(() => {
    if (!settings) return;
    const mode = settings.theme;
    const match = matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      applyTheme(mode === "system" ? (match.matches ? "dark" : "light") : mode);
    apply();
    match.addEventListener("change", apply);
    try {
      localStorage.setItem("mc-theme", mode);
    } catch {}
    return () => match.removeEventListener("change", apply);
  }, [settings?.theme]);
  const close = () => setPanel(undefined);
  const saveChain = useRef(Promise.resolve());
  async function save(s: AppSettings) {
    setSettings(s);
    const pending = saveChain.current.then(() => ipc.setSettings(s));
    saveChain.current = pending.then(
      () => {},
      () => {},
    );
    try {
      const saved = await pending;
      setSettings((x) => (x === s ? saved : x));
    } catch (e) {
      report(String(e));
      void ipc.getSettings().then(setSettings);
    }
  }
  useEffect(() => {
    let disposed = false;
    const put = (list: JobView[]) => {
      if (disposed) return;
      for (const j of list)
        if (j.status === "running" && !starts.current.has(j.id))
          starts.current.set(j.id, Date.now());
      setHistory((last) => mergeJobs(last, list));
    };
    void ipc
      .systemLocale()
      .then(setOS)
      .catch(() => {});
    void ipc
      .listJobs()
      .then(put)
      .catch((e) => report(String(e)));
    Promise.all([ipc.getRecipes(), ipc.getSettings(), ipc.getModels()])
      .then(([catalog, s, m]) => {
        if (disposed) return;
        setRecipes(
          catalog
            .filter((x) => ids.includes(x.id))
            .sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
        );
        setSettings(s);
        setModels(m);
      })
      .catch((e) => setProblem(String(e)));
    const subs = [
      listen<boolean>("dictation:active", ({ payload }) => {
        overlayActive.current = payload;
        if (!disposed) setDictating(payload);
      }),

      getCurrentWebview().onDragDropEvent(({ payload: e }) => {
        if (disposed) return;
        const ready =
          canDrop.current && !document.querySelector("dialog[open]");
        if (e.type === "enter" || e.type === "over")
          document.body.classList.toggle("over", ready);
        if (e.type === "drop" || e.type === "leave")
          document.body.classList.remove("over");
        if (e.type === "drop" && ready) importRef.current(e.paths);
      }),
      ipc.onJobUpdate((j) => {
        put([j]);
        if (j.status !== "done" || seen.current.has(j.id)) return;
        seen.current.add(j.id);
        void ipc.getSettings().then((s) => {
          if (
            !s.output_dir?.includes("MediaChef-check-") &&
            recordJobDone(appStorage)
          )
            setAsk(true);
          if (s.notifications && !document.hasFocus()) {
            void getCurrentWindow()
              .setTitle(
                w("Готово ·") + " " + fileName(j.output) + " — MediaChef",
              )
              .catch(() => {});
            void notifyDone(fileName(j.output), s);
          }
        });
      }),
      ipc.onModelProgress((p) => {
        setDownloads((old) => {
          const next = { ...old };
          if (p.done) delete next[p.id];
          else next[p.id] = p.percent;
          return next;
        });
        if (!p.done) return;
        void ipc.getModels().then((m) => {
          setModels(m);
          const next = resume.current;
          if (next?.model === p.id) {
            resume.current = null;
            close();
            if (!p.error && m.some((x) => x.id === p.id && x.installed))
              next.fn();
          }
        });
        if (p.error)
          report(p.error === "cancelled" ? w("Загрузка отменена") : p.error);
      }),
    ];
    const focus = () => {
      void getCurrentWindow()
        .setTitle("MediaChef")
        .catch(() => {});
    };
    window.addEventListener("focus", focus);
    return () => {
      disposed = true;
      window.removeEventListener("focus", focus);
      for (const s of subs) s.then((f) => f()).catch(() => {});
    };
  }, [report]);
  useEffect(() => {
    if (!processing && !pendingCount) return;
    let valid = true;
    const id = setInterval(() => {
      void ipc.listJobs().then((list) => {
        if (valid) setHistory((v) => mergeJobs(v, list));
      });
    }, 500);
    return () => {
      valid = false;
      clearInterval(id);
    };
  }, [processing, pendingCount]);
  useEffect(() => {
    if (!first || multi) return;
    let stale = false;
    if (first.info.media_type === "video")
      media(first.path, "frames")
        .then((v) => {
          if (!stale) setStrip(v);
        })
        .catch(() => {});
    if (videoMeta(first).audio)
      media(first.path, "wave")
        .then((v) => {
          if (!stale) setWave(v);
        })
        .catch(() => {});
    return () => {
      stale = true;
    };
  }, [first, multi]);
  useEffect(() => {
    document.body.dataset.operation = op === ids[2] ? "2" : op;
  }, [op]);
  function replaceFiles(list: Entry[], demo = false, requested = op) {
    if (!list.length) setShelf([]);
    const entry = list[0],
      d = entry?.info.duration_s || 0;
    const next = initial(d, demo && list.length === 1);
    const auto = autoStage !== "off" && requested === op;
    if (auto) setAutoStage("choose");
    if (
      !auto &&
      list.length === 1 &&
      demo &&
      [ids[1], ids[3]].includes(op) &&
      next.spans.length > 1
    )
      next.index = 1;
    setPoint(demo ? Math.min(7.3, d) : 0);
    initialSpans.current = next.spans;
    setSel(next);
    reset();
    setFiles(list);
    setVoice(false);
    setStrip("");
    setWave("");
    close();
    if (!list.length) {
      setOp(TXT);
      setNotice("");
      return;
    }
    const options = visibleTasks(recipes, list);
    if (auto) {
      setOp(options[0].id);
      return;
    }
    const preferred = resolveTask(requested, list);
    if (options.some((r) => r.id === preferred)) {
      setOp(preferred);
      return;
    }
    const fallback =
      options.find((r) => r.id === resolveTask(TXT, list)) ||
      options.find((r) => r.id === "trim-lossless") ||
      options[0];
    setOp(fallback.id);
    if (list.some((f) => f.info.media_type === "video" && !videoMeta(f).audio))
      report(
        w(
          "В видео нет звуковой дорожки. Доступны задачи без распознавания речи.",
        ),
      );
    else report(w("Показаны действия, подходящие для выбранных файлов."));
  }
  async function add(paths: string[], demo = false, replacement?: Recipe) {
    if (!canImport || importing.current || !paths.length) return;
    const incoming = [...new Set(paths)].filter(
      (path) =>
        processing || replacement || !files.some((f) => f.path === path),
    );
    if (!incoming.length) return report(w("Файл уже открыт"));
    importing.current = true;
    setNotice("");
    setLoading(true);
    try {
      const list: Entry[] = [];
      const skipped: string[] = [];
      for (const path of incoming) {
        try {
          const info = await ipc.probeFile(path);
          list.push({ path, info, name: fileName(path) });
        } catch (e) {
          skipped.push(fileName(path));
        }
      }
      if (list.length) {
        if (replacement && list.some((f) => !accepts(replacement, f))) {
          report(
            w("Выберите файлы, подходящие для рецепта «") +
              (replacement.title[locale] || replacement.title.en) +
              "».",
          );
          return;
        }
        // A running batch owns its input snapshot. New files get their own workspace.
        const combined = replacement || processing ? list : [...files, ...list];
        setShelf([]);
        if (replacement) setAutoStage("off");
        replaceFiles(combined, demo, replacement?.id);
      }
      if (skipped.length)
        report(
          w("Не удалось открыть:") +
            " " +
            skipped.slice(0, 3).join(", ") +
            w(". Проверьте формат и доступ к файлу."),
        );
    } finally {
      importing.current = false;
      setLoading(false);
    }
  }
  importRef.current = add;
  const pick = async () => {
    try {
      await add(await ipc.pickFiles());
    } catch (e) {
      report(String(e));
    }
  };
  const example = async (audio = op === "convert-mp3-wav") => {
    try {
      await add(
        [
          await invoke<string>("studio_example", {
            audio,
            fragment: !audio && files.some((f) => f.name === "aurora.mp4"),
          }),
        ],
        true,
      );
    } catch (e) {
      report(String(e));
    }
  };
  async function chooseRecipe(id: string) {
    const recipe = recipes.find((r) => r.id === id);
    if (!recipe || locked) return;
    if (!files.length) {
      setAutoStage("off");
      setOp(id);
      setVoice(false);
      reset();
      close();
      return;
    }
    if (files.every((f) => accepts(recipe, f))) {
      choose(id);
      return;
    }
    try {
      const paths = await ipc.pickFiles();
      if (paths.length) await add(paths, false, recipe);
    } catch (e) {
      report(String(e));
    }
  }
  function choose(id: string, fromRail = false) {
    if (locked) return;
    if (id === "auto") {
      player.current?.pause();
      setVoice(false);
      setAutoStage("choose");
      reset();
      close();
      return;
    }
    if (id === "voice") {
      player.current?.pause();
      setVoice(true);
      return;
    }
    if (id === "catalog") {
      if (voice) setVoice(false);
      else {
        player.current?.pause();
        setPanel("catalog");
      }
      return;
    }
    id = resolveTask(id, files);
    if (!available.some((r) => r.id === id))
      return report(w("Выбранная операция недоступна для этих файлов"));
    if (autoStage !== "off") setAutoStage(first && !fromRail ? "edit" : "off");
    setVoice(false);
    setOp(id);
    reset();
    close();
    if (id === "custom-ffmpeg") setSel((s) => ({ ...s, index: -1 }));
    if (
      [ids[1], ids[3]].includes(id) &&
      sel.index < 0 &&
      sel.spans.length === 3 &&
      first?.name === "aurora.mp4"
    )
      setSel({ ...sel, index: 1 });
  }
  function setRange(s: Selection) {
    if (processing || op === "custom-ffmpeg") return;
    reset();
    setSel(s);
  }
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (!isEscape(e)) return;
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (document.querySelector("dialog[open]") || document.fullscreenElement)
        return;
      if (overlayActive.current) {
        e.preventDefault();
        return;
      }
      const field = document.activeElement;
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLTextAreaElement ||
        field instanceof HTMLSelectElement
      ) {
        e.preventDefault();
        field.blur();
        return;
      }
      if (
        !locked &&
        !voice &&
        !notice &&
        autoStage === "edit" &&
        !batch.length &&
        player.current?.paused !== false
      ) {
        e.preventDefault();
        setAutoStage("choose");
        return;
      }
      const preview = document.querySelector<HTMLMediaElement>(
        "#autoPick video,#autoPick audio",
      );
      if (preview && !preview.paused) {
        e.preventDefault();
        preview.pause();
        return;
      }
      const action = escapeAction({
        notice: !!notice,
        voice,
        busy: locked,
        playing: !!player.current && !player.current.paused,
        results: !!batch.length,
        queue: multi,
        file: !!first,
        selection: !picking && !!first && !multi && sel.index >= 0,
        defaultTask: !picking && op === TXT,
      });
      e.preventDefault();
      switch (action) {
        case "dismiss":
          setNotice("");
          break;
        case "pause":
          player.current?.pause();
          break;
        case "back":
          setVoice(false);
          break;
        case "parameters":
          reset();
          break;
        case "all":
          setRange({ ...sel, index: -1 });
          break;
        case "confirmClear":
          setPanel("clear");
          break;
        case "home":
          if (sel.spans !== initialSpans.current) setPanel("closeFile");
          else if (shelf.length) returnToBatch();
          else replaceFiles([]);
          break;
        case "defaultTask":
          choose(TXT);
          break;
        case "keep":
          break;
      }
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  if (problem)
    return (
      <div className="boot">
        {problem}
        <button onClick={() => location.reload()}>
          {w("Повторить запуск")}
        </button>
      </div>
    );
  if (!settings || !selected) return <div className="boot">MediaChef</div>;
  const s = settings,
    r = selected;
  const p: Params = params[op] || defaults(r);
  if (
    !params[op] &&
    p.model &&
    !models.some((m) => m.id === p.model && m.installed)
  ) {
    p.model = models.find((m) => m.installed)?.id || p.model;
  }
  const clip: Span | null =
    multi || sel.index < 0 || op === "custom-ffmpeg"
      ? null
      : sel.spans[sel.index];
  const folder =
    s.output_mode === "fixed" && s.output_dir
      ? s.output_dir
      : w("Рядом с исходником");
  const model = models.find((m) => m.id === p.model);
  const change = (v: Params) => {
    if (
      !multi ||
      !jobs.some((j) => j.status === "done") ||
      !retryInputs(jobs).size
    )
      reset();
    setParams((last) => ({
      ...last,
      [op]: v,
      ...([TXT, "video-to-text"].includes(op)
        ? { [TXT]: v, "video-to-text": v }
        : [SRT, "video-subtitles-srt"].includes(op)
          ? { [SRT]: v, "video-subtitles-srt": v }
          : {}),
    }));
  };
  const chosen = voice
    ? "voice"
    : picking
      ? "auto"
      : op === "compress-video-crf"
        ? ids[0]
        : rail.some(([id]) => id === resolveTask(op, files))
          ? resolveTask(op, files)
          : "catalog";
  async function download(id: string) {
    try {
      setDownloads((old) => ({ ...old, [id]: 0 }));
      await ipc.downloadModel(id);
    } catch (e) {
      setDownloads((old) => {
        const n = { ...old };
        delete n[id];
        return n;
      });
      resume.current = null;
      report(String(e));
    }
  }
  async function run() {
    if (locked || !available.some((task) => task.id === r.id)) return;
    player.current?.pause();
    if (model && !model.installed) {
      setPanel("download");
      return;
    }
    await submit();
  }
  async function submit() {
    setEnqueuing(true);
    cancelled.current = false;
    const retry = retryInputs(jobs);
    const targets = retry.size ? files.filter((f) => retry.has(f.path)) : files;
    const keep = retry.size
      ? jobs.filter((j) => !retry.has(j.input)).map((j) => j.id)
      : [];
    setBatch(keep);
    runningIds.current = [];
    const ids = [...keep];
    try {
      for (const f of targets) {
        let id: number;
        try {
          if (cancelled.current) throw Error("cancelled");
          id = await invoke<number>("enqueue", jobArgs(r, f.path, p, clip));
          runningIds.current.push(id);
          if (cancelled.current)
            void ipc.cancelJob(id).catch((e) => report(String(e)));
        } catch (e) {
          // An enqueue refusal has no native id. Retain it alongside actual jobs.
          id = rejectedId.current--;
          const skipped = cancelled.current;
          const item: JobView = {
            id,
            recipe_id: r.id,
            input: f.path,
            output: "",
            kind: r.engine === "whisper" ? "whisper" : "ffmpeg",
            status: skipped ? "cancelled" : "error",
            percent: 0,
            error: skipped ? null : String(e),
            error_detail: skipped ? null : String(e),
          };
          setHistory((old) => mergeJobs(old, [item]));
        }
        ids.push(id);
        setBatch([...ids]);
      }
      const list = await ipc.listJobs();
      setHistory((old) => mergeJobs(old, list));
    } catch (e) {
      report(String(e));
    } finally {
      setEnqueuing(false);
    }
  }
  const cancel = () => {
    cancelled.current = true;
    for (const id of runningIds.current)
      void ipc.cancelJob(id).catch((e) => report(String(e)));
  };
  async function pickDir() {
    try {
      const dir = await ipc.pickFolder();
      if (dir) {
        await save({ ...s, output_mode: "fixed", output_dir: dir });
        reset();
        close();
      }
    } catch (e) {
      report(String(e));
    }
  }
  const catalog = (
    <Catalog current={r} recipes={available} files={files} choose={choose} />
  );
  const title: Record<Dialog, string> = {
    jobs: t("queue"),
    recipes: w("Все рецепты"),
    folder: w("Папка сохранения"),
    catalog: files.length
      ? multi
        ? w("Подходит для всех файлов")
        : w("Подходит для файла")
      : w("Все задачи"),
    models: w("Модели Whisper"),
    prefs: t("navSettings"),
    download: w("Модель Whisper") + " " + p.model,
    clear: w("Очистить очередь?"),
    closeFile: w("Закрыть файл?"),
    removeModel: w("Удалить модель") + " " + remove + "?",
    add: w("Добавить в очередь"),
  };
  const otherMedia =
    first &&
    (!first.info.duration_s ||
      !["video", "audio"].includes(first.info.media_type));
  function focusFile(i: number) {
    setShelf(files);
    replaceFiles([files[i]]);
  }
  function returnToBatch() {
    replaceFiles(shelf);
    setShelf([]);
  }
  return (
    <LocaleProvider locale={locale}>
      <header className="row">
        <strong className="row" id="brand">
          <img width={31} height={31} alt="" src="/brand.svg" />
          MediaChef
        </strong>
        <button
          id="recipes"
          title={w("Все рецепты (⌘K)")}
          aria-haspopup="dialog"
          disabled={locked}
          onClick={() => {
            player.current?.pause();
            setPanel("recipes");
          }}
        >
          <BookOpen size={17} />
          {w("Рецепты") + " "}
          <ChevronDown size={16} />
        </button>
        {shelf.length > 0 && (
          <button
            id="backBatch"
            disabled={enqueuing || voiceBusy}
            onClick={returnToBatch}
          >
            <ArrowLeft size={16} />
            {t("queue")} · {shelf.length}
          </button>
        )}
        {first && !multi && !voice && (
          <div id="source" className="row">
            {first.info.media_type === "audio" ? (
              <Music size={18} />
            ) : (
              <Film size={18} />
            )}
            <b id="fileName" title={first.path}>
              {first.name}
            </b>
            <button
              className="quiet"
              id="close"
              disabled={locked}
              onClick={() =>
                sel.spans !== initialSpans.current
                  ? setPanel("closeFile")
                  : shelf.length
                    ? returnToBatch()
                    : replaceFiles([])
              }
              title={w("Закрыть файл и вернуться к выбору задачи")}
            >
              <X size={18} />
            </button>
            <span id="meta">{videoMeta(first).summary}</span>
          </div>
        )}
        <span className="space" />
        {first && !voice && (
          <>
            {multi && (
              <button
                id="queue"
                title={w("Очистить очередь")}
                className="quiet"
                disabled={locked}
                onClick={() => setPanel("clear")}
              >
                <Trash2 size={16} />
                <span>{w("Очистить")}</span>
              </button>
            )}
            <button
              id="add"
              title={w("Добавить файл")}
              disabled={!canImport}
              onClick={() => setPanel("add")}
            >
              <Plus size={18} />
              <span>{w("Добавить файл")}</span>
            </button>
          </>
        )}
        <button
          id="jobs"
          title={t("queue")}
          aria-label={t("queue")}
          onClick={() => setPanel("jobs")}
          className={pendingCount ? "live" : "quiet"}
        >
          <ListChecks size={19} />
          <span className="jobsLabel">{t("queue")}</span>
          {!!pendingCount && <b>{pendingCount}</b>}
        </button>
        <button
          id="models"
          title={w("Модели Whisper")}
          disabled={locked}
          className="quiet"
          onClick={() => setPanel("models")}
        >
          <BrainCircuit size={19} />
        </button>
        <button
          id="prefs"
          disabled={locked}
          data-update={
            updater.state.kind === "ready" ||
            updater.state.kind === "downloading" ||
            (updater.state.kind === "found" && !updater.dismissed)
          }
          title={t("navSettings")}
          className="quiet"
          onClick={() => setPanel("prefs")}
        >
          <Settings size={19} />
        </button>
      </header>
      <nav role="toolbar" aria-label={w("Задачи")} aria-orientation="vertical">
        {rail.map(([id, Ic, label], i) => (
          <button
            key={id}
            disabled={locked}
            aria-pressed={id === chosen}
            data-task={id}
            onClick={() => choose(id, true)}
            onKeyDown={(e) => {
              if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                document
                  .querySelectorAll<HTMLButtonElement>("nav button")
                  [
                    (i + (e.key === "ArrowDown" ? 1 : rail.length - 1)) %
                      rail.length
                  ]?.focus();
              }
            }}
          >
            {id === "catalog" && voice ? (
              <>
                <ArrowLeft size={22} />
                {first ? w("К файлу") : w("К началу")}
              </>
            ) : (
              <>
                <Ic size={22} />
                {w(label)}
              </>
            )}
          </button>
        ))}
      </nav>
      {voice ? (
        <Voice
          text={voiceText}
          setText={setVoiceText}
          settings={s}
          save={save}
          models={models}
          openModels={() => setPanel("models")}
          report={report}
          onBusy={setVoiceBusy}
          openAccess={access.open}
        />
      ) : !first ? (
        <Home
          auto={picking}
          current={r}
          pick={() => void pick()}
          loadExample={(audio) => void example(audio)}
          loading={loading}
        />
      ) : picking ? (
        <AutoPick
          files={files}
          key={locale}
          focusFile={focusFile}
          recipes={available}
          choose={choose}
          wave={wave}
          locked={locked}
          remove={(i) => replaceFiles(files.filter((_, k) => k !== i))}
        />
      ) : (
        <>
          {multi ? (
            <Batch
              files={files}
              focusFile={focusFile}
              jobMap={new Map(jobs.map((j) => [j.input, j]))}
              remove={(i) => replaceFiles(files.filter((_, k) => k !== i))}
              locked={locked}
              r={r}
            />
          ) : otherMedia ? (
            <section id="rawInput">
              <FileIcon size={44} />
              <h2>{first.name}</h2>
              <p>{first.info.summary}</p>
              <small>{bytes(first.info.size_bytes || 0)}</small>
            </section>
          ) : (
            <Player
              key={first.path}
              entry={first}
              player={player}
              selection={sel}
              change={setRange}
              disabled={locked || op === "custom-ffmpeg"}
              op={op}
              position={point}
              update={setPoint}
              strip={strip}
              wave={wave}
            />
          )}
          <aside>
            {!multi && !otherMedia && (
              <Segments
                s={sel}
                strip={strip}
                d={first.info.duration_s || 0}
                point={point}
                disabled={locked || op === "custom-ffmpeg"}
                pick={(v) => {
                  player.current?.pause();
                  setRange(v);
                  if (v.index >= 0) {
                    const t = v.spans[v.index][0];
                    setPoint(t);
                    if (player.current) player.current.currentTime = t;
                  }
                }}
              />
            )}
            <Options
              key={op}
              r={r}
              params={p}
              models={models}
              change={change}
              choose={choose}
              entry={first}
              disabled={locked}
              clip={clip}
              multi={multi}
              report={report}
              listen={() => {
                const v = player.current;
                if (!v) return;
                if (!v.paused) return v.pause();
                v.currentTime = clip?.[0] || 0;
                v.muted = false;
                void v.play().catch((e) => report(String(e)));
              }}
            />
            <Output
              files={files}
              r={r}
              p={p}
              clip={clip}
              index={sel.index}
              jobs={jobs}
              busy={enqueuing || jobs.length < batch.length}
              folder={folder}
              setFolder={() => setPanel("folder")}
              start={run}
              cancel={cancel}
              report={report}
              reset={reset}
            />
          </aside>
        </>
      )}
      {panel && (
        <Modal
          key={panel}
          kind={panel}
          title={title[panel]}
          close={() => {
            resume.current = null;
            if (panel === "removeModel") setPanel("models");
            else close();
          }}
          wide={panel === "catalog" || panel === "recipes"}
        >
          {panel === "jobs" && (
            <JobList jobs={allJobs} recipes={recipes} starts={starts.current} />
          )}
          {panel === "recipes" && (
            <Catalog
              current={r}
              recipes={recipes}
              files={files}
              full
              choose={(id) => void chooseRecipe(id)}
            />
          )}
          {panel === "catalog" && catalog}
          {panel === "closeFile" && (
            <>
              <p>
                {w(
                  "Разметка фрагментов будет потеряна. Исходный файл останется на диске.",
                ) + " "}
              </p>
              <div className="modalActions">
                <button onClick={close}>{w("Остаться")}</button>
                <button
                  className="destructive"
                  id="confirmClose"
                  onClick={() =>
                    shelf.length ? returnToBatch() : replaceFiles([])
                  }
                >
                  {w("Закрыть файл") + " "}
                </button>
              </div>
            </>
          )}
          {panel === "clear" && (
            <>
              <p>{w("Исходные файлы останутся на диске.")}</p>
              <div className="modalActions">
                <button onClick={close}>{w("Отмена")}</button>
                <button
                  className="destructive"
                  id="confirm"
                  onClick={() => replaceFiles([])}
                >
                  {w("Очистить") + " "}
                </button>
              </div>
            </>
          )}
          {panel === "add" && (
            <>
              <p>
                {processing
                  ? w(
                      "Обработка продолжится в очереди. Новые файлы откроются отдельно.",
                    )
                  : w("Можно обработать все файлы сразу или выбрать один.")}
              </p>
              <button
                className="primary"
                id="local"
                onClick={() => {
                  close();
                  void pick();
                }}
              >
                {w("Выбрать файлы") + " "}
              </button>
              <button
                id="sample"
                onClick={() => {
                  close();
                  void example(op === "convert-mp3-wav");
                }}
              >
                {w("Добавить пример") + " "}
              </button>
            </>
          )}
          {panel === "folder" && (
            <>
              <p className="break">{folder}</p>
              <button
                onClick={() => {
                  void save({ ...s, output_mode: "beside" });
                  reset();
                  close();
                }}
              >
                {w("Рядом с исходником") + " "}
              </button>
              <button className="primary" onClick={pickDir}>
                <FolderOpen size={16} />
                {w("Выбрать другую папку") + " "}
              </button>
            </>
          )}
          {panel === "prefs" && (
            <Preferences
              s={s}
              save={save}
              folder={folder}
              openFolder={() => setPanel("folder")}
              updater={updater}
              report={report}
              busy={updateBusy}
            />
          )}
          {panel === "models" && (
            <>
              <p>
                {w("Распознавание работает локально после загрузки модели.")}
              </p>
              <div className="modelList">
                {models.map((m) => (
                  <div className="row model" key={m.id}>
                    <div className="modelName">
                      <b>{m.id}</b>
                      <small>{bytes(m.approx_bytes)}</small>
                    </div>
                    <span className="modelState">
                      {m.installed ? (
                        <>
                          <Check size={15} />
                          {w("Установлена") + " "}
                        </>
                      ) : downloads[m.id] != null || m.downloading ? (
                        <progress
                          max="100"
                          value={downloads[m.id] || 0}
                          aria-label={w("Загрузка") + " " + m.id}
                        />
                      ) : null}
                    </span>
                    {m.installed ? (
                      <button
                        className="removeModel"
                        title={w("Удалить") + " " + m.id}
                        aria-label={w("Удалить") + " " + m.id}
                        onClick={() => {
                          setRemove(m.id);
                          setPanel("removeModel");
                        }}
                      >
                        <Trash2 size={15} />
                        {w("Удалить") + " "}
                      </button>
                    ) : downloads[m.id] != null || m.downloading ? (
                      <button onClick={() => ipc.cancelModelDownload(m.id)}>
                        {w("Отменить") + " "}
                        {Math.round(downloads[m.id] || 0)}%
                      </button>
                    ) : (
                      <button onClick={() => download(m.id)}>
                        {w("Загрузить")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {panel === "removeModel" && (
            <>
              <p>{w("Будет удалена только копия модели в MediaChef.")}</p>
              <div className="modalActions">
                <button onClick={() => setPanel("models")}>
                  {w("Отмена")}
                </button>
                <button
                  className="destructive"
                  onClick={() =>
                    ipc
                      .deleteModel(remove)
                      .then(ipc.getModels)
                      .then((m) => {
                        setModels(m);
                        setPanel("models");
                      })
                      .catch((e) => {
                        close();
                        report(String(e));
                      })
                  }
                >
                  {w("Удалить") + " "}
                </button>
              </div>
            </>
          )}
          {panel === "download" && model && (
            <>
              <p>
                {w("Для локального распознавания нужно один раз загрузить")}{" "}
                {bytes(model.approx_bytes)}
                {w(". После загрузки обработка начнётся автоматически.") + " "}
              </p>
              {downloads[model.id] != null ? (
                <>
                  <progress max="100" value={downloads[model.id]} />
                  <button
                    onClick={() => {
                      resume.current = null;
                      void ipc.cancelModelDownload(model.id);
                      close();
                    }}
                  >
                    {w("Отменить") + " "}
                  </button>
                </>
              ) : (
                <button
                  className="primary"
                  onClick={() => {
                    resume.current = { model: model.id, fn: submit };
                    void download(model.id);
                  }}
                >
                  {w("Загрузить и продолжить") + " "}
                </button>
              )}
            </>
          )}
          {notice && <p role="status">{notice}</p>}
        </Modal>
      )}
      {showAccess && (
        <PermissionCheck
          d={s.dictation}
          afterUpdate={access.dialog === "upgrade"}
          busy={updateBusy}
          close={access.close}
        />
      )}
      {showUpdate && <UpdatePrompt u={updater} busy={updateBusy} />}
      {!showAccess &&
        !showUpdate &&
        !panel &&
        !first &&
        !voice &&
        !notice &&
        !loading && <Reminder ask={ask} hide={() => setAsk(false)} />}
      {!panel && (loading || notice) && (
        <div role="status" id="notice" onClick={() => setNotice("")}>
          {loading ? w("Проверка файлов…") : notice}
        </div>
      )}
    </LocaleProvider>
  );
}
