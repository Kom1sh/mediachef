import { useWords } from "./words";
import { isEscape } from "./escape";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  AudioLines,
  Pause,
  Play,
  Repeat,
  Scissors,
  StepBack,
  StepForward,
  Timer,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  media,
  pad,
  seconds,
  time,
  videoMeta,
  type Entry,
  type Span,
  type Selection,
} from "./shared";

export function adjust(
  s: Selection,
  side: number,
  t: number,
  d: number,
): Selection {
  // Grabbing an outer handle should not erase the existing cuts.
  const i = s.index < 0 ? (side === 0 ? 0 : s.spans.length - 1) : s.index;
  const spans: Span[] = s.spans.map(([a, b]) => [a, b]);
  const r = spans[i],
    next = spans[i + 1],
    prev = spans[i - 1],
    min = Math.min(d, 0.04);
  if (side === 0) {
    const linked = prev && Math.abs(prev[1] - r[0]) < 0.001;
    r[0] = Math.max(prev ? prev[0] + min : 0, Math.min(r[1] - min, t));
    if (prev && (linked || prev[1] > r[0])) prev[1] = r[0];
  } else {
    const linked = next && Math.abs(next[0] - r[1]) < 0.001;
    r[1] = Math.min(next ? next[1] - min : d, Math.max(r[0] + min, t));
    if (next && (linked || next[0] < r[1])) next[0] = r[1];
  }
  return { spans, index: i };
}
function Boundary({
  label,
  id,
  value,
  onChange,
  disabled,
}: {
  label: string;
  id: string;
  value: number;
  onChange: (v: number) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState(time(value));
  const reverting = useRef(false);
  useEffect(() => setText(time(value)), [value]);
  return (
    <label>
      {label}
      <input
        id={id}
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (isEscape(e.nativeEvent)) {
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat) {
              reverting.current = true;
              setText(time(value));
              e.currentTarget.blur();
            }
          }
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={() => {
          if (reverting.current) {
            reverting.current = false;
            return;
          }
          const v = text.trim().replace(",", ".");
          if (/^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(v))
            onChange(v.split(":").reduce((n, x) => n * 60 + Number(x), 0));
          setText(time(value));
        }}
      />
    </label>
  );
}
export function Player({
  entry,
  player,
  selection,
  change,
  disabled,
  op,
  position,
  update,
  strip,
  wave,
}: {
  entry: Entry;
  player: RefObject<HTMLVideoElement | null>;
  selection: Selection;
  change: (s: Selection) => void;
  disabled: boolean;
  op: string;
  position: number;
  update: (n: number) => void;
  strip: string;
  wave: string;
}) {
  const w = useWords();
  const [src, setSrc] = useState(""),
    [fallback, setFallback] = useState(false),
    [error, setError] = useState(""),
    [muted, setMuted] = useState(false),
    [playing, setPlaying] = useState(false),
    [loop, setLoop] = useState(false);
  const drag = useRef<{ side: number; offset: number } | null>(null),
    track = useRef<HTMLDivElement>(null);
  const d = entry.info.duration_s || 0,
    { fps } = videoMeta(entry),
    [a, b] = selection.spans[selection.index] || [0, d];
  const pct = (t: number) => (100 * t) / (d || 1) + "%";
  useEffect(() => {
    let active = true;
    setSrc("");
    setError("");
    media(entry.path, fallback ? "proxy" : "source")
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch((e) => {
        if (active) setError(String(e));
      });
    return () => {
      active = false;
    };
  }, [entry.path, fallback]);
  useEffect(() => {
    setLoop(op === "video-to-gif");
    setMuted(op === "remove-audio" || op === "video-to-gif");
  }, [op]);
  const seek = (n: number) => {
    n = Math.max(0, Math.min(d, n));
    update(n);
    const el = player.current;
    if (el?.readyState) el.currentTime = n;
  };
  function play() {
    const v = player.current;
    if (!v) return;
    if (!v.paused) return v.pause();
    if (loop && (position < a || position >= b)) seek(a);
    v.play().catch(() => setError(w("Не удалось воспроизвести файл")));
  }
  const step = (delta: number) => {
    player.current?.pause();
    seek(position + delta / fps);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        (e.target as HTMLElement).closest(
          "input,textarea,select,button,[role=slider]",
        )
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        play();
      }
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const tick = () => {
      const v = player.current;
      if (!v || v.paused) return;
      const t = v.currentTime;
      if (loop && (t >= b || t < a - 0.04)) seek(a);
      else if (op === "extract-audio-mp3" && selection.index >= 0 && t >= b) {
        v.pause();
        seek(b);
        return;
      } else update(t);
      id = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, [playing, loop, a, b, op, selection.index]);
  const edge = (side: number, n: number) => {
    if (disabled || !d) return;
    const next = adjust(selection, side, n, d);
    change(next);
    player.current?.pause();
    seek(next.spans[next.index][side]);
  };
  const pointer = (x: number) => {
    let r = track.current!.getBoundingClientRect();
    return Math.max(0, Math.min(d, ((x - r.left) / r.width) * d));
  };
  return (
    <main id="edit">
      <div id="screen">
        <video
          ref={player}
          src={src || undefined}
          muted={muted}
          playsInline
          preload="auto"
          onClick={play}
          onLoadedMetadata={() => {
            if (position) seek(position);
          }}
          onError={(e) => {
            if (!e.currentTarget.getAttribute("src")) return;
            if (!fallback) setFallback(true);
            else setError(w("Формат недоступен для просмотра"));
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            if (loop) {
              seek(a);
              void player.current?.play();
            }
          }}
        />
        {error ? (
          <p className="mediaMessage">{error}</p>
        ) : !src ? (
          <p className="mediaMessage">
            {fallback ? w("Подготовка видео для просмотра…") : w("Загрузка…")}
          </p>
        ) : (
          entry.info.media_type === "audio" && (
            <div id="audioscreen">
              <AudioLines size={52} />
              <h2>{entry.name}</h2>
            </div>
          )
        )}
      </div>
      <section className="row transport">
        <time id="clock">{time(position)}</time>
        <span id="total">/ {time(d)}</span>
        <div className="row playback">
          <button
            className="quiet"
            title={w("Кадр назад")}
            onClick={() => step(-1)}
          >
            <StepBack size={18} />
          </button>
          <button
            id="play"
            className="quiet"
            title={playing ? w("Пауза") : w("Воспроизвести")}
            onClick={play}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            className="quiet"
            title={w("Кадр вперёд")}
            onClick={() => step(1)}
          >
            <StepForward size={18} />
          </button>
        </div>
        <div className="space" />
        <button
          className="quiet"
          id="sound"
          title={muted ? w("Включить звук") : w("Выключить звук")}
          onClick={() => setMuted(!muted)}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          className="quiet"
          id="repeat"
          title={w("Повторять выделение")}
          aria-pressed={loop}
          onClick={() => {
            setLoop(!loop);
            if (!loop) seek(a);
          }}
        >
          <Repeat size={18} />
        </button>
      </section>
      <section className="cut">
        <div id="ruler" onClick={(e) => seek(pointer(e.clientX))}>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} style={{ left: i * 20 + "%" }}>
              {time((i * d) / 5, true)}
            </span>
          ))}
        </div>
        <div
          id="track"
          ref={track}
          onPointerDown={(e) => {
            const id = (e.target as HTMLElement).id,
              side = id === "a" ? 0 : id === "b" ? 1 : -1,
              t = pointer(e.clientX);
            player.current?.pause();
            drag.current = { side, offset: side < 0 ? 0 : (side ? b : a) - t };
            e.currentTarget.setPointerCapture(e.pointerId);
            if (side < 0) {
              const i = selection.spans.findIndex(([x, y]) => t >= x && t < y);
              if (
                !disabled &&
                selection.index >= 0 &&
                i !== selection.index &&
                i >= 0
              )
                change({ ...selection, index: i });
              seek(t);
            }
          }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (g)
              g.side < 0
                ? seek(pointer(e.clientX))
                : edge(g.side, pointer(e.clientX) + g.offset);
          }}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <div
            id="film"
            style={{ backgroundImage: strip ? 'url("' + strip + '")' : "none" }}
          />
          <div
            id="audio"
            style={{ backgroundImage: wave ? 'url("' + wave + '")' : "none" }}
          />
          <div id="zones">
            {selection.spans.map(([x, y], i) => (
              <i
                key={i}
                style={{
                  left: pct(x),
                  width: pct(y - x),
                  backgroundColor:
                    i === selection.index || selection.index < 0
                      ? "transparent"
                      : undefined,
                }}
              />
            ))}
          </div>
          <div id="selection" style={{ left: pct(a), width: pct(b - a) }}>
            {[a, b].map((v, i) => (
              <div
                id={i ? "b" : "a"}
                key={i}
                role="slider"
                aria-label={i ? w("Конец") : w("Начало")}
                aria-valuemin={0}
                aria-valuemax={d}
                aria-valuenow={v}
                aria-valuetext={time(v)}
                tabIndex={disabled ? -1 : 0}
                onKeyDown={(e) => {
                  const delta = e.shiftKey ? 1 : 1 / fps;
                  const map: Record<string, number> = {
                    ArrowLeft: v - delta,
                    ArrowRight: v + delta,
                    ArrowDown: v - delta,
                    ArrowUp: v + delta,
                    Home: 0,
                    End: d,
                  };
                  if (e.key in map) {
                    e.preventDefault();
                    edge(i, map[e.key]);
                  }
                }}
              />
            ))}
          </div>
          <div id="head" style={{ left: pct(position) }} />
        </div>
        <div className="row precision">
          <Boundary
            id="start"
            label={w("Начало")}
            disabled={disabled}
            value={a}
            onChange={(n) => edge(0, n)}
          />
          <Boundary
            id="end"
            label={w("Конец")}
            disabled={disabled}
            value={b}
            onChange={(n) => edge(1, n)}
          />
          <span className="space" />
          <span className="row">
            <Timer size={18} />
            <span className="durationLabel">{w("Длительность")}</span>
            <b id="duration">{time(b - a)}</b>
          </span>
        </div>
      </section>
    </main>
  );
}

export function Segments({
  s,
  strip,
  d,
  point,
  pick,
  disabled,
}: {
  s: Selection;
  strip: string;
  d: number;
  point: number;
  pick: (v: Selection) => void;
  disabled: boolean;
}) {
  const w = useWords();
  const i = s.spans.findIndex(([x, y]) => point - x >= 0.1 && y - point >= 0.1);
  return (
    <section className="panel" id="segments">
      <div className="row">
        <h3>{w("Фрагменты")}</h3>
        <span className="space" />
        <button
          id="all"
          disabled={disabled}
          className="quiet"
          aria-pressed={s.index < 0}
          onClick={() => pick({ ...s, index: -1 })}
        >
          {w("Всё видео") + " "}
        </button>
      </div>
      <div id="items">
        {s.spans.map(([x, y], j) => (
          <button
            key={j}
            aria-pressed={j === s.index}
            disabled={disabled}
            onClick={() => pick({ ...s, index: j })}
          >
            {strip && (
              <span
                className="thumb"
                style={{
                  backgroundImage: 'url("' + strip + '")',
                  backgroundPosition:
                    (Math.min(23, Math.floor(((x + y) * 12) / d)) / 23) * 100 +
                    "% 50%",
                }}
              />
            )}
            <span>
              {w("Фрагмент") + " "}
              {pad(j + 1)}
              <small>
                {time(x)} – {time(y)}
              </small>
            </span>
            <span className="space" />
            <b>{seconds(y - x)}</b>
          </button>
        ))}
      </div>
      <button
        id="split"
        className="quiet"
        disabled={disabled || i < 0}
        onClick={() => {
          let spans = s.spans.slice();
          let [x, y] = spans[i];
          spans.splice(i, 1, [x, point], [point, y]);
          pick({ spans, index: i + 1 });
          requestAnimationFrame(() =>
            document
              .querySelector("#items [aria-pressed=true]")
              ?.scrollIntoView({ block: "nearest" }),
          );
        }}
      >
        <Scissors size={16} />
        {w("Разделить здесь") + " "}
      </button>
    </section>
  );
}
