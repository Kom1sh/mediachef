import { useWords } from "./words";
import { isEscape } from "./escape";
import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { Copy, Mic, Square, Play } from "lucide-react";
import { Choice, speechLanguages, time } from "./shared";
import {
  getDictationStatus,
  revealFile,
  getInputDevices,
  openMicrophoneSettings,
} from "../lib/ipc";
import {
  hotkeysFor,
  effectiveHotkey,
  type AppSettings,
  type Dictation,
  type ModelView,
  type DictationStatus,
} from "../lib/types";
import { OS } from "../lib/platform";
import { useT, useLocale } from "../lib/i18n";

type Props = {
  text: string;
  setText: (t: string) => void;
  settings: AppSettings;
  save: (s: AppSettings) => Promise<void>;
  models: ModelView[];
  openModels: () => void;
  openAccess: () => void;
  onBusy: (v: boolean) => void;
  report: (s: string) => void;
};
export function Voice({
  text,
  setText,
  settings,
  save,
  models,
  openModels,
  openAccess,
  onBusy,
  report,
}: Props) {
  const w = useWords();
  const d = settings.dictation;
  const patch = (v: Partial<Dictation>) =>
    save({ ...settings, dictation: { ...d, ...v } });
  const [phase, setPhase] = useState<
    "ready" | "opening" | "recording" | "recognizing"
  >("ready");
  const [devices, setDevices] = useState<string[]>([]),
    [terms, setTerms] = useState(d.dictionary),
    [status, setStatus] = useState<DictationStatus>();
  const [levels, setLevels] = useState<number[]>([]),
    [elapsed, setElapsed] = useState(0);
  const busy = phase !== "ready",
    recording = phase === "recording";
  const installed = models.some((m) => m.id === d.model && m.installed);
  const options = Object.fromEntries(
    models.map((m) => [
      m.id,
      m.id + (m.installed ? "" : " " + w("· загрузить")),
    ]),
  );
  const t = useT();
  const locale = useLocale();
  const keys = Object.fromEntries(
    hotkeysFor(OS).map((k) => [
      k.value,
      "labelKey" in k ? t(k.labelKey) : k.label,
    ]),
  );
  const pending = useRef(false);
  const discard = useRef(false);
  const wanted = effectiveHotkey(d.hotkey, OS);
  const active = status?.active_key;
  const waitingForAccess =
    OS === "macos" && wanted.startsWith("Right") && !status?.accessibility;
  const denied =
    status?.microphone === "denied" || status?.microphone === "restricted";
  const needsAccess =
    OS === "macos" &&
    status &&
    !status.accessibility &&
    (wanted.startsWith("Right") || d.delivery === "type");
  useEffect(() => {
    let live = true;
    const refresh = async () => {
      try {
        let v = await getDictationStatus();
        if (!live) return;
        if (
          v.accessibility &&
          d.enabled &&
          !v.active_key &&
          wanted.startsWith("Right") &&
          !busy
        )
          v = await invoke<DictationStatus>("dictation_retry");
        if (!live) return;
        setStatus(v);
        if (v.microphone === "authorized" || OS !== "macos")
          setDevices(await getInputDevices());
      } catch (e) {
        if (live) report(String(e));
      }
    };
    void refresh();
    const delayed = setTimeout(refresh, 600);
    const sub = listen("dictation:permission-changed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      clearTimeout(delayed);
      void sub.then((stop) => stop()).catch(() => {});
      window.removeEventListener("focus", refresh);
    };
  }, [d, phase, busy, wanted, report]);
  useEffect(() => {
    if (!recording) return;
    const start = performance.now();
    const id = setInterval(() => {
      const e = (performance.now() - start) / 1000;
      setElapsed(e);
      if (e >= 298) {
        void finish("record");
        return;
      }
      invoke<number>("studio_level")
        .then((n) =>
          setLevels((v) => [
            ...v.slice(-79),
            Math.min(1, Math.sqrt(Math.abs(n)) * 2.5),
          ]),
        )
        .catch(() => {});
    }, 90);
    return () => clearInterval(id);
  }, [recording]);
  useEffect(() => {
    if (!busy) return;
    function abort(e: KeyboardEvent) {
      if (!isEscape(e) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat || discard.current) return;
      discard.current = true;
      if (recording) void finish("discard");
      else if (phase === "recognizing")
        void invoke("studio_cancel_transcription").catch(() => {});
    }
    document.addEventListener("keydown", abort, true);
    return () => document.removeEventListener("keydown", abort, true);
  });
  async function finish(source: "record" | "example" | "discard") {
    if (pending.current) return;
    pending.current = true;
    discard.current = source === "discard";
    setPhase("recognizing");
    onBusy(true);
    try {
      const s = await invoke<string>("studio_transcribe", { source });
      if (s && !discard.current) setText(s);
    } catch (e) {
      if (!discard.current) report(String(e));
    } finally {
      pending.current = false;
      setPhase("ready");
      onBusy(false);
    }
  }
  async function start() {
    if (!installed) return openModels();
    if (busy) return;
    discard.current = false;
    setPhase("opening");
    onBusy(true);
    setLevels([]);
    setElapsed(0);
    try {
      await invoke("studio_record");
      if (discard.current) {
        await finish("discard");
        return;
      }
      setPhase("recording");
    } catch (e) {
      setPhase("ready");
      onBusy(false);
      report(String(e));
    }
  }
  return (
    <section id="voice">
      <div className="dict">
        <div className="vtitle">
          <div className="row">
            <Mic size={26} />
            <h1>{w("Голосовой ввод")}</h1>
          </div>
          <div className="hotkeyState" aria-live="polite">
            {!d.enabled ? (
              <p>
                {w(
                  "Для диктовки в других приложениях включите горячую клавишу справа.",
                ) + " "}
              </p>
            ) : !installed ? (
              <p>
                {w("Для начала загрузите модель") + " "}
                {d.model}.
              </p>
            ) : waitingForAccess && status ? (
              <p>
                {w("Чтобы работала клавиша") + " "}
                <kbd>{keys[wanted]}</kbd>
                {w(
                  ", включите MediaChef в разделе «Универсальный доступ» и вернитесь сюда.",
                ) + " "}
              </p>
            ) : active === wanted ? (
              <>
                <p>
                  {d.activation === "hold" ? (
                    <>
                      {w("Удерживайте") + " "}
                      <kbd>{keys[active] || active}</kbd>
                      {w(", пока говорите. Отпустите для распознавания.") + " "}
                    </>
                  ) : d.activation === "auto" ? (
                    <>
                      {w("Коротко нажмите") + " "}
                      <kbd>{keys[active] || active}</kbd>
                      {" " +
                        w(
                          "для старта и ещё раз для остановки. Можно удерживать клавишу, пока говорите.",
                        ) +
                        " "}
                    </>
                  ) : (
                    <>
                      {w("Нажмите") + " "}
                      <kbd>{keys[active] || active}</kbd>
                      {" " +
                        w(
                          "и отпустите. Говорите. Чтобы закончить, нажмите ещё раз.",
                        ) +
                        " "}
                    </>
                  )}
                </p>
                <p>
                  {d.delivery === "type" && status?.accessibility
                    ? w("Текст появится в активном поле.")
                    : w(
                        "Текст попадёт в буфер обмена. Вставьте его с помощью ⌘V.",
                      )}
                </p>
              </>
            ) : (
              <p>
                {status?.registration_error || w("Проверяем горячую клавишу…")}
              </p>
            )}
            {OS === "macos" && status && (
              <button
                className="quiet"
                id="restoreAccess"
                onClick={openAccess}
                disabled={busy}
              >
                {(d.enabled && needsAccess) ||
                status.microphone !== "authorized"
                  ? w("Восстановить разрешения")
                  : w("Разрешения диктовки")}
              </button>
            )}
            {d.enabled && !active && OS !== "macos" && (
              <button
                className="quiet"
                id="retryKey"
                onClick={() =>
                  invoke<DictationStatus>("dictation_retry")
                    .then(setStatus)
                    .catch((e) => report(String(e)))
                }
              >
                {w("Проверить ещё раз") + " "}
              </button>
            )}
            {denied && (
              <p className="error">
                {w("Разрешите MediaChef использовать микрофон.") + " "}
              </p>
            )}
            {status?.microphone === "undetermined" && (
              <p>{w("При первом запуске разрешите доступ к микрофону.")}</p>
            )}
          </div>
        </div>
        <div className="record">
          <div className="row spread">
            <b id="vstatus">
              {
                {
                  ready: w("Диктовка"),
                  opening: w("Открытие микрофона…"),
                  recording: w("Идёт запись · Esc для отмены"),
                  recognizing: w("Распознавание · Esc для отмены"),
                }[phase]
              }
            </b>
            <time id="elapsed">{time(elapsed, true)}</time>
          </div>
          <div className="meter">
            {Array.from({ length: 80 }, (_, i) => (
              <i
                key={i}
                style={{
                  height:
                    Math.max(3, 100 * (levels[i - 80 + levels.length] || 0)) +
                    "%",
                }}
              />
            ))}
          </div>
          <div
            id="transcript"
            aria-live="polite"
            className={text ? "" : "muted"}
          >
            {text || w("Здесь появится распознанный текст.")}
          </div>
          <div className="row spread">
            <button
              id="listen"
              className="primary"
              disabled={busy && !recording}
              onClick={() => (recording ? finish("record") : start())}
            >
              {recording ? <Square size={17} /> : <Mic size={17} />}
              {recording
                ? w("Остановить")
                : installed
                  ? w("Начать запись")
                  : w("Выбрать модель")}
            </button>
            {recording ? (
              <button onClick={() => finish("discard")}>{w("Отменить")}</button>
            ) : (
              <button
                className="quiet"
                id="copy"
                disabled={!text}
                onClick={() =>
                  navigator.clipboard
                    .writeText(text)
                    .then(() => report(w("Скопировано")))
                    .catch(() => report(w("Выделите текст и нажмите ⌘C")))
                }
              >
                <Copy size={16} />
                {w("Копировать") + " "}
              </button>
            )}
          </div>
          <p className="recordHint">
            {w("Кнопка «Начать запись» выводит текст только в этом окне.") +
              " "}
          </p>
          <button
            className="quiet"
            id="voice-example"
            disabled={busy}
            onClick={() => (installed ? finish("example") : openModels())}
          >
            <Play size={16} />
            {w("Распознать запись примера") + " "}
          </button>
          {denied && (
            <button onClick={() => openMicrophoneSettings()}>
              {w("Открыть доступ к микрофону") + " "}
            </button>
          )}
        </div>
      </div>
      <div className="panel vsettings">
        <h2>{w("Диктовка")}</h2>
        <label>
          {w("Горячая клавиша") + " "}
          <input
            id="hotkeyEnabled"
            type="checkbox"
            checked={d.enabled}
            disabled={busy || (!installed && !d.enabled)}
            onChange={(e) => patch({ enabled: e.target.checked })}
          />
        </label>
        <Choice
          id="key"
          label={w("Клавиша")}
          options={keys}
          value={effectiveHotkey(d.hotkey, OS)}
          onChange={(hotkey) => patch({ hotkey })}
          disabled={busy}
        />
        <Choice
          id="activation"
          label={w("Режим")}
          options={{
            toggle: w("Два нажатия"),
            hold: w("Удержание"),
            auto: w("Оба способа"),
          }}
          value={d.activation}
          onChange={(value) =>
            patch({ activation: value as Dictation["activation"] })
          }
          disabled={busy}
        />
        <Choice
          id="mic"
          label={w("Микрофон")}
          options={{
            "": w("Как в системе"),
            ...Object.fromEntries(
              [...devices, d.input_device].filter(Boolean).map((n) => [n, n]),
            ),
          }}
          value={d.input_device}
          onChange={(input_device) => patch({ input_device })}
          disabled={busy}
        />
        <Choice
          id="lang"
          label={w("Язык")}
          options={{ "": w("Как интерфейс"), ...speechLanguages(locale) }}
          value={d.language}
          onChange={(language) => patch({ language })}
          disabled={busy}
        />
        <Choice
          id="finalModel"
          label={w("Модель")}
          options={options}
          value={d.model}
          onChange={(model) => patch({ model })}
          disabled={busy}
        />
        <Choice
          id="preview"
          label={w("Черновик")}
          options={options}
          value={d.preview_model}
          onChange={(preview_model) => patch({ preview_model })}
          disabled={busy}
        />
        <Choice
          id="delivery"
          label={w("Вставка")}
          options={{ clipboard: w("В буфер"), type: w("Печатать") }}
          value={d.delivery}
          onChange={(delivery) => patch({ delivery })}
          disabled={busy}
        />
        <label className="expert">
          {w("Словарь терминов") + " "}
          <textarea
            maxLength={400}
            rows={3}
            disabled={busy}
            id="terms"
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            onBlur={() => {
              if (terms !== d.dictionary) void patch({ dictionary: terms });
            }}
          />
        </label>
        <button
          id="voiceLog"
          disabled={!status?.log_path}
          onClick={() =>
            status?.log_path &&
            revealFile(status.log_path).catch((e) => report(String(e)))
          }
        >
          {t("setDictationLog")}
        </button>
      </div>
    </section>
  );
}
