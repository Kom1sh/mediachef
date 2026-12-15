// Escape acts on one layer. Dialogs and editors handle it before the workspace.
export function isEscape(event: KeyboardEvent) {
  return (
    (event.key === "Escape" || event.code === "Escape") &&
    !event.isComposing &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.defaultPrevented
  );
}

export type WorkspaceState = {
  notice: boolean;
  voice: boolean;
  busy: boolean;
  playing: boolean;
  results: boolean;
  queue: boolean;
  file: boolean;
  selection: boolean;
  defaultTask: boolean;
};
export function escapeAction(s: WorkspaceState) {
  if (s.notice) return "dismiss";
  if (s.busy) return "keep";
  if (s.voice) return "back";
  if (s.playing) return "pause";
  if (s.results) return "parameters";
  if (s.selection) return "all";
  if (s.queue) return "confirmClear";
  if (s.file) return "home";
  if (!s.defaultTask) return "defaultTask";
  return "keep";
}
