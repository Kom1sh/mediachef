import { useWords } from "./words";
import { useEffect, useState } from "react";
import { FolderOpen, X, Copy, MessageSquareWarning } from "lucide-react";
import { revealFile, cancelJob } from "../lib/ipc";
import { openFeedbackForm } from "../lib/feedback";
import { duration } from "../lib/format";
import { useLocale, useT, loc } from "../lib/i18n";
import type { JobView, Recipe } from "../lib/types";
import { fileName } from "./shared";

export const active = (j: JobView) =>
  j.status === "queued" || j.status === "running";
export const withinLimit = (j?: JobView) =>
  j?.status === "error" && !!j.error?.includes("there is nothing to compress");
export function problemText(
  error: string,
  w: (s: string) => string = (s) => s,
) {
  const space = error.match(
    /^not enough disk space: need ~(\d+)MB, available (\d+)MB in /,
  );
  if (space)
    return w(
      "Для сохранения нужно около {need} МБ, свободно {free} МБ. Выберите другую папку или освободите место.",
    )
      .replace("{need}", space[1])
      .replace("{free}", space[2]);
  if (
    error.startsWith("not enough disk space:") ||
    error === "Not enough disk space for the output file."
  )
    return w(
      "Недостаточно места на диске. Освободите место или выберите другую папку.",
    );
  const size = error.match(/already ([\d.]+) MB .*within the ([\d.]+) MB/);
  if (size) return w("Уже подходит по размеру (") + size[2] + " " + w("МБ).");
  if (
    error.startsWith("no_speech:") ||
    error === "No speech detected in the file."
  )
    return w("Речь в файле не обнаружена");
  if (error.includes("too small for"))
    return w("Слишком маленький размер. Увеличьте лимит в МБ.");
  return error;
}
export function mergeJobs(old: Record<number, JobView>, updates: JobView[]) {
  const next = { ...old };
  for (const job of updates) {
    const was = next[job.id];
    // An IPC snapshot can arrive after a newer progress or completion event.
    if (
      was &&
      (!active(was) || (was.status === "running" && job.status === "queued"))
    )
      continue;
    next[job.id] = job;
  }
  return next;
}
export function retryInputs(jobs: JobView[]) {
  return new Set(
    jobs
      .filter((j) => j.status === "error" || j.status === "cancelled")
      .map((j) => j.input),
  );
}
export function JobActions({ job: j }: { job: JobView }) {
  const t = useT(),
    locale = useLocale();
  const [msg, setMsg] = useState("");
  const fail = (e: unknown) => setMsg(String(e));
  return (
    <div className="jobActions">
      {active(j) ? (
        <button title={t("cancel")} onClick={() => cancelJob(j.id).catch(fail)}>
          <X size={15} />
          {t("cancel")}
        </button>
      ) : j.status === "done" ? (
        <button
          title={t("showInFinder")}
          aria-label={t("showInFinder")}
          onClick={() => revealFile(j.output).catch(fail)}
        >
          <FolderOpen size={16} />
        </button>
      ) : j.status === "error" && !withinLimit(j) ? (
        <>
          <button
            title={t("copyLog")}
            aria-label={t("copyLog")}
            onClick={() =>
              navigator.clipboard
                .writeText(
                  [...new Set([j.error, j.error_detail].filter(Boolean))].join(
                    "\n",
                  ),
                )
                .then(() => setMsg(t("copied")))
                .catch(fail)
            }
          >
            <Copy size={16} />
          </button>
          <button
            title={t("reportError")}
            aria-label={t("reportError")}
            onClick={() => openFeedbackForm(locale, `error:${j.recipe_id}`)}
          >
            <MessageSquareWarning size={16} />
          </button>
        </>
      ) : null}
      {msg && <small role="status">{msg}</small>}
    </div>
  );
}
export function JobList({
  jobs,
  recipes,
  starts,
}: {
  jobs: JobView[];
  recipes: Recipe[];
  starts: Map<number, number>;
}) {
  const w = useWords();
  const [now, tick] = useState(Date.now);
  const t = useT(),
    locale = useLocale();
  const running = jobs.some(active);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  const list = [...jobs].sort((a, b) => Number(active(b)) - Number(active(a)));
  return (
    <section id="jobList">
      {!list.length && <p>{t("queueEmpty")}</p>}
      {list.map((j) => {
        const r = recipes.find((x) => x.id === j.recipe_id);
        const start = starts.get(j.id);
        const remaining =
          start && j.status === "running" && j.percent >= 3 && j.percent < 100
            ? Math.max(
                1,
                ((now - start) * (100 - j.percent)) / j.percent / 1000,
              )
            : 0;
        return (
          <article key={j.id} className="jobItem">
            <div>
              <b className="ell" title={j.output || j.input}>
                {fileName(j.status === "done" ? j.output : j.input)}
              </b>
              <small>
                {r ? loc(r.title, locale) : j.recipe_id} ·{" "}
                {withinLimit(j) ? w("Пропущено") : t(`st_${j.status}` as const)}
                {j.status === "running"
                  ? " " + Math.round(j.percent) + "%"
                  : ""}
                {remaining
                  ? " · " + t("etaLeft", { time: duration(remaining) })
                  : ""}
              </small>
              {active(j) && <progress max={100} value={j.percent} />}
              {j.error && (
                <details className={withinLimit(j) ? "skip" : "error"}>
                  <summary>{problemText(j.error, w)}</summary>
                  <pre>{j.error_detail || j.error}</pre>
                </details>
              )}
            </div>
            <JobActions job={j} />
          </article>
        );
      })}
    </section>
  );
}
