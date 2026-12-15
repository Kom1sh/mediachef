/**
 * What the components actually put in the document, rendered rather than reasoned
 * about: `renderToStaticMarkup` is the whole test harness (no DOM, no jsdom, no
 * dependency this app did not already ship), the same way `i18n.test.ts` renders a
 * provider to prove the locale reaches a hook.
 *
 * A static render runs no effects, which decides what is testable here and shapes the
 * components accordingly: `JobCard` takes the one `JobView` it draws as a prop —
 * QueuePanel fills itself from an `invoke` no static render will make — so the states
 * that matter most to somebody who cannot see the screen (a failure they have to read,
 * a bar a reader has to announce) can be held still and checked.
 */
import { describe, expect, it } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FileCard } from "./FileCard";
import { JobCard } from "./QueuePanel";
import { SettingsPanel } from "./SettingsPanel";
import { DictationPanel } from "./DictationPanel";
import { DICTS, LocaleProvider, type Locale } from "../lib/i18n";
import { UpdateBar } from "./UpdateBar";
import { AskBar } from "./AskBar";
import type { Updater } from "../lib/useUpdater";
import type { AppSettings, DictationStatus, JobView } from "../lib/types";
import type { Os } from "../lib/platform";

/** The component under the locale the app would give it. */
const render = (locale: Locale, node: ReactElement) =>
  renderToStaticMarkup(createElement(LocaleProvider, { locale, children: node }));

/** A finished-looking job, for tests to bend into the state they care about. */
const job = (over: Partial<JobView> = {}): JobView => ({
  id: 7,
  recipe_id: "transcribe-txt",
  kind: "whisper",
  input: "/Users/me/Videos/holiday.mp4",
  output: "/Users/me/Videos/holiday.transcript.txt",
  status: "running",
  percent: 40,
  ...over,
});

const card = (over: Partial<JobView> = {}, locale: Locale = "en") =>
  render(
    locale,
    createElement(JobCard, {
      job: job(over),
      title: "Transcribe",
      eta: "~00:30 left",
      onCancel: () => {},
      onReveal: () => {},
      onCopyLog: () => {},
      onReport: () => {},
    }),
  );

describe("JobCard", () => {
  it("explains the reported Windows App Control block in Arabic and keeps the log", () => {
    const detail = "whisper spawn: An Application Control policy has blocked this file. (os error 4551)";
    const markup = card(
      { status: "error", error: "The bundled Whisper engine is missing or damaged", error_detail: detail },
      "ar",
    );
    expect(markup).toContain(DICTS.ar.windowsAppControl);
    expect(markup).toContain(detail);
    expect(markup).not.toContain("missing or damaged");
  });

  /* Ruling W3-4's whole point: whisper heard nothing, and the person reading the card
     is told so in their own language. Rust answers with an English sentence plus a
     `no_speech:` marker, and the card is the only thing that can localize it — so this
     asserts the Russian words are on screen and the English ones are not. */
  it("says «no speech» in the reader's own language", () => {
    const failed = {
      status: "error" as const,
      error: "No speech detected in the file.",
      error_detail: "no_speech: nothing recognisable in the audio\nprogress = 100%",
    };
    const ru = card(failed, "ru");
    expect(ru).toContain(DICTS.ru.noSpeech);
    expect(ru).not.toContain("No speech detected in the file.");
    // …and the English UI gets the dictionary's sentence, not Rust's, so the two
    // locales are the same feature rather than a fallback.
    expect(card(failed, "en")).toContain(DICTS.en.noSpeech);
  });

  /* The marker has to *lead* the detail. `error_detail` ends in engine output that
     quotes the user's file name, so a clip called `no_speech.mp4` that failed to
     decode must keep its own error — this is the assertion that pins the anchor. */
  it("keeps the engine's own summary when the marker only appears inside the log", () => {
    const markup = card(
      {
        status: "error",
        error: "The file looks corrupted or is not a media file.",
        error_detail: "ffmpeg exited with code 1\n/x/no_speech.mp4: Invalid data found",
      },
      "ru",
    );
    expect(markup).toContain("The file looks corrupted or is not a media file.");
    expect(markup).not.toContain(DICTS.ru.noSpeech);
  });

  /* A progress bar that a screen reader can read out: the gauge is the track, its
     `aria-valuenow` is the job's own percent, and both bounds are spelled out. The
     states without a bar are the other half of the contract — a stopped run has no
     percentage that would be honest. */
  it("draws a progressbar a reader can announce, and only where there is progress", () => {
    const running = card({ status: "running", percent: 40 });
    expect(running).toContain('role="progressbar"');
    expect(running).toContain('aria-valuenow="40"');
    expect(running).toContain('aria-valuemin="0"');
    expect(running).toContain('aria-valuemax="100"');
    // The fill is the number too, or the bar and its label would disagree.
    expect(running).toContain("width:40%");
    // Named, because several cards can be in flight at once.
    expect(running).toContain("Job progress: Transcribe");

    expect(card({ status: "queued", percent: 0 })).toContain('role="progressbar"');
    expect(card({ status: "done", percent: 100 })).toContain('aria-valuenow="100"');
    for (const status of ["error", "cancelled"] as const) {
      expect(card({ status }), status).not.toContain('role="progressbar"');
    }
  });

  /* The card has room for a name, not for a path — and the badge names the lane in
     the spelling the rest of the project uses. */
  it("shows the file's own name and the lane that ran it", () => {
    const windows = card({ input: "C:\\Users\\me\\Videos\\holiday.mp4" });
    expect(windows).toContain(">holiday.mp4<");
    expect(windows).not.toContain(">C:\\Users");
    expect(card({ kind: "ffmpeg" })).toContain("FFmpeg");
  });
});

/** Апдейтер в покое: настройки рисуются одинаково, пока никто не нажал «Проверить». */
const idleUpdater: Updater = {
  state: { kind: "idle" },
  current: "0.6.1",
  checkNow: () => {},
  install: () => {},
  restart: () => {},
  dismiss: () => {},
  dismissed: false,
};

/**
 * Блок диктовки для тестовых настроек.
 *
 * Вынесен в константу, чтобы добавление поля в `Dictation` правилось в одном
 * месте, а не в каждом наборе настроек: тип общий, и разойтись они не должны.
 * Включён намеренно — выключенная диктовка прячет строку выбора хоткея, и
 * тест на «каждый контрол привязан к настройкам» её бы не увидел.
 */
const dictation = {
  enabled: true,
  hotkey: "RightOption",
  activation: "toggle" as const,
  model: "small",
  preview_model: "tiny",
  input_device: "",
  language: "",
  dictionary: "",
  delivery: "clipboard",
  history_depth: 0,
};

describe("SettingsPanel", () => {
  /* Every control shows what is actually stored. The screen owns no state of its own,
     so a control bound to the wrong field (or to nothing) would show a choice the user
     never made and then save it on the next click.
     The other half — that `onChange` is handed a *whole* `AppSettings` rather than the
     one field that changed — is a type, not a runtime question: the prop's signature
     admits nothing else, and `npm run typecheck` is a gate. */

  it("binds every control to the settings it was handed", () => {
    const settings: AppSettings = {
      language: "ru",
      theme: "dark",
      output_mode: "fixed",
      output_dir: "/Users/me/Готовое",
      notifications: false,
      ffmpeg_workers: 3,
      dictation,
    };
    const markup = render(
      "ru",
      createElement(SettingsPanel, { settings, onChange: () => {}, error: "", updater: idleUpdater }),
    );
    // One radio group per stored choice, each with the stored value checked.
    for (const [name, value] of [
      ["mc-language", "ru"],
      ["mc-theme", "dark"],
      ["mc-output", "fixed"],
      ["mc-workers", "3"],
    ]) {
      const radio = markup.match(new RegExp(`<input[^>]*name="${name}"[^>]*value="${value}"[^>]*>`));
      expect(radio, name).not.toBeNull();
      expect(radio?.[0], name).toContain('checked=""');
    }
    // The switch is a button, so its state is an attribute rather than a `checked`.
    expect(markup).toContain('role="switch" aria-checked="false"');
    // And the fixed folder is printed, because a path the app will write into is not
    // something to keep behind a dialog.
    expect(markup).toContain("/Users/me/Готовое");
  });

  /* Диктовка настраивается только отсюда: файл настроек человек руками не
     правит, и если эти два контрола пропадут, единственным способом включить
     фичу снова станет текстовый редактор. */
  /* Диктовка живёт на своей вкладке, а не среди общих настроек: экран настроек
     не должен ни рисовать её контролы, ни знать её ключи. */
  it("keeps dictation off the general settings screen", () => {
    const settings: AppSettings = {
      language: "ru", theme: "dark", output_mode: "beside",
      output_dir: null, notifications: false, ffmpeg_workers: 1, dictation,
    };
    const markup = render(
      "ru",
      createElement(SettingsPanel, { settings, onChange: () => {}, error: "", updater: idleUpdater }),
    );
    expect(markup).not.toContain("mc-dictation-key");
    expect(markup).not.toContain('role="switch" aria-checked="true"');
  });

  /* Версия работающей сборки и ответ на нажатие «Проверить» — единственное, что
     эта строка обязана сказать. Найденное обновление и ход загрузки живут
     в полосе наверху: если бы они дублировались здесь, два места про одно и то же
     разошлись бы при первой же правке. */
  it("shows the running version and answers a check that found nothing", () => {
    const settings: AppSettings = {
      language: "ru", theme: "dark", output_mode: "beside",
      output_dir: null, notifications: false, ffmpeg_workers: 1, dictation,
    };
    const at = (state: Updater["state"]) =>
      render("ru", createElement(SettingsPanel, {
        settings, onChange: () => {}, error: "", updater: { ...idleUpdater, state },
      }));

    expect(at({ kind: "idle" })).toContain("Установлена версия 0.6.1.");
    expect(at({ kind: "current" })).toContain("Это последняя версия.");
    // Установка из пакетного менеджера — это свойство установки, а не поломка,
    // и звучать она должна не как ошибка.
    const deb = at({ kind: "failed", reason: "AppImage not supported" });
    expect(deb).toContain("пакетный менеджер");
    expect(deb).not.toContain("Не удалось проверить");
    expect(at({ kind: "failed", reason: "dns error" })).toContain("Не удалось проверить: dns error");
  });
});

describe("DictationPanel", () => {
  const settings: AppSettings = {
    language: "ru", theme: "dark", output_mode: "beside",
    output_dir: null, notifications: false, ffmpeg_workers: 1, dictation,
  };
  const panel = (
    over: Partial<AppSettings["dictation"]> = {},
    env: { os?: Os; initialStatus?: DictationStatus | null } = {},
  ) =>
    render("ru", createElement(DictationPanel, {
      settings: { ...settings, dictation: { ...dictation, ...over } },
      onChange: () => {}, error: "", onOpenModels: () => {},
      os: "macos", ...env,
    }));
  // Значение — в регулярку экранированным: в «Ctrl+Option+D» плюс — квантификатор.
  const checked = (markup: string, name: string, value: string) => {
    const v = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return markup.match(new RegExp(`<input[^>]*name="${name}"[^>]*value="${v}"[^>]*>`))?.[0] ?? "";
  };
  const status = (over: Partial<DictationStatus> = {}): DictationStatus => ({
    accessibility: true, microphone: "authorized", log_path: "", wayland: false, active_key:null, registration_error:null, ...over,
  });

  /* Каждый контрол показывает то, что записано: включённость, триггер, обе
     модели. Статический рендер эффектов не гонит, поэтому списка моделей с той
     стороны нет — и контрол обязан всё равно показать записанное значение, а
     не пустую группу. */
  it("binds the switch, the trigger and both models to the settings", () => {
    const markup = panel();
    expect(markup).toContain('role="switch" aria-checked="true"');
    for (const [name, value] of [
      ["mc-dictation-key", "RightOption"],
      ["mc-dictation-model", "small"],
      ["mc-dictation-preview-model", "tiny"],
      ["mc-dictation-delivery", "clipboard"],
    ]) {
      const radio = markup.match(new RegExp(`<input[^>]*name="${name}"[^>]*value="${value}"[^>]*>`));
      expect(radio, name).not.toBeNull();
      expect(radio?.[0], name).toContain('checked=""');
    }
    // Запасные комбинации тоже предложены: одного «правильного» триггера мало,
    // если он у кого-то занят.
    expect(markup).toContain('value="Ctrl+Option+D"');
  });

  /* Пока ответа о разрешении нет, экран так и говорит — а не рисует «не выдан»
     человеку, у которого всё выдано. Счётчик словаря считает по записанному. */
  it("is honest about what it does not know yet", () => {
    const markup = panel({ dictionary: "MediaChef, ffmpeg" });
    expect(markup).toContain(DICTS.ru.permUnknown);
    expect(markup).toContain("17 из 400 знаков");
  });

  /* Выключенная диктовка не прячет настройки: на своей вкладке им прятаться
     незачем, а человек, который её выключил, должен видеть, что именно включит. */
  it("shows every setting even when dictation is off", () => {
    const markup = panel({ enabled: false });
    expect(markup).toContain('role="switch" aria-checked="false"');
    expect(markup).toContain("mc-dictation-key");
    expect(markup).toContain("mc-dictation-model");
  });

  /* Программа одна на три системы, и на Windows и Linux вкладка говорит их
     языком: «Ctrl+Alt+D», а не «⌃⌥ D», без «Универсального доступа», которого
     там нет, и без мак-подсказок про AirPods. Выбранным показано то, что там
     действительно слушается: записанный «Правый ⌥» Rust на ПК заменяет на
     Ctrl+Option+D. Так пользователь на Linux 24.09.2026 и решил, что
     диктовка — чужая мак-фича. */
  for (const os of ["windows", "linux"] as const) {
    it(`speaks the language of ${os}`, () => {
      const markup = panel({ hotkey: "RightOption" }, { os });
      for (const mac of ["⌥", "⌘", "⌃", "AirPods", "macOS", DICTS.ru.setDictationPermission]) {
        expect(markup, mac).not.toContain(mac);
      }
      expect(markup).toContain(DICTS.ru.setDictationMicHintPc);
      // Выбор микрофона остаётся: он нужен на любой системе.
      expect(markup).toContain("mc-dictation-mic");
    });
  }

  /* Windows: одна клавиша, как на маке, а не три разом. Записанный «Правый ⌥»
     там значит правый Ctrl — его и видно выбранным. */
  it("offers one-key triggers on Windows", () => {
    const markup = panel({ hotkey: "RightOption" }, { os: "windows" });
    expect(checked(markup, "mc-dictation-key", "RightCtrl")).toContain('checked=""');
    for (const label of [DICTS.ru.hotkeyRightCtrl, DICTS.ru.hotkeyRightAlt, "Caps Lock"]) {
      expect(markup, label).toContain(label);
    }
    expect(markup).toContain(DICTS.ru.setDictationKeyHintWin);
    expect(markup).not.toContain("Ctrl+Alt+D");
  });

  /* Linux: одиночного перехватчика пока нет — сочетания, но подписанные
     по-человечески. */
  it("offers Ctrl+Alt combinations on Linux", () => {
    const markup = panel({ hotkey: "RightOption" }, { os: "linux" });
    expect(checked(markup, "mc-dictation-key", "Ctrl+Option+D")).toContain('checked=""');
    expect(markup).toContain("Ctrl+Alt+D");
    expect(markup).toContain("Ctrl+Alt+Space");
    expect(markup).toContain(DICTS.ru.setDictationKeyHintPc);
  });

  it("keeps the macOS screen as it was", () => {
    const markup = panel({ hotkey: "RightOption" }, { os: "macos" });
    expect(checked(markup, "mc-dictation-key", "RightOption")).toContain('checked=""');
    expect(markup).toContain(DICTS.ru.hotkeyRightOption);
    expect(markup).toContain(DICTS.ru.setDictationPermission);
    expect(markup).not.toContain("Ctrl+Alt+D");
  });

  /* На Wayland диктовка не работает совсем — вкладка говорит это прямо, и
     только там: на X11 и на других системах предупреждать не о чем. */
  it("warns on Wayland and nowhere else", () => {
    expect(panel({}, { os: "linux", initialStatus: status({ wayland: true }) })).toContain(DICTS.ru.dictWayland);
    expect(panel({}, { os: "linux", initialStatus: status({ wayland: false }) })).not.toContain(DICTS.ru.dictWayland);
    expect(panel({}, { os: "windows", initialStatus: status({ wayland: true }) })).not.toContain(DICTS.ru.dictWayland);
    expect(panel({}, { os: "linux", initialStatus: null })).not.toContain(DICTS.ru.dictWayland);
  });
});

describe("UpdateBar", () => {
  const bar = (state: Updater["state"], over: Partial<Updater> = {}) =>
    render("ru", createElement(UpdateBar, { updater: { ...idleUpdater, state, ...over } }));

  /* Полоса заговаривает сама, поэтому молчать она должна везде, где сказать
     нечего. Состояние «проверяем» и «всё актуально» сюда не относятся: о них
     человек спросил в настройках, там и ответ. */
  it("says nothing until there is something to install", () => {
    for (const state of [
      { kind: "idle" }, { kind: "checking" }, { kind: "current" },
      { kind: "failed", reason: "dns error" },
    ] as Updater["state"][]) {
      expect(bar(state), state.kind).toBe("");
    }
  });

  it("offers the found version, and goes quiet when dismissed", () => {
    const found: Updater["state"] = { kind: "found", version: "0.7.0", notes: "" };
    expect(bar(found)).toContain("Вышла версия 0.7.0.");
    expect(bar(found, { dismissed: true })).toBe("");
  });

  /* Доля рисуется полосой только когда известен размер; иначе о ходе загрузки
     говорят словами, а не врущей на глаз шкалой. */
  it("draws a bar only for a download whose size is known", () => {
    const known = bar({ kind: "downloading", percent: 0.42 });
    expect(known).toContain("Скачиваем обновление — 42%");
    expect(known).toContain("width:42%");

    const unknown = bar({ kind: "downloading", percent: null });
    expect(unknown).toContain("Скачиваем обновление…");
    expect(unknown).not.toContain("width:");
  });

  /* Крестик есть только у предложения: убирать полосу, за которой идёт работа
     или ждёт перезапуск, было бы некуда. */
  it("can only be closed while it is still an offer", () => {
    expect(bar({ kind: "found", version: "0.7.0", notes: "" })).toContain('aria-label="Позже"');
    expect(bar({ kind: "downloading", percent: 0.5 })).not.toContain('aria-label="Позже"');

    const ready = bar({ kind: "ready" });
    expect(ready).toContain("Перезапустить");
    expect(ready).not.toContain('aria-label="Позже"');
  });
});

describe("FileCard", () => {
  /* `basename` handles both separators; this is the test that says why it has to.
     The name is also the ✕ button's accessible name, so a path would be read out
     whole to somebody who cannot see the card. */
  it("names a windows path by its file, in the label and in the button", () => {
    const markup = render(
      "ru",
      createElement(FileCard, {
        path: "C:\\Users\\me\\Videos\\отпуск.mp4",
        info: null,
        probeError: "",
        active: false,
        onSelect: () => {},
        onClear: () => {},
      }),
    );
    expect(markup).toContain(">отпуск.mp4<");
    expect(markup).toContain('aria-label="Убрать отпуск.mp4"');
    expect(markup).not.toContain("C:\\Users");
  });
});

describe("AskBar", () => {
  const bar = (locale: Locale) =>
    render(locale, createElement(AskBar, { onFeedback: () => {}, onStar: () => {}, onDismiss: () => {} }));

  /* The bar talks to someone who did not ask to be talked to, so it must be
     announced politely and say plainly that the cross means «never», not «later». */
  it("is a polite status with both offers and an honest close", () => {
    const html = bar("en");
    expect(html).toContain('role="status"');
    expect(html).toContain("Share feedback");
    expect(html).toContain("Star on GitHub");
    expect(html).toContain('aria-label="Don&#x27;t ask again"');
  });

  it("speaks the reader's language", () => {
    const html = bar("ru");
    expect(html).toContain("Написать отзыв");
    expect(html).toContain("Больше не спрашивать");
    expect(html).not.toContain("Share feedback");
  });
});
