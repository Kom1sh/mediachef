import { ArrowDownToLine, RotateCw } from "lucide-react";
import { useLocale, useT } from "../lib/i18n";
import type { StudioUpdater } from "../lib/useUpdater";
import { useWords } from "./words";
import { Modal } from "./shared";

export function releaseLines(notes: string, locale: string) {
  // Published manifests have separate Russian and English sections. Render
  // plain text only, including for unexpected Markdown from future manifests.
  const sections = notes.trim().split(/^\s*---\s*$/m);
  const section =
    sections.length === 2 && /[а-яё]/i.test(sections[0]) && locale !== "ru"
      ? sections[1]
      : sections[0];
  return section
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^#{1,6}\s+/, "")
        .replace(/\*\*|`/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
    )
    .filter((line) => line && !/^MediaChef\s+v?[\d.]+(?:-\S+)?$/i.test(line));
}

export function UpdateProgress({ percent }: { percent: number | null }) {
  const t = useT(),
    w = useWords();
  return (
    <div className="updateProgress" role="status">
      <div>
        {percent === 1 ? w("Проверяем и устанавливаем…") : t("updDownloading")}
        {percent != null && <b>{Math.round(percent * 100)}%</b>}
      </div>
      <progress
        max={1}
        value={percent ?? undefined}
        aria-label={t("updDownloading")}
      />
    </div>
  );
}

export function UpdatePrompt({ u, busy }: { u: StudioUpdater; busy: boolean }) {
  const t = useT(),
    w = useWords(),
    locale = useLocale(),
    v = u.state;
  if (
    v.kind !== "found" &&
    v.kind !== "downloading" &&
    v.kind !== "ready" &&
    v.kind !== "failed"
  )
    return null;
  const lines = v.kind === "found" ? releaseLines(v.notes, locale) : [];
  const title =
    v.kind === "ready"
      ? w("Обновление установлено")
      : v.kind === "failed"
        ? w("Не удалось обновить приложение")
        : v.kind === "downloading"
          ? t("setUpdates")
          : w("Доступно обновление");
  return (
    <Modal
      title={title}
      kind="update"
      close={u.dismiss}
      icon={<img src="/brand.svg" alt="" width="44" height="44" />}
      subtitle={u.current && u.target ? u.current + " → " + u.target : u.target}
    >
      {v.kind === "found" &&
        (lines.length ? (
          <section className="releaseNotes">
            <h3>{w("Что нового")}</h3>
            {lines.map((l, i) => (
              <p
                key={i}
                dir="auto"
                className={/^[-*+] /.test(l) ? "bullet" : ""}
              >
                {l.replace(/^[-*+] /, "")}
              </p>
            ))}
          </section>
        ) : (
          <p>{t("updFound", { version: v.version })}</p>
        ))}
      {v.kind === "downloading" && <UpdateProgress percent={v.percent} />}
      {v.kind === "failed" && (
        <p className="error" role="alert">
          {v.reason}
        </p>
      )}
      {v.kind === "ready" && (
        <p role="status">
          {w("Перезапустите MediaChef, чтобы завершить обновление.")}
        </p>
      )}
      {u.restartError && (
        <p className="error" role="alert">
          {u.restartError}
        </p>
      )}
      {busy && v.kind !== "downloading" && (
        <small>{w("Завершите текущие задачи перед обновлением.")}</small>
      )}
      {v.kind !== "downloading" && (
        <div className="modalActions">
          {v.kind === "found" ? (
            <button id="skipUpdate" onClick={u.skip}>
              {w("Пропустить")}
            </button>
          ) : (
            <button onClick={u.dismiss}>{t("updLater")}</button>
          )}
          {v.kind === "ready" ? (
            <button
              className="primary"
              id="restartUpdate"
              disabled={busy}
              onClick={u.restart}
            >
              <RotateCw size={16} />
              {t("updRestart")}
            </button>
          ) : (
            <button
              className="primary"
              id="installUpdate"
              disabled={busy}
              onClick={u.install}
            >
              {v.kind === "failed" ? (
                <>
                  <RotateCw size={16} />
                  {t("retryOne")}
                </>
              ) : (
                <>
                  <ArrowDownToLine size={17} />
                  {t("updInstall")}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
