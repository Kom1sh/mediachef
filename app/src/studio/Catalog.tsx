import { useLocale } from "../lib/i18n";
import { useWords } from "./words";
import { useEffect, useMemo, useState } from "react";
import {
  FileUp,
  X,
  Check,
  ChevronRight,
  FolderOpen,
  Search,
  AudioLines,
  Film,
  LockKeyhole,
} from "lucide-react";
import { search, buildIndex } from "../lib/search";
import type { Recipe } from "../lib/types";
import { ordered, bytes, time, videoMeta, media, type Entry } from "./shared";
import { accepts, displayTask, isText, isSrt } from "./tasks";

type HomeProps = {
  auto?: boolean;
  current: Recipe;
  pick: () => void;
  loadExample: (audio: boolean) => void;
  loading: boolean;
};
export function Home({
  auto = false,
  current: r,
  pick,
  loadExample,
  loading,
}: HomeProps) {
  const w = useWords();
  const locale = useLocale();
  const text = isText(r.id);
  const audioOnly = !auto && r.id === "convert-mp3-wav";
  const videoOnly =
    !auto && !r.input.types.includes("audio") && !r.input.types.includes("any");
  const source =
    locale !== "ru"
      ? ""
      : audioOnly
        ? "MP3"
        : videoOnly
          ? w("видео")
          : w("видео или аудио");
  const desc =
    !auto && locale !== "ru"
      ? r.description[locale] || r.description.en
      : auto
        ? w(
            "Сначала добавьте один или несколько файлов. Затем выберите, что с ними сделать.",
          )
        : text
          ? w("Распознайте речь и сохраните расшифровку в файле TXT.")
          : isSrt(r.id)
            ? w("Получите файл SRT с текстом речи и временем каждой реплики.")
            : r.id === "compress-video-size"
              ? w("Укажите нужный размер в мегабайтах после выбора видео.")
              : r.description[locale] || r.description.en;
  return (
    <main id="firstRun">
      <div className="importSurface">
        <h1>
          {auto
            ? w("Что сделать с файлом?")
            : text
              ? w("Видео и аудио в текст")
              : locale === "ru"
                ? displayTask(r, [])
                : r.title[locale] || r.title.en}
        </h1>
        <p>{desc}</p>
        <button
          id="choose"
          type="button"
          className="importZone"
          onClick={pick}
          disabled={loading}
          aria-label={w("Выбрать файлы")}
          aria-describedby="dropHint"
        >
          <FileUp className="uploadIcon" size={44} strokeWidth={1.6} />
          <strong id="dropHint">
            {loading
              ? w("Проверяем файлы…")
              : w("Перетащите") + " " + source + (" " + w("сюда"))}
          </strong>
          <span className="formats">
            {audioOnly
              ? w("Один или несколько файлов MP3")
              : videoOnly
                ? w("MP4, MOV, MKV, WebM и другие форматы")
                : w("MP4, MOV, MKV, MP3, WAV, M4A и другие форматы")}
          </span>
          <span className="primary pickLabel">
            <FolderOpen size={19} />
            {w("Выбрать файлы") + " "}
          </span>
        </button>
        <div className="sampleLinks">
          <span>{w("Попробовать на примере")}</span>
          {!videoOnly && (
            <button
              className="quiet"
              id="example-audio"
              disabled={loading}
              onClick={() => loadExample(true)}
            >
              <AudioLines size={17} />
              {w("Аудио") + " "}
            </button>
          )}
          {!audioOnly && (
            <button
              className="quiet"
              id="example"
              disabled={loading}
              onClick={() => loadExample(false)}
            >
              <Film size={17} />
              {w("Видео") + " "}
            </button>
          )}
        </div>
        <small className="localHint">
          <LockKeyhole size={14} />
          {auto
            ? w(
                "MediaChef покажет только подходящие рецепты. Файлы останутся на компьютере.",
              )
            : w(
                "Обработка на компьютере. После импорта останутся подходящие задачи.",
              )}
        </small>
      </div>
    </main>
  );
}

export function Catalog({
  current,
  recipes,
  files,
  choose,
  full = false,
}: {
  current?: Recipe;
  recipes: Recipe[];
  files: Entry[];
  choose: (id: string) => void;
  full?: boolean;
}) {
  const w = useWords();
  const locale = useLocale();
  const [query, setQuery] = useState(""),
    [group, setGroup] = useState(w("Все"));
  const name = (r: Recipe) =>
    full || locale !== "ru"
      ? r.title[locale] || r.title.en
      : displayTask(r, files);
  const index = useMemo(
    () =>
      buildIndex(
        recipes.map((r) => ({
          ...r,
          title: { ...r.title, [locale]: name(r) },
          aliases: {
            ...r.aliases,
            ru: [
              ...(r.aliases.ru || []),
              r.output.ext,
              ...(isText(r.id)
                ? [
                    "расшифровка",
                    "перевести в текст",
                    "транскрибация",
                    "аудио в текст",
                    "видео в текст",
                  ]
                : []),
            ],
          },
        })),
      ),
    [recipes, files, full, locale],
  );
  const category = (r: Recipe) =>
    r.engine === "whisper"
      ? w("Речь")
      : r.id === "custom-ffmpeg"
        ? "FFmpeg"
        : r.id.includes("audio") || r.id === "convert-mp3-wav"
          ? w("Звук")
          : w("Видео");
  const groups = [w("Все"), w("Речь"), w("Видео"), w("Звук"), "FFmpeg"].filter(
    (g) => g === w("Все") || recipes.some((r) => category(r) === g),
  );
  const results = (query ? search(index, query) : recipes).filter(
    (r) => group === w("Все") || category(r) === group,
  );
  return (
    <div className={"catalog" + (full ? " fullRecipes" : "")}>
      <div className="row">
        <h2>{w("Выберите рецепт")}</h2>
        <small id="count">{results.length}</small>
      </div>
      <div className="search">
        <Search size={18} />
        <input
          autoFocus={!!current}
          id={current ? "find" : "autoSearch"}
          type="search"
          placeholder={w("Поиск по рецепту или формату")}
          aria-label={w("Поиск задач")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (!current && e.key === "Escape" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.stopPropagation();
              if (e.repeat) return;
              if (query) setQuery("");
              else e.currentTarget.blur();
              return;
            }
            if (e.key === "Enter" && results.length) choose(results[0].id);
          }}
        />
      </div>
      <div className="filters row">
        {groups.map((g) => (
          <button
            key={g}
            className="quiet"
            aria-pressed={g === group}
            onClick={() => setGroup(g)}
          >
            {g}
          </button>
        ))}
      </div>
      <div id={current ? "results" : "autoResults"} aria-label={w("Рецепты")}>
        {results.map((r) => {
          const Ic = ordered[r.id][0];
          const another = full && files.some((f) => !accepts(r, f));
          return (
            <button
              key={r.id}
              className="catalogItem"
              data-id={r.id}
              title={
                another
                  ? w(
                      "Выбрать другой файл. Текущие оригиналы останутся на диске.",
                    )
                  : r.description[locale] || r.description.en
              }
              aria-pressed={r.id === current?.id}
              onClick={() => choose(r.id)}
            >
              <Ic size={20} />
              <span>{name(r)}</span>
              <span className="space" />
              {another ? (
                <small>{w("Другой файл")}</small>
              ) : full || !current ? (
                <small>{r.output.ext.toUpperCase()}</small>
              ) : null}
              {r.id === current?.id ? (
                <Check size={16} />
              ) : (
                <ChevronRight size={16} />
              )}
            </button>
          );
        })}
        {!results.length && (
          <p>{w("Нет совпадений. Измените запрос или категорию.")}</p>
        )}
      </div>
      {full && (
        <div className="recipeCount">
          <small>
            {w("Найдено") + " "}
            {results.length}
            {" " + w("из") + " "}
            {recipes.length}
          </small>
          {files.length > 0 && (
            <small>{w("«Другой файл» откроет выбор файла")}</small>
          )}
        </div>
      )}
    </div>
  );
}

function FilePreview({ file, wave }: { file: Entry; wave: string }) {
  const w = useWords();
  const [src, setSrc] = useState("");
  const isAudio = file.info.media_type === "audio";
  useEffect(() => {
    let alive = true;
    media(file.path, "source")
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [file.path]);
  return (
    <div className={"autoPreview" + (isAudio ? " sound" : "")}>
      {!["audio", "video"].includes(file.info.media_type) ? (
        <FileUp size={44} />
      ) : isAudio ? (
        <>
          {wave ? (
            <img src={wave} alt={w("Звуковая дорожка")} />
          ) : (
            <AudioLines size={46} />
          )}
          <audio src={src || undefined} controls preload="metadata" />
        </>
      ) : (
        <video playsInline src={src || undefined} controls preload="metadata" />
      )}
    </div>
  );
}
export function AutoPick({
  focusFile,
  files,
  recipes,
  choose,
  remove,
  wave,
  locked,
}: {
  files: Entry[];
  recipes: Recipe[];
  choose: (id: string) => void;
  remove: (i: number) => void;
  focusFile: (i: number) => void;
  wave: string;
  locked: boolean;
}) {
  const w = useWords();
  const multi = files.length > 1,
    first = files[0];
  return (
    <main id="autoPick">
      <section className="autoFiles">
        {multi ? (
          <>
            <h2>
              {w("Файлы") + " "}
              <small>{files.length}</small>
            </h2>
            <div className="autoList">
              {files.map((f, i) => (
                <div className="autoEntry" key={f.path}>
                  {f.info.media_type === "audio" ? (
                    <AudioLines size={20} />
                  ) : (
                    <Film size={20} />
                  )}
                  <div>
                    <button
                      className="quiet focusFile"
                      disabled={locked}
                      onClick={() => focusFile(i)}
                      title={f.path}
                    >
                      {f.name}
                    </button>
                    <small>
                      {time(f.info.duration_s || 0, true)} ·{" "}
                      {bytes(f.info.size_bytes || 0)}
                    </small>
                  </div>
                  <button
                    className="quiet"
                    aria-label={w("Убрать") + " " + f.name}
                    disabled={locked}
                    onClick={() => remove(i)}
                  >
                    <X size={17} />
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <FilePreview file={first} key={first.path} wave={wave} />
            <h2 title={first.path}>{first.name}</h2>
            <p>
              {time(first.info.duration_s || 0, true)} ·{" "}
              {videoMeta(first).summary}
            </p>
          </>
        )}
        <p className="autoHint">
          {multi
            ? w("Показаны рецепты, подходящие для всех файлов.")
            : w("Выберите действие справа или перетащите ещё файлы.")}
        </p>
      </section>
      <Catalog
        key={files.map((f) => f.path).join("|")}
        recipes={recipes}
        files={files}
        choose={choose}
      />
    </main>
  );
}
