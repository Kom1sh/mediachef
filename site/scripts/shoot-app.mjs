/**
 * Снимает интерфейс приложения на каждом языке — по кадру на локаль и тему.
 *
 * Зачем: на сайте лежал ОДИН скриншот, снятый с русского интерфейса, и он
 * показывался на всех десяти локалях. Англоязычному посетителю картинка
 * сообщала, что программа русская, — то есть ровно обратное правде, потому что
 * интерфейс переведён на все десять.
 *
 * Почему не снимаем экран. Оконный режим `screencapture -l` у Tauri отдаёт
 * белую заглушку: содержимое WKWebView не попадает в тот слой, откуда он
 * читает. Полноэкранный снимок с обрезкой по границам окна берёт то, что
 * ВИДНО, — и дважды поймал чужие окна вместо приложения, включая браузер
 * с личными данными. Оба подхода отвергнуты.
 *
 * Вместо этого мы поднимаем собранный фронтенд приложения в headless-браузере
 * и подставляем ему Tauri IPC. Отрисовывается настоящий `App` — тот же код,
 * что в поставке, — поэтому кадр не может разойтись с программой. Побочно это
 * воспроизводимо: чтобы обновить картинки после редизайна, достаточно снова
 * запустить скрипт, а не ловить окно на своём экране.
 *
 * Запуск:  npm run shots     (сначала соберите фронтенд: cd ../app && npm run build)
 */
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile, readdir, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { parse } from "yaml";

const here = fileURLToPath(new URL(".", import.meta.url));
const APP_DIST = join(here, "..", "..", "app", "dist");
const OUT = join(here, "..", "src", "assets");

const LOCALES = ["en", "ru", "es", "pt", "fr", "de", "pl", "it", "ar", "zh"];
const THEMES = ["light", "dark"];

// Размер окна приложения по умолчанию (tauri.conf.json) и множитель Retina:
// 1180×760 @2x = 2360×1520, ровно как у снимков, которые лежали до этого.
const WIDTH = 1180;
const HEIGHT = 760;
const SCALE = 2;

if (!existsSync(join(APP_DIST, "index.html"))) {
  console.error(`нет собранного фронтенда в ${APP_DIST}`);
  console.error("сначала: cd app && npm run build");
  process.exit(1);
}

// --tasks opens the built 1.0 workspace and its bundled example. The IPC
// responses below are limited to that local sample. No personal files or devices.
const tasks = process.argv.includes("--tasks");
const sample = join(here, "../../app/src-tauri/aurora.mp4");
const tools = join(here,"../../target/release");
const bin = tool => process.env[tool.toUpperCase()] || (existsSync(join(tools,tool)) ? join(tools,tool) : tool);
let media, preview, info;
if (tasks) {
  await mkdir(join(OUT, "tasks"), { recursive: true });
  media = await readFile(sample);
  const raw = JSON.parse(execFileSync(bin("ffprobe"), ["-v","error","-show_streams","-show_format","-of","json",sample]));
  info = { media_type:"video", duration_s:Number(raw.format.duration),size_bytes:media.length,raw };
  const still = (args,codec) => execFileSync(bin("ffmpeg"),["-nostdin","-v","error","-i",sample,...args,"-frames:v","1","-c:v",codec,"-f","image2pipe","pipe:1"],{maxBuffer:8*1024*1024});
  preview = {
    frames: "data:image/jpeg;base64,"+still(["-an","-vf","fps=0.96:round=up,scale=144:80:force_original_aspect_ratio=increase,crop=144:80,setsar=1,tile=24x1:nb_frames=24","-q:v","3"],"mjpeg").toString("base64"),
    wave: "data:image/png;base64,"+still(["-vn","-filter_complex","aformat=channel_layouts=mono,aresample=2000,showwavespic=s=1600x100:colors=0x70d6ac:scale=sqrt"],"png").toString("base64"),
    source: "/aurora.mp4",
  };
}
async function shootTasks(page, locale, theme) {
  const shot = async name => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const issues = await page.evaluate(()=>[...document.querySelectorAll("header,nav,nav button,#go,#edit,.precision,#options,#voice,.record, #output")].filter(el=>el.scrollWidth>el.clientWidth+3 || el.getBoundingClientRect().bottom>innerHeight+1).map(el=>el.id||el.className||el.textContent.slice(0,24)));
    if(issues.length) console.warn("overflow",locale,name,issues);
    await page.mouse.move(1,1);
    await page.screenshot({path:join(OUT,"tasks",name+"-"+locale+"-"+theme+".jpg"),quality:90,type:"jpeg"});
    made++;
  };
  await page.locator("#example").click();
  await page.waitForFunction(()=> document.querySelector("video")?.readyState>=2 && document.querySelector("#film")?.style.backgroundImage.includes("url") && document.querySelector("#audio")?.style.backgroundImage.includes("url"));
  for (const [task,op] of Object.entries({transcribe:"video-to-text",srt:"video-subtitles-srt",compress:"compress-video-size",mp3:"extract-audio-mp3",trim:"trim-lossless",gif:"video-to-gif",dictation:"voice"})) {
    await page.locator('[data-task="'+op+'"]').click();
    if(task==="dictation") await page.waitForSelector("#listen");
    else {
      await page.waitForSelector("#go");
      await page.waitForFunction(()=>{const v=document.querySelector("video");return v?.readyState>=2&&!v.seeking&&v.currentTime>0});
    }
    await shot(task);
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
};

// Свой статический сервер, а не `vite dev`: снимаем ровно тот бандл, который
// уезжает в поставку, без подстановок и оверлеев режима разработки.
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (tasks && path === "/aurora.mp4") {
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]),media.length-1) : media.length-1;
    res.writeHead(range?206:200, {"content-type":"video/mp4","accept-ranges":"bytes","content-length":end-start+1,...(range?{"content-range":"bytes "+start+"-"+end+"/"+media.length}:{})});
    res.end(media.subarray(start,end+1));return;
  }
  const rel = normalize(path === "/" ? "/index.html" : path).replace(/^(\.\.[/\\])+/, "");
  const file = join(APP_DIST, rel);
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

/**
 * Подставной Tauri IPC. Возвращает ровно то, что нужно пустому главному экрану:
 * пустая очередь, реальный каталог рецептов и выбранная тема.
 *
 * Неизвестная команда отвечает null, а не падает: любой вызов, о котором я не
 * подумал, тогда просто ничего не меняет на экране — вместо необработанного
 * промиса, который снял бы половину интерфейса.
 */
const recipesDir = join(here, "..", "..", "recipes");
const recipes = await Promise.all((await readdir(recipesDir))
  .filter(name => name.endsWith(".yaml"))
  .map(async name => ({ params: [], ...parse(await readFile(join(recipesDir, name), "utf8")) })));
function tauriStub(locale, theme, version) {
  return `
    const CANNED = {
      "recipes": ${JSON.stringify(recipes)},
      "jobs": [],
      "models_list": [{id:"small",installed:true,approx_bytes:488000000},{id:"tiny",installed:true,approx_bytes:78000000}],
      "probe_file": ${JSON.stringify(info??null)},
      "studio_example": "aurora.mp4",
      "dictation_status": {active_key:"RightOption",accessibility:true,microphone:"authorized",log_path:"dictation.log"},
      "dictation_input_devices": [],
      "settings_get": {
        language: ${JSON.stringify(locale)},
        theme: ${JSON.stringify(theme)},
        output_mode: "beside",
        output_dir: null,
        notifications: true,
        ffmpeg_workers: 1,
        dictation:{enabled:true,hotkey:"RightOption",activation:"toggle",input_device:"",model:"small",preview_model:"tiny",language:"",delivery:"clipboard",dictionary:""},
      },
      "system_locale": ${JSON.stringify(locale)},
      "platform_info": "macos aarch64",
      "plugin:app|version": ${JSON.stringify(version)},
      "plugin:updater|check": null,
    };
    const previews = ${JSON.stringify(preview||{})};
    window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {unregisterListener:()=>{}};
    window.__TAURI_INTERNALS__ = {
      invoke: (cmd,args) => Promise.resolve(cmd === "studio_preview" ? previews[args.kind] : cmd in CANNED ? CANNED[cmd] : null),
      transformCallback: (cb) => { const id = Math.random(); window[id] = cb; return id; },
      unregisterCallback: () => {},
      convertFileSrc: (p) => p,
      // Не пустышка: getCurrentWindow()/getCurrentWebview() читают отсюда label,
      // и без него подписка на события падает с «reading 'label'» — а падает она
      // в App на монтировании, то есть интерфейс не отрисовывается вообще.
      // Имя окна — то же, что в tauri.conf.json.
      metadata: {
        currentWindow: { label: "main" },
        currentWebview: { label: "main" },
      },
    };
    // index.html читает это до первой отрисовки, чтобы не мигнуть чужой темой.
    try { localStorage.setItem("mc-theme", ${JSON.stringify(theme)}); } catch {}
  `;
}

const version = JSON.parse(
  await readFile(join(here, "..", "..", "app", "src-tauri", "tauri.conf.json"), "utf8"),
).version;

const browser = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {});
let made = 0;
try {
  for (const locale of LOCALES) {
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: { width: WIDTH, height: HEIGHT },
        deviceScaleFactor: tasks ? 1 : SCALE,
        colorScheme: theme,
      });
      await context.addInitScript(tauriStub(locale, theme, version));
      const page = await context.newPage();
      await page.goto(base, { waitUntil: "load" });
      // Ждём не таймер, а сам интерфейс: приглашение положить файл появляется
      // после того, как локаль доехала из подставного settings_get.
      await page.waitForSelector("#firstRun #choose", { timeout: 15000 });
      await page.waitForFunction(
        ([lang, mode]) => document.documentElement.lang === lang && document.documentElement.dataset.theme === mode,
        [locale, theme],
      );
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(
        () => document.documentElement.lang && document.fonts.status === "loaded",
        null,
        { timeout: 15000 },
      );
      if (tasks) {
        await shootTasks(page, locale, theme);
        await context.close();
        continue;
      }
      const out = join(OUT, `app-main-${locale}-${theme}.png`);
      await page.screenshot({ path: out });
      const lang = await page.evaluate(() => document.documentElement.lang);
      const dir = await page.evaluate(() => document.documentElement.dir);
      const title = await page.textContent("main h1");
      console.log(`${locale}/${theme}: lang=${lang} dir=${dir || "ltr"} «${title?.trim()}»`);
      made += 1;
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`\nготово: ${made} кадров в site/src/assets/`);
