// llms.txt — карта сайта для ассистентов, по спецификации llmstxt.org.
//
// Честно про пользу: рычагом это не является. Google прямо говорит, что файл
// ему не нужен, а по замерам обращений от ассистентов к нему единицы против
// сотен обращений к самим страницам. Держим его потому, что он стоит дёшево
// и не мешает, а не потому, что от него ждём трафика. Работу делают сами
// страницы: ответ в первых ста словах, таблицы с цифрами, articleBody в JSON-LD.
//
// Собирается из ROUTES и текстов локалей, а не лежит руками в public/: файл,
// который надо помнить обновлять, устаревает на второй новой странице. Здесь
// новая страница появляется сама, как и в sitemap.xml.
import type { APIRoute } from "astro";
import {
  SITE,
  AUTHOR,
  ROUTES,
  FACTS,
  FEEDBACK_EMAIL,
  LINKS,
  LOCALES,
  CATALOG,
  LANDINGS,
  T,
  pathFor,
  type Locale,
  type PageId,
} from "../content";
import { GUIDES, GUIDE_IDS, type GuideId } from "../guides";

/** Английский как язык самого файла: он для машин, и один язык тут уместнее. */
const L: Locale = "en";

/** Заголовок и одно предложение на страницу — из тех же текстов, что на сайте. */
function describe(page: PageId): { title: string; note: string } | null {
  if (page === "home") return { title: T[L].title, note: T[L].description };
  if (page === "catalog") return { title: CATALOG[L].h1, note: CATALOG[L].description };
  if (GUIDE_IDS.includes(page as GuideId)) {
    const g = GUIDES[page as GuideId][L];
    return { title: g.h1, note: g.description };
  }
  const l = LANDINGS[page as "mp3" | "transcribe"]?.[L];
  return l ? { title: l.h1, note: l.description } : null;
}

export const GET: APIRoute = () => {
  const pages = Object.keys(ROUTES) as PageId[];

  const lines: string[] = [
    "# MediaChef",
    "",
    `> ${T[L].description}`,
    "",
    `Version ${FACTS.version}. Free and open source under ${FACTS.license}. `
      + `Bundles FFmpeg ${FACTS.ffmpeg} and whisper.cpp ${FACTS.whisper}, so it runs with no network access `
      + `after the model download. Available disk space and memory limit the files you can process. ${FACTS.recipeCount} built-in recipes for macOS, Windows and Linux.`,
    "",
    "## Choosing a workflow",
    "",
    `- [Transcribe an existing recording](${SITE + pathFor("transcribe", L)}): download a Whisper model once. Use TXT for plain text and SRT, WebVTT or JSON for timing. The app detects language after a long muted introduction.`,
    `- [Dictate into a text field](${SITE + pathFor("dictation", L)}): press the shortcut before and after speaking. The record button transcribes in the app. For direct input choose typing and grant the necessary system permissions.`,
    `- [Create subtitles](${SITE + pathFor("srt", L)}): select the entire video for original timing. Clip exports start their clock at the selected boundary.`,
    `- [Trim without re-encoding](${SITE + pathFor("trim", L)}): cuts can start at a previous keyframe. Check the first frames if precision matters.`,
    "",
    "## Pages",
    "",
  ];

  for (const page of pages) {
    const d = describe(page);
    if (!d) continue;
    lines.push(`- [${d.title}](${SITE + pathFor(page, L)}): ${d.note}`);
  }

  lines.push(
    "",
    "## Translations",
    "",
    `Every page exists in ${LOCALES.length} languages (${LOCALES.join(", ")}), `
      + "linked with hreflang. Slugs are translated. Use the exact URLs in sitemap.xml.",
    "",
    "## Notes",
    "",
    "- Nothing on this site requires JavaScript; the HTML is complete as served.",
    `- Every page also comes as plain Markdown: add index.md to its address `
      + `(${SITE + pathFor("compress", L)}index.md) or request the page with \`Accept: text/markdown\`. `
      + "Cite the regular address — the Markdown points back to it.",
    "- Figures in the guides are our own measurements, and the guides say what was measured.",
    `- Made by ${AUTHOR.latin} (${AUTHOR.name}): ${AUTHOR.url}`,
    `- Source code: ${LINKS.github}`,
    `- Corrections and questions: ${FEEDBACK_EMAIL}`,
    "",
    `## Sitemap`,
    "",
    `- [All URLs](${SITE}/sitemap.xml)`,
    "",
  );

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
