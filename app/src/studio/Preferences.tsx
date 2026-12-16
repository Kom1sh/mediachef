import { useState } from "react";
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import { openFeedback, openFeedbackForm, openRepo } from "../lib/feedback";
import {
  useT,
  useLocale,
  LOCALE_NAMES,
  makeT,
  resolveLocale,
} from "../lib/i18n";
import type { Updater } from "../lib/useUpdater";
import type { AppSettings } from "../lib/types";
import { Choice } from "./shared";
import { ChevronRight } from "lucide-react";
import { systemLocale } from "../lib/ipc";
import { appStorage, markAnswered } from "../lib/ask";

let permission: Promise<boolean> | undefined;
async function authorize() {
  if (await isPermissionGranted()) return true;
  return (permission ??= requestPermission()
    .then((v) => v === "granted")
    .finally(() => {
      permission = undefined;
    }));
}
export async function notifyDone(name: string, s: AppSettings) {
  try {
    if (!(await authorize())) return;
    const t = makeT(resolveLocale(s.language, await systemLocale()));
    sendNotification({
      title: "MediaChef 1.0.1",
      body: t("notifyDone", { name }),
    });
  } catch {
    /* The window title is still updated when macOS blocks banners. */
  }
}
export function Preferences({
  s,
  save,
  folder,
  openFolder,
  updater: u,
  busy,
}: {
  s: AppSettings;
  save: (s: AppSettings) => Promise<void>;
  folder: string;
  openFolder: () => void;
  updater: Updater;
  busy: boolean;
  report: (message: string) => void;
}) {
  const t = useT(),
    locale = useLocale(),
    v = u.state;
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState(
    u.state.kind === "found" || u.state.kind === "ready" ? "about" : "main",
  );
  async function notify(on: boolean) {
    setNotice("");
    try {
      if (on && !(await authorize())) {
        setNotice(t("permMissing"));
        return;
      }
      await save({ ...s, notifications: on });
    } catch (e) {
      setNotice(String(e));
    }
  }
  return (
    <section id="preferences">
      <div className="tabs">
        <button aria-pressed={tab === "main"} onClick={() => setTab("main")}>
          {t("navSettings")}
        </button>
        <button
          id="about"
          aria-pressed={tab === "about"}
          onClick={() => setTab("about")}
        >
          MediaChef {u.current || "1.0"}
        </button>
      </div>
      {tab === "main" ? (
        <>
          <Choice
            id="uiLanguage"
            label={t("setLanguage")}
            options={{ system: t("optSystem"), ...LOCALE_NAMES }}
            value={s.language}
            onChange={(v) =>
              save({ ...s, language: v as AppSettings["language"] })
            }
          />
          <Choice
            id="theme"
            label={t("setTheme")}
            options={{
              system: t("optSystem"),
              dark: t("themeDark"),
              light: t("themeLight"),
            }}
            value={s.theme}
            onChange={(v) => save({ ...s, theme: v as AppSettings["theme"] })}
          />
          <label className="choice">
            {t("setOutput")}
            <button className="prefFolder" title={folder} onClick={openFolder}>
              <span className="ell">
                {s.output_mode === "beside" ? t("outBeside") : folder}
              </span>
              <ChevronRight size={16} />
            </button>
          </label>
          <Choice
            id="workers"
            label={t("setWorkers")}
            options={{ 1: "1", 2: "2", 3: "3" }}
            value={String(s.ffmpeg_workers)}
            onChange={(v) => save({ ...s, ffmpeg_workers: +v })}
          />
          <small>{t("setWorkersHint")}</small>
          <label>
            {t("setNotifications")}
            <input
              type="checkbox"
              checked={s.notifications}
              onChange={(e) => void notify(e.target.checked)}
            />
          </label>
          {notice && <p className="error">{notice}</p>}
        </>
      ) : (
        <>
          <label>
            {t("setUpdates")}
            {v.kind === "found" ? (
              <button disabled={busy} onClick={u.install}>
                {t("updInstall")}
              </button>
            ) : v.kind === "ready" ? (
              <button disabled={busy} onClick={u.restart}>
                {t("updRestart")}
              </button>
            ) : (
              <button
                id="checkUpdate"
                disabled={v.kind === "checking" || v.kind === "downloading"}
                onClick={u.checkNow}
              >
                {v.kind === "checking" ? t("updChecking") : t("updCheck")}
              </button>
            )}
          </label>
          <small role="status" id="updateStatus">
            {v.kind === "current"
              ? t("updCurrent")
              : v.kind === "failed"
                ? t("updFailed", { reason: v.reason })
                : v.kind === "found"
                  ? t("updFound", { version: v.version })
                  : v.kind === "downloading"
                    ? v.percent == null
                      ? t("updDownloading")
                      : t("updDownloadingPct", {
                          percent: Math.round(100 * v.percent),
                        })
                    : v.kind === "ready"
                      ? t("updReady")
                      : t("setUpdatesHint", { version: u.current })}
          </small>
          <b>{t("setFeedback")}</b>
          <button onClick={() => openFeedbackForm(locale, "settings")}>
            {t("askFeedback")}
          </button>
          <button onClick={() => openFeedback(t("fbBug"))}>
            {t("reportError")} · {t("fbByMail")}
          </button>
          <button className="quiet" onClick={() => openRepo()}>
            {t("askStar")}
          </button>
        </>
      )}
    </section>
  );
}
export function Reminder({
  ask,
  hide,
  u,
  prefs,
}: {
  ask: boolean;
  hide: () => void;
  u: Updater;
  prefs: () => void;
}) {
  const t = useT(),
    locale = useLocale();
  const answer = () => {
    markAnswered(appStorage);
    hide();
  };
  if (!u.dismissed && u.state.kind === "found")
    return (
      <div className="promptBar">
        {t("updFound", { version: u.state.version })}
        <button onClick={prefs}>{t("setUpdates")}</button>
        <button className="quiet" onClick={u.dismiss}>
          {t("updLater")}
        </button>
      </div>
    );
  if (!ask) return null;
  return (
    <div className="promptBar">
      <span>{t("askText")}</span>
      <button
        onClick={() => {
          answer();
          void openFeedbackForm(locale, "ask");
        }}
      >
        {t("askFeedback")}
      </button>
      <button className="quiet" onClick={answer}>
        {t("askDismiss")}
      </button>
    </div>
  );
}
