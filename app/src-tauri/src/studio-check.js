// Opt-in local integration check. Runs only with MEDIACHEF_SELFTEST=studio.
// Use the bundled examples and a fresh output directory, never a microphone.
(async () => {
  const $ = (s) => document.querySelector(s),
    sleep = (n) => new Promise((r) => setTimeout(r, n)),
    invoke = window.__TAURI_INTERNALS__.invoke;
  const log = (msg) =>
    invoke("plugin:event|emit", { event: "studio:report", payload: msg });
  const wait = async (f, label, ms = 12000) => {
    let limit = Date.now() + ms;
    while (Date.now() < limit) {
      if (f()) return;
      await sleep(100);
    }
    throw Error(label + " " + document.body.innerText.slice(-520));
  };
  const click = async (selector) => {
    await wait(() => $(selector) && !$(selector).disabled, selector);
    $(selector).click();
    await sleep(240);
  };
  async function esc(expect, tag, target = document.activeElement) {
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    await sleep(220);
    if (!expect())
      throw Error("Esc: " + tag + " " + document.body.innerText.slice(-280));
    await log(["escape", tag]);
  }
  const task = (n) => click('[data-task="' + n + '"]');
  const check = async (name) => {
    let issues = Array.from(
      document.querySelectorAll(
        "header,nav,aside,#firstRun,#choose,.sampleLinks,.localHint,#edit,.precision,.row,.vsettings,.choice,select,#output,#go,#listen,#queue,#transcript",
      ),
    )
      .filter(
        (n) =>
          n.getBoundingClientRect().width &&
          (n.getBoundingClientRect().right > innerWidth + 2 ||
            n.getBoundingClientRect().bottom > innerHeight + 2 ||
            n.scrollWidth > n.clientWidth + 3),
      )
      .map((n) => n.id || n.className);
    const arrows = Array.from(
      document.querySelectorAll(".control select,#folder"),
    ).map((n) => {
      let b = n.getBoundingClientRect(),
        a = (
          n.tagName === "SELECT" ? n.nextElementSibling : n.lastElementChild
        ).getBoundingClientRect();
      return [
        n.id,
        Math.round(b.right - a.right),
        Math.round((b.top + b.bottom - a.top - a.bottom) / 2),
      ];
    });
    await log([name, innerWidth, innerHeight, issues, arrows]);
  };
  const run = async (name) => {
    await check(name);
    await click("#go");
    await wait(
      () => $("#view") || $(".error") || ($("#notice") && !$("#cancel")),
      "job " + name,
      90000,
    );
    const j = await invoke("jobs");
    await check("finished-" + name);
    await log(
      j
        .slice(-3)
        .map((x) => [
          x.recipe_id,
          x.status,
          x.output,
          x.error_detail?.slice(0, 320),
        ]),
    );
    if (!$("#view") || $(".error"))
      throw Error("job " + name + " " + document.body.innerText.slice(-370));
    await click("#output .spread button:last-child");
  };
  try {
    await wait(() => $("#example"), "start");
    const assert = (cond, message) => {
      if (!cond) throw Error(message);
    };
    const elText = (s) => $(s)?.textContent?.trim() || "";
    const drag = async (paths, auto = false) => {
      const emit = (event) =>
        invoke("plugin:event|emit", {
          event: "tauri://drag-" + event,
          payload: { paths, position: { x: 260, y: 225 } },
        });
      await emit("enter");
      await wait(
        () => document.body.classList.contains("over"),
        "drag enter",
        2200,
      );
      await emit("drop");
      await wait(
        () =>
          !document.body.classList.contains("over") &&
          !!$(auto ? "#autoPick" : "#go"),
        "drop",
        6600,
      );
      await sleep(380);
    };
    const inspect = async (tag) => {
      const shortcuts = Array.from(document.querySelectorAll("nav button")).map(
        (n) => n.dataset.task,
      );
      await task("catalog");
      const list = Array.from(document.querySelectorAll(".catalogItem")).map(
        (n) => n.dataset.id,
      );
      await log([tag, shortcuts, list]);
      assert(
        !document.querySelector(".catalogItem:disabled"),
        "unavailable action visible",
      );
      await esc(() => !$("dialog") && !!$("#go"), "close " + tag);
      return { shortcuts, list };
    };
    const text = async (tag) => {
      await click("#go");
      await wait(
        () => !!$("#openText") || !!$(".error"),
        tag + " transcription",
        120000,
      );
      await click("#openText");
      await wait(() => elText("#textResult").length > 5, tag + " result");
      await log([tag, elText("#textResult").slice(0, 65)]);
      if ($("#readFile")) {
        const s = $("#readFile");
        assert(s.options.length === 2, "batch size");
        s.selectedIndex = 1;
        s.dispatchEvent(new Event("change", { bubbles: true }));
        await sleep(360);
        assert(elText("#textResult").length > 5, "batch preview");
      }
      await esc(() => !$("dialog") && !!$("#openText"), "return from " + tag);
      await esc(() => !!$("#go"), "result to parameters " + tag);
    };
    assert(
      elText("#firstRun h1") === "Видео и аудио в текст",
      "initial intent",
    );
    assert(elText("#dropHint").includes("Перетащите"), "drop hint");
    await check("first-run");
    const modalSize = async (name) => {
      const d = $("dialog"),
        r = d.getBoundingClientRect();
      const items = [...d.querySelectorAll(".model")].map((e) =>
        Math.round(e.getBoundingClientRect().height),
      );
      const info = [
        name,
        Math.round(r.width),
        Math.round(r.height),
        d.scrollHeight - d.clientHeight,
        items,
      ];
      await log(info);
      assert(
        r.height < innerHeight - 12 &&
          r.width < innerWidth &&
          r.height > 60 &&
          d.scrollHeight <= d.clientHeight + 1,
        "modal geometry " + name,
      );
      if (name === "models")
        assert(
          items.length === 4 && Math.max(...items) < 76 && r.height < 460,
          "stretched models",
        );
    };
    await click("#recipes");
    assert(
      document.querySelectorAll(".catalogItem").length === 19,
      "all recipes",
    );
    await modalSize("recipes");
    const find = $("#find");
    find.focus();
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(find, "GIF");
    find.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(100);
    await esc(
      () => !$("dialog") && !!$("#firstRun"),
      "recipes with query",
      find,
    );
    await task("compress-video-size");
    await esc(() => elText("#firstRun h1") === "Видео и аудио в текст", "home");

    await click("#models");
    await modalSize("models");
    await click("dialog .removeModel");
    await modalSize("removal");
    await esc(() => !!$(".modelList"), "back to models");
    await esc(() => !$("dialog"), "close models");

    await click("#prefs");
    await modalSize("preferences");
    await click("#about");
    await modalSize("about");
    assert(!$("#about").innerText.includes("MediaChef"), "version inside tab");
    assert(document.title === "MediaChef", "constant window title");
    await esc(() => !$("dialog"), "close preferences");

    await log(["key-status", await invoke("dictation_status")]);
    const audio = await invoke("studio_example", { audio: true }),
      video = await invoke("studio_example", { audio: false });
    if (window.checkParity) {
      const choose = async (id) => {
        await click("#recipes");
        await click('dialog [data-id="' + id + '"]');
        await wait(() => !$("dialog") && $("#go"), id);
        if ($("#model")) {
          $("#model").value = "tiny";
          $("#model").dispatchEvent(new Event("change", { bubbles: true }));
          await sleep(140);
        }
      };
      const field = async (id, val) => {
        const el = $(id);
        el.focus();
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(el, val);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        await sleep(130);
        el.blur();
        await sleep(150);
      };
      const exec = async (id) => {
        const count = (await invoke("jobs")).length;
        await click("#go");
        await wait(
          () => $("#again") || $("dialog") || ($("#notice") && !$("#cancel")),
          id,
          120000,
        );
        const jobs = (await invoke("jobs")).slice(count);
        await log([
          "recipe",
          id,
          jobs.map((j) => [j.recipe_id, j.status, j.output, j.error]),
          elText("#notice"),
          elText("#output small"),
        ]);
        assert(
          jobs.length === 1 &&
            jobs[0].status === "done" &&
            jobs[0].recipe_id === id,
          "recipe " + id,
        );
        if ($("#again")) await click("#output .spread button:last-child");
        if ($("dialog")) throw Error("modal: " + elText("dialog"));
      };
      const vshort = await invoke("studio_example", {
        audio: false,
        fragment: true,
      });
      const select = async (id, value) => {
        const el = $(id);
        el.value = value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        await sleep(175);
      };
      await click("#prefs");
      for (const l of [
        "en",
        "es",
        "pt",
        "fr",
        "de",
        "pl",
        "it",
        "ar",
        "zh",
        "ru",
      ]) {
        await select("#uiLanguage", l);
        assert(document.documentElement.lang === l, "language " + l);
        const overflow = Array.from(
          document.querySelectorAll(
            "header,nav button,dialog,.choice,#firstRun,.importZone",
          ),
        )
          .filter((x) => x.scrollWidth > x.clientWidth + 3)
          .map((x) => x.id || x.className || x.textContent);
        await log(["language", l, elText("#firstRun h1"), overflow]);
      }
      await select("#theme", "light");
      assert(
        getComputedStyle(document.documentElement).colorScheme === "light",
        "theme",
      );
      await select("#theme", "dark");
      await click("#about");
      await click("#checkUpdate");
      await wait(
        () => !$("#checkUpdate") || !$("#checkUpdate").disabled,
        "update",
        30000,
      );
      await log(["update", elText("#updateStatus")]);
      await click(".modalClose");
      await drag([video, vshort]);
      await click("#batch .focusFile");
      assert($("#backBatch") && $("#edit"), "select one");
      await click("#backBatch");
      assert($("#batch"), "return to batch");
      await choose("compress-video-size");
      await field("#size", "10");
      await click("#go");
      await wait(() => $("#again"), "batch", 90000);
      assert(
        elText("#batch").includes("Уже подходит") &&
          !elText("#batch").includes("В очереди"),
        "bad batch status",
      );
      await log(["batch-complete", elText("#batch"), elText("#output")]);
      const before = (await invoke("jobs")).length;
      await click("#again");
      await wait(() => $("#again"), "retry", 90000);
      assert(
        (await invoke("jobs")).length === before,
        "retry duplicated success",
      );
      await log(["batch-retry", elText("#batch"), elText("#output")]);
      await field("#size", "3");
      await click("#again");
      await wait(() => $("#again"), "retry corrected", 90000);
      assert(
        (await invoke("jobs")).length === before + 1 &&
          elText("#output").includes("2 из 2"),
        "retry corrected",
      );
      await log(["retry-corrected", elText("#output")]);
      await field("#size", "10");
      await choose("compress-video-crf");
      await click("#go");
      await click(".cancelOne");
      await wait(() => elText("#batch").includes("Отменено"), "one cancelled");
      assert(!$("#add").disabled, "background add");
      await drag([audio]);
      await click("#jobs");
      await log(["history", elText("#jobList").slice(0, 320)]);
      assert(
        $("#jobList .jobItem") && elText("#jobList").includes("отменено"),
        "history",
      );
      await click(".modalClose");
      for (const id of [
        "convert-mp3-wav",
        "transcribe-to-txt",
        "transcribe-to-srt",
        "transcribe-to-vtt",
        "transcribe-to-json",
        "translate-to-en-srt",
        "translate-to-en-txt",
      ]) {
        await choose(id);
        await exec(id);
      }
      await click("#close");
      await drag([video]);
      for (const id of [
        "compress-video-size",
        "compress-video-crf",
        "convert-mp4-mkv",
        "custom-ffmpeg",
        "extract-audio-mp3",
        "remove-audio",
        "resize-720p",
        "video-to-gif",
        "video-to-text",
        "video-burn-subtitles",
        "trim-lossless",
        "video-subtitles-srt",
      ]) {
        await choose(id);
        if (id === "trim-lossless" || id === "video-subtitles-srt") {
          await field("#start", "00:02.000");
          await field("#end", "00:12.000");
          await log([
            "bounds",
            id,
            $("#start").value,
            $("#end").value,
            elText("#output small"),
          ]);
        }
        await exec(id);
      }
      await click("#close");
      if ($("#confirmClose")) await click("#confirmClose");
      await click("#recipes");
      await click('dialog [data-id="custom-ffmpeg"]');
      await invoke("plugin:event|emit", {
        event: "tauri://drag-drop",
        payload: {
          paths: [(await invoke("settings_get")).output_dir + "/fixture.png"],
          position: { x: 260, y: 225 },
        },
      });
      await sleep(650);
      await log(["image", elText("#notice"), !!$("#go")]);
      assert($("#rawInput") && $("#go"), "PNG import");
      const cmd = $("#custom");
      Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      ).set.call(cmd, "-loop 1 -i {input} -t 1 -pix_fmt yuv420p {output}");
      cmd.dispatchEvent(new Event("input", { bubbles: true }));
      await sleep(180);
      await exec("custom-ffmpeg");
      await log("PASS");
      return;
    }
    await task("auto");
    assert($("#firstRun") && elText("h1").includes("файлом"), "auto import");
    const originalJobs = (await invoke("jobs")).length;
    const autoCheck = async (tag) => {
      await check(tag);
      const list = Array.from(
        document.querySelectorAll("#autoPick .catalogItem"),
      ).map((n) => n.dataset.id);
      assert(
        !$("#go") &&
          !$("#autoPick .catalogItem[aria-pressed=true]") &&
          list.length > 0,
        tag + " has no implicit recipe",
      );
      assert(
        (await invoke("jobs")).length === originalJobs,
        "auto should not enqueue",
      );
      assert(
        ![
          ...document.querySelectorAll(
            "#autoPick,#autoPick .catalog, #autoPick .filters, #autoPick .autoFiles,#autoPick #autoResults,nav",
          ),
        ].some(
          (n) =>
            n.scrollWidth > n.clientWidth + 2 ||
            n.getBoundingClientRect().bottom > innerHeight + 1,
        ),
        "auto overflow",
      );
      await log([tag, list]);
      return list;
    };
    await drag([audio], true);
    const audioList = await autoCheck("auto-audio");
    assert(
      audioList.includes("convert-mp3-wav") &&
        !audioList.includes("video-to-gif"),
      "auto audio actions",
    );
    await click('#autoPick [data-id="convert-mp3-wav"]');
    assert(elText("#go").includes("WAV"), "auto choose WAV");
    await esc(() => !!$("#autoPick"), "auto return to recipes");
    await click("#close");
    await drag([video, audio], true);
    const mixed = await autoCheck("auto-batch");
    assert(
      mixed.includes("transcribe-to-txt") &&
        !mixed.includes("convert-mp3-wav") &&
        !mixed.includes("extract-audio-mp3"),
      "intersection",
    );
    await click(".autoEntry:last-child .focusFile");
    await wait(
      () => !!$("#autoPick audio") && !!$("#backBatch"),
      "auto focus file",
    );
    await click("#backBatch");
    await wait(
      () => document.querySelectorAll(".autoEntry").length === 2,
      "auto restore list",
    );
    await click(".autoEntry:last-child > button");
    await wait(() => !!$("#autoPick video"), "auto remaining video");
    const videoList = await autoCheck("auto-video");
    assert(
      videoList.includes("extract-audio-mp3") &&
        videoList.includes("video-to-gif"),
      "restored actions",
    );
    await click('#autoPick [data-id="extract-audio-mp3"]');
    assert(elText("#go").includes("MP3"), "auto choose MP3");
    await click("#close");
    await task("transcribe-to-txt");
    await drag([audio]);
    assert(elText("#go") === "Создать TXT", "mp3 default");
    const audioTasks = await inspect("audio-tasks");
    assert(
      !audioTasks.list.includes("video-to-gif") &&
        !audioTasks.shortcuts.includes("compress-video-size") &&
        audioTasks.list.includes("convert-mp3-wav"),
      "audio tasks",
    );
    await click("#recipes");
    assert(
      document.querySelectorAll(".catalogItem").length === 19,
      "all recipes after mp3",
    );
    await modalSize("recipes-mp3");
    await click("dialog button");
    await text("mp3-text");
    await esc(() => !!$("#firstRun"), "close single input");

    await drag([video, audio]);
    const common = await inspect("common-tasks");
    assert(
      !common.list.includes("extract-audio-mp3") &&
        !common.list.includes("convert-mp3-wav") &&
        common.list.includes("transcribe-to-txt"),
      "batch filter",
    );
    await text("batch-text");
    await esc(() => !!$("#confirm"), "ask to clear batch");
    await esc(
      () => !$("dialog") && document.querySelectorAll(".remove").length === 2,
      "keep batch",
    );
    await click("#queue");
    await click("#confirm");
    await drag([video]);
    await wait(() => $("video")?.readyState >= 2, "loaded", 20000);
    const vtasks = await inspect("video-tasks");
    assert(
      vtasks.list.includes("video-to-text") &&
        vtasks.shortcuts.includes("extract-audio-mp3") &&
        !vtasks.list.includes("transcribe-to-txt"),
      "video tasks",
    );
    await text("video-text");
    await click("#close");
    await task("compress-video-size");
    await click("#example");

    await wait(() => $("video")?.readyState >= 2, "video loaded", 24000);
    await click("#play");
    await sleep(620);
    await esc(() => $("video").paused && !!$("#edit"), "pause player");
    const field = $("#start"),
      initial = field.value;
    field.focus();
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(field, "00:01.100");
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(100);
    await esc(
      () => field.value === initial && !!$("#edit"),
      "revert boundary",
      field,
    );
    await click("#folder");
    await esc(() => !$("dialog") && !!$("#edit"), "close folder");
    await click("#more");
    await esc(() => !$("dialog") && !!$("#edit"), "close details");
    await click("#split");
    await esc(
      () => $("#all").getAttribute("aria-pressed") === "true",
      "reset selected fragment",
    );
    await esc(() => !!$("#confirmClose"), "protect marked file");
    await esc(() => !$("dialog") && !!$("#edit"), "keep ranges");

    await log([
      "player",
      $("video").videoWidth,
      $("video").currentTime,
      $("video").duration,
    ]);
    await wait(
      () =>
        $("#film").style.backgroundImage.includes("url") &&
        $("#audio").style.backgroundImage.includes("url"),
      "strip/wave",
      18000,
    );
    await click("#go");
    await esc(() => !!$("#cancel") && !$("dialog"), "keep running encode");
    await click("#cancel");
    await wait(() => !$("#cancel"), "cancel");
    await sleep(450);
    await log(["cancelled", (await invoke("jobs")).at(-1)?.status]);
    if ($("#again")) await click("#output .spread button:last-child");
    await run("compress");
    await task("trim-lossless");
    await run("trim");
    await task("extract-audio-mp3");
    await click("#all");
    for (const value of ["128k", "192k", "320k"]) {
      const select = $("#bitrate");
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await sleep(260);
      await run("mp3-" + value);
    }
    await task("video-to-gif");
    await click("#checkLoop");
    await wait(() => $("#previewgif")?.naturalWidth > 0, "gif");
    await esc(() => !$("dialog") && !!$("#go"), "close GIF preview");
    await run("gif");
    await task("video-subtitles-srt");
    await run("subtitles-clip");
    await click("#all");
    await run("subtitles-full");
    await click("#add");
    await click("#sample");
    await wait(() => $("#batch"), "queue");
    await run("batch");
    await click("#queue");
    await click("#confirm");
    await task("voice");
    await check("voice");
    const mode = $("#activation");
    assert(mode && mode.value === "toggle", "default is a second press");
    assert(
      Array.from(mode.options)
        .map((x) => x.value)
        .join(",") === "toggle,hold,auto",
      "activation options",
    );
    await log([
      "dictation-activation",
      mode.value,
      mode.selectedOptions[0].textContent,
    ]);
    await click("#voice-example");
    await esc(() => !!$("#voice"), "cancel local recognition");
    await wait(() => !$("#voice-example").disabled, "cancel example");
    assert(
      $("#transcript").classList.contains("muted"),
      "cancel must not deliver text",
    );
    await click("#voice-example");
    await wait(
      () => !$("#transcript").classList.contains("muted"),
      "dictation",
      65000,
    );
    await log(["dictation", $("#transcript").textContent.slice(0, 75)]);
    await esc(() => !!$("#firstRun"), "leave voice");
    await task("voice");
    assert(!$("#transcript").classList.contains("muted"), "voice text lost");
    await esc(() => !!$("#firstRun"), "return to home");
    await click("#models");
    await log(["models", $("dialog").innerText]);
    await click("dialog button");
    await click("#prefs");
    await check("prefs");
    await click("dialog button");
    await log("PASS");
  } catch (e) {
    await log(["ERROR", String(e), e.stack]);
    await log("FAIL");
  }
})();
