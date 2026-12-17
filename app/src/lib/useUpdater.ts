import { useCallback, useEffect, useRef, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import type { Update } from "@tauri-apps/plugin-updater";
import {
  installUpdate,
  lookForUpdate,
  relaunch,
  type UpdateState,
} from "./updater";
import { appStorage, type AskStorage } from "./ask";

export interface Updater {
  state: UpdateState;
  current: string;
  checkNow: () => void;
  install: () => void;
  restart: () => void;
  dismiss: () => void;
  dismissed: boolean;
}

export interface StudioUpdater extends Updater {
  prompt: "auto" | "manual" | null;
  skip: () => void;
  show: () => void;
  target: string;
  restartError: string;
}
const skipKey = "mc-skip-update";
const interval = 6 * 60 * 60 * 1000;

export function shouldOffer(
  version: string,
  manual: boolean,
  dismissed: string,
  storage: AskStorage,
) {
  if (manual) return true;
  if (version === dismissed) return false;
  try {
    return version !== storage.getItem(skipKey);
  } catch {
    return true;
  }
}
export function skipVersion(version: string, storage: AskStorage) {
  try {
    storage.setItem(skipKey, version);
  } catch {
    /* Session dismissal still works without persistent storage. */
  }
}

export function useUpdater(): StudioUpdater {
  const [state, setState] = useState<UpdateState>({ kind: "idle" });
  const [prompt, setPrompt] = useState<StudioUpdater["prompt"]>(null);
  const [current, setCurrent] = useState("");
  const [restartError, setRestartError] = useState("");
  const [target, setTarget] = useState("");
  const dismissed = useRef("");
  const found = useRef<Update | null>(null);
  const nextCheck = useRef(0);
  const checking = useRef(false),
    manual = useRef(false),
    installing = useRef(false);

  const run = useCallback(async (loud: boolean) => {
    if (installing.current) return;
    if (loud) {
      manual.current = true;
      setState({ kind: "checking" });
    }
    if (checking.current) return;
    checking.current = true;
    nextCheck.current = Date.now() + interval;
    try {
      const update = await lookForUpdate();
      const previous = found.current;
      found.current = update;
      if (previous) void previous.close().catch(() => {});
      setTarget(update?.version ?? "");
      if (update) {
        setState({
          kind: "found",
          version: update.version,
          notes: update.body ?? "",
        });
        if (
          shouldOffer(
            update.version,
            manual.current,
            dismissed.current,
            appStorage,
          )
        )
          setPrompt(manual.current ? "manual" : "auto");
      } else {
        setPrompt(null);
        setState({ kind: "current" });
      }
    } catch (e) {
      if (manual.current) {
        setState({ kind: "failed", reason: String(e) });
        setTarget("");
      }
    } finally {
      manual.current = false;
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    void getVersion()
      .then(setCurrent)
      .catch(() => {});
  }, []);
  useEffect(() => {
    const probe = () => {
      if (!prompt && Date.now() >= nextCheck.current) void run(false);
    };
    probe();
    const timer = window.setInterval(probe, interval);
    window.addEventListener("focus", probe);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", probe);
    };
  }, [run, prompt]);

  const install = useCallback(async () => {
    const update = found.current;
    if (!update || installing.current || checking.current) return;
    installing.current = true;
    setPrompt("manual");
    setState({ kind: "downloading", percent: null });
    try {
      await installUpdate(update, (percent) =>
        setState({ kind: "downloading", percent }),
      );
      setState({ kind: "ready" });
    } catch (e) {
      installing.current = false;
      setState({ kind: "failed", reason: String(e) });
    }
  }, []);

  function dismiss() {
    dismissed.current = target;
    setPrompt(null);
  }
  return {
    state,
    current,
    target,
    prompt,
    restartError,
    checkNow: () => void run(true),
    install,
    restart: () => {
      setRestartError("");
      void relaunch().catch((e) => setRestartError(String(e)));
    },
    dismiss,
    dismissed: !prompt,
    skip: () => {
      if (state.kind !== "found") return;
      skipVersion(state.version, appStorage);
      dismiss();
    },
    show: () => setPrompt("manual"),
  };
}
