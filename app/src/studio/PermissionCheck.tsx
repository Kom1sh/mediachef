import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { CheckCircle2, CircleAlert, ShieldCheck } from "lucide-react";
import {
  getDictationStatus,
  openAccessibilitySettings,
  openMicrophoneSettings,
} from "../lib/ipc";
import {
  effectiveHotkey,
  hotkeysFor,
  type Dictation,
  type DictationStatus,
} from "../lib/types";
import { appStorage } from "../lib/ask";
import { useT } from "../lib/i18n";
import { OS } from "../lib/platform";
import { Modal } from "./shared";
import { useWords } from "./words";
import "./permissionCheck.css";

const versionKey = "mc-dictation-check-version";
// Versions through 1.0.2 saved a theme on every launch, but no version.
// Read this before the first theme effect so a new install stays quiet.
const existing = (() => {
  try {
    return appStorage.getItem("mc-theme") !== null;
  } catch {
    return false;
  }
})();

export function permissionState(d: Dictation, v: DictationStatus) {
  const key = effectiveHotkey(d.hotkey, "macos");
  const needsAX =
    d.enabled && (key.startsWith("Right") || d.delivery === "type");
  const ax = needsAX && !v.accessibility;
  const mic = v.microphone !== "authorized";
  const hotkey = d.enabled && v.active_key !== key;
  return {
    needsAX,
    ax,
    mic,
    hotkey,
    ready: !ax && !mic && !hotkey,
    resetMic: v.microphone === "denied" || v.microphone === "undetermined",
  };
}

export function needsUpgradeNotice(
  previous: string | null,
  version: string,
  hasProfile: boolean,
  enabled: boolean,
) {
  return !!version && enabled && (previous ? previous !== version : hasProfile);
}

async function probe(d: Dictation, retry: boolean) {
  const v = await getDictationStatus();
  const { hotkey, ax } = permissionState(d, v);
  if (retry && hotkey && !ax) return invoke<DictationStatus>("dictation_retry");
  return v;
}

export function usePermissionCheck(
  d: Dictation | undefined,
  version: string,
  hasModel: boolean,
) {
  const [dialog, setDialog] = useState<"upgrade" | "manual" | null>(null);
  const completed = useRef(false);
  useEffect(() => {
    if (OS !== "macos" || !version || !d || completed.current) return;
    let live = true;
    async function check(settings: Dictation) {
      let old: string | null = null;
      try {
        old = appStorage.getItem(versionKey);
      } catch {
        /* optional storage */
      }
      const notify = needsUpgradeNotice(
        old,
        version,
        existing || hasModel,
        settings.enabled,
      );
      if (settings.enabled) {
        const status = await probe(settings, true);
        if (!live) return;
        if (notify && !permissionState(settings, status).ready)
          setDialog("upgrade");
      }
      if (!live) return;
      completed.current = true;
      try {
        appStorage.setItem(versionKey, version);
      } catch {
        /* still once per launch */
      }
    }
    void check(d).catch(() => {
      if (live && d.enabled && (existing || hasModel)) setDialog("upgrade");
    });
    return () => {
      live = false;
    };
  }, [d, version, hasModel]);
  return {
    dialog,
    open: () => setDialog("manual"),
    close: () => setDialog(null),
  };
}

export function PermissionCheck({
  d,
  close,
  afterUpdate,
  busy,
}: {
  d: Dictation;
  close: () => void;
  afterUpdate: boolean;
  busy: boolean;
}) {
  const w = useWords(),
    t = useT();
  const [status, setStatus] = useState<DictationStatus>();
  const [pending, setPending] = useState(false);
  const [requested, setRequested] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false),
    epoch = useRef(0),
    askMic = useRef(false);
  const flags = status && permissionState(d, status);
  const working = pending || busy;
  // Poll only while this panel is open. Silent probes never prompt or reset.
  useEffect(() => {
    let live = true;
    let tried = false,
      reading = false;
    const refresh = async () => {
      if (!live || locked.current || reading) return;
      const seq = epoch.current;
      reading = true;
      try {
        const v = await probe(d, !tried && !busy);
        if (live && seq === epoch.current) {
          if (!permissionState(d, v).ax && !busy) tried = true;
          setStatus(v);
        }
      } catch {
        if (live) setFailed(true);
      } finally {
        reading = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 1400);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [d, busy, requested]);

  async function run(work: () => Promise<DictationStatus>) {
    if (working || locked.current) return;
    locked.current = true;
    epoch.current++;
    setPending(true);
    setFailed(false);
    try {
      setStatus(await work());
    } catch {
      askMic.current = false;
      setFailed(true);
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  function repair() {
    if (!flags || working || locked.current) return;
    setRequested(true);
    askMic.current = flags.resetMic;
    void run(() =>
      invoke<DictationStatus>("dictation_repair", {
        accessibility: flags.ax,
        microphone: flags.resetMic,
      }),
    );
  }
  // A single, explicit confirmation covers the missing services shown below.
  // Wait for macOS to finish the first grant before asking for the next one.
  useEffect(() => {
    if (
      !requested ||
      !askMic.current ||
      working ||
      locked.current ||
      !status ||
      flags?.ax
    )
      return;
    askMic.current = false;
    if (status.microphone === "undetermined")
      void run(() => invoke<DictationStatus>("dictation_request_microphone"));
  }, [status, requested, working, flags?.ax]);

  function row(label: string, good: boolean, value: string) {
    return (
      <div className="permissionRow">
        <span>{label}</span>
        <b data-ok={good}>
          {good ? <CheckCircle2 size={16} /> : <CircleAlert size={16} />}
          {value}
        </b>
      </div>
    );
  }
  const ready = !!flags?.ready;
  const shortcut = hotkeysFor("macos").find(
    (k) => k.value === effectiveHotkey(d.hotkey, "macos"),
  );
  const label = shortcut
    ? "labelKey" in shortcut
      ? t(shortcut.labelKey)
      : shortcut.label
    : d.hotkey;
  return (
    <Modal
      title={w("Разрешения диктовки")}
      subtitle={afterUpdate ? w("Проверка после обновления") : undefined}
      kind="permissions"
      icon={<ShieldCheck size={28} />}
      close={close}
    >
      {status && flags ? (
        <>
          <div className="permissionList" role="status">
            {flags.needsAX &&
              row(
                t("setDictationPermission"),
                !flags.ax,
                t(flags.ax ? "permMissing" : "permGranted"),
              )}
            {row(
              t("setDictationMic"),
              !flags.mic,
              t(
                !flags.mic
                  ? "micGranted"
                  : status.microphone === "undetermined"
                    ? "micUndetermined"
                    : "micMissing",
              ),
            )}
            {d.enabled &&
              row(
                w("Горячая клавиша") + " · " + label,
                !flags.hotkey,
                flags.hotkey ? w("Не подключена") : w("Подключена"),
              )}
          </div>
          {ready ? (
            <p>{w("Доступ подтверждён. Проверка прошла без записи звука.")}</p>
          ) : !requested && (flags.ax || flags.resetMic) ? (
            <p>
              {w(
                "Сбросим только недостающие разрешения MediaChef. Подтвердите доступ в macOS. Запись не начнётся.",
              )}
            </p>
          ) : flags.ax ? (
            <p>
              {w(
                "Включите MediaChef в «Универсальном доступе». Окно обновится автоматически.",
              )}
            </p>
          ) : flags.mic ? (
            <p>{w("Разрешите MediaChef использовать микрофон.")}</p>
          ) : (
            <p>
              {status.registration_error || w("Проверяем горячую клавишу…")}
            </p>
          )}
        </>
      ) : (
        <p>{t("permUnknown")}</p>
      )}
      {failed && !ready && (
        <p className="error" role="alert">
          {w("Не удалось восстановить доступ. Проверьте настройки macOS.")}
        </p>
      )}
      <div className="modalActions">
        <button onClick={close}>{ready ? w("Закрыть") : t("updLater")}</button>
        {!ready &&
          (!flags ? (
            <button
              onClick={() => void run(() => probe(d, true))}
              disabled={working}
            >
              {t("retryOne")}
            </button>
          ) : !requested && (flags.ax || flags.resetMic) ? (
            <button
              className="primary"
              id="repairPermissions"
              disabled={working}
              onClick={repair}
            >
              {w("Восстановить разрешения")}
            </button>
          ) : flags.ax || flags.mic ? (
            <button
              id="permissionSettings"
              className="primary"
              disabled={working}
              onClick={() =>
                void (
                  flags.ax
                    ? openAccessibilitySettings()
                    : openMicrophoneSettings()
                ).catch(() => setFailed(true))
              }
            >
              {t("openSystemSettings")}
            </button>
          ) : (
            <button
              className="primary"
              disabled={working}
              onClick={() => void run(() => probe(d, true))}
            >
              {w("Проверить ещё раз")}
            </button>
          ))}
      </div>
    </Modal>
  );
}
