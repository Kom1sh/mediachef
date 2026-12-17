import { useState } from "react";
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import {
  openFeedback,
  openFeedbackForm,
  openRepo,
  FEEDBACK_EMAIL,
} from "../lib/feedback";
import {
  useT,
  useLocale,
  LOCALE_NAMES,
  makeT,
  resolveLocale,
} from "../lib/i18n";
import type { StudioUpdater } from "../lib/useUpdater";
import type { AppSettings } from "../lib/types";
import { Choice } from "./shared";
import {
  ChevronRight,
  ArrowUpRight,
  Mail,
  MessageSquare,
  Star,
  RefreshCw,
  SlidersHorizontal,
  Info,
} from "lucide-react";
import { useWords } from "./words";
import { UpdateProgress } from "./UpdatePrompt";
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
      title: "MediaChef",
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
  updater: StudioUpdater;
  busy: boolean;
  report: (message: string) => void;
}) {
  const t = useT(),
    locale = useLocale(),
    w = useWords(),
    v = u.state;
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState(
    v.kind === "ready" || v.kind === "downloading" ? "about" : "main",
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
          <SlidersHorizontal size={15} />
          {w("Основные")}
        </button>
        <button
          id="about"
          aria-pressed={tab === "about"}
          onClick={() => setTab("about")}
        >
          <Info size={15} />
          {w("О приложении")}
        </button>
      </div>
      {tab === "main" ? (
        <div className="prefBody">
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
          <div className="workerField">
            <Choice
              id="workers"
              label={t("setWorkers")}
              options={{ 1: "1", 2: "2", 3: "3" }}
              value={String(s.ffmpeg_workers)}
              onChange={(v) => save({ ...s, ffmpeg_workers: +v })}
            />
            <small title={t("setWorkersHint")}>
              {w("Изменение вступит в силу после перезапуска.")}
            </small>
          </div>
          <label className="notifyRow">
            {t("setNotifications")}
            <input
              type="checkbox"
              role="switch"
              checked={s.notifications}
              onChange={(e) => void notify(e.target.checked)}
            />
          </label>
          {notice && <p className="error">{notice}</p>}
        </div>
      ) : (
        <div className="prefBody">
          <div className="aboutVersion">
            <img width={44} height={44} src="/brand.svg" alt="" />
            <div>
              <strong>MediaChef</strong>
              <small>
                {u.current
                  ? t("setUpdatesHint", { version: u.current })
                  : t("setUpdatesHintPlain")}
              </small>
            </div>
          </div>
          <div className="versionCheck">
            {v.kind === "downloading" ? (
              <UpdateProgress percent={v.percent} />
            ) : (
              <>
                <div>
                  <b>{t("setUpdates")}</b>
                  <small role="status" id="updateStatus">
                    {v.kind === "current"
                      ? t("updCurrent")
                      : v.kind === "failed"
                        ? u.target
                          ? w("Не удалось обновить приложение")
                          : t("updFailed", { reason: v.reason })
                        : v.kind === "found"
                          ? t("updFound", { version: v.version })
                          : v.kind === "ready"
                            ? t("updReady")
                            : ""}
                  </small>
                </div>
                {v.kind === "found" ||
                v.kind === "ready" ||
                (v.kind === "failed" && u.target) ? (
                  <button disabled={busy} onClick={u.show}>
                    {v.kind === "ready"
                      ? t("updRestart")
                      : v.kind === "failed"
                        ? t("retryOne")
                        : t("updInstall")}
                  </button>
                ) : (
                  <button
                    id="checkUpdate"
                    disabled={v.kind === "checking"}
                    onClick={u.checkNow}
                  >
                    <RefreshCw size={15} />
                    {v.kind === "checking" ? t("updChecking") : t("updCheck")}
                  </button>
                )}
              </>
            )}
          </div>
          <div className="feedbackList">
            <h3>{t("setFeedback")}</h3>
            <button onClick={() => openFeedbackForm(locale, "settings")}>
              <MessageSquare size={17} />
              {t("askFeedback")}
              <ArrowUpRight size={16} />
            </button>
            <button
              title={t("setFeedbackHint", { email: FEEDBACK_EMAIL })}
              onClick={() => openFeedback(t("fbBug"))}
            >
              <Mail size={17} />
              {t("reportError")}
              <ArrowUpRight size={16} />
            </button>
            <button onClick={() => openRepo()}>
              <Star size={17} />
              {t("askStar")}
              <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
export function Reminder({ ask, hide }: { ask: boolean; hide: () => void }) {
  const t = useT(),
    locale = useLocale();
  const answer = () => {
    markAnswered(appStorage);
    hide();
  };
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
