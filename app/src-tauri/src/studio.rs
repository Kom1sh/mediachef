//! Native media used by the desktop workspace. Only probed local files and
//! derivatives generated in our own per-process temp directory enter asset scope.
use crate::{human, mic, models_dir, AppState};
use mediachef_core::{
    dictate, locate, models, probe,
    process::{engine_command, CancelToken},
    runner,
};
use std::path::{Path, PathBuf};
use std::sync::{
    atomic::{AtomicU64, Ordering},
    Mutex,
};
use tauri::{AppHandle, Manager, State};

pub type Clip = [f64; 2];
pub fn clip_params(info: &mut probe::ProbeInfo, clip: Option<Clip>) -> Result<(), String> {
    let Some([a, b]) = clip else { return Ok(()) };
    let d = info
        .duration_s
        .ok_or("Не удалось определить длительность файла")?;
    if !a.is_finite() || !b.is_finite() || a < 0. || b - a < 0.01 || b > d + 0.005 {
        return Err("Проверьте начало и конец фрагмента".into());
    }
    info.duration_s = Some(b - a);
    info.size_bytes = None; // size of the original is not the encoded clip size
    Ok(())
}
pub fn clip_args(clip: Option<Clip>) -> Vec<String> {
    clip.map(|[a, b]| {
        vec![
            "-ss".into(),
            format!("{a:.6}"),
            "-t".into(),
            format!("{:.6}", b - a),
        ]
    })
    .unwrap_or_default()
}
pub fn with_range(mut args: Vec<String>, clip: Option<Clip>, recipe: &str) -> Vec<String> {
    if recipe != "trim-lossless" && recipe != "custom-ffmpeg" {
        args.splice(0..0, clip_args(clip));
    }
    args
}
pub fn prepare_speech(
    ff: &Path,
    input: &Path,
    clip: Clip,
    burn: bool,
    target: &Path,
    cancel: &CancelToken,
) -> Result<(), String> {
    let mut args = clip_args(Some(clip));
    args.extend(["-i".to_owned(), input.display().to_string()]);
    let codec = if burn {
        vec![
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-c:a", "aac",
        ]
    } else {
        vec!["-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le"]
    };
    args.extend(codec.into_iter().map(String::from));
    args.push(target.display().to_string());
    runner::run_ffmpeg(ff, &args, None, cancel, |_| {})
        .map_err(|e| format!("{} {}", e.message, e.stderr_tail))?;
    if cancel.is_cancelled() {
        return Err("Отменено".into());
    }
    Ok(())
}

#[derive(Default)]
pub struct Studio {
    recorder: Mutex<Option<mic::Recorder>>,
    transcription: Mutex<CancelToken>,
    previews: Mutex<Option<tempfile::TempDir>>,
    serial: AtomicU64,
    render: Mutex<()>,
}
impl Studio {
    #[cfg(target_os = "macos")]
    pub(crate) fn idle_input(
        &self,
    ) -> Result<std::sync::MutexGuard<'_, Option<mic::Recorder>>, String> {
        let slot = self.recorder.try_lock().map_err(|_| "Busy")?;
        if slot.is_some() {
            return Err("Recording".into());
        }
        Ok(slot)
    }

    fn output(&self, ext: &str) -> Result<PathBuf, String> {
        let mut dir = self.previews.lock().map_err(human)?;
        if dir.is_none() {
            *dir = Some(tempfile::tempdir().map_err(human)?)
        }
        Ok(dir.as_ref().unwrap().path().join(format!(
            "preview-{}.{}",
            self.serial.fetch_add(1, Ordering::Relaxed),
            ext
        )))
    }
}
pub fn expose(app: &AppHandle, path: &Path) -> Result<String, String> {
    let p = path.canonicalize().map_err(human)?;
    app.asset_protocol_scope().allow_file(&p).map_err(human)?;
    Ok(p.display().to_string())
}

#[tauri::command(async)]
pub fn studio_example(
    app: AppHandle,
    audio: Option<bool>,
    fragment: Option<bool>,
) -> Result<String, String> {
    let dir = app.path().app_data_dir().map_err(human)?.join("Examples");
    std::fs::create_dir_all(&dir).map_err(human)?;
    let sample = if fragment.unwrap_or(false) {
        "aurora-fragment.mp4"
    } else if audio.unwrap_or(false) {
        "aurora.mp3"
    } else {
        "aurora.mp4"
    };
    let path = dir.join(sample);
    if !path.exists() {
        let src = app.path().resource_dir().map_err(human)?.join(sample);
        let mut tmp = tempfile::NamedTempFile::new_in(&dir).map_err(human)?;
        std::io::copy(
            &mut std::fs::File::open(src).map_err(human)?,
            tmp.as_file_mut(),
        )
        .map_err(human)?;
        if let Err(e) = tmp.persist_noclobber(&path) {
            if !path.is_file() {
                return Err(human(e));
            }
        }
    }
    Ok(path.display().to_string())
}

#[tauri::command(async)]
pub fn studio_preview(
    app: AppHandle,
    state: State<Studio>,
    path: String,
    kind: String,
    clip: Option<Clip>,
    width: Option<u32>,
    fps: Option<u32>,
) -> Result<String, String> {
    let p = Path::new(&path);
    if !p.is_file() {
        return Err("Файл недоступен".into());
    }
    let ff = locate::ffmpeg().ok_or("ffmpeg недоступен")?;
    let probe_bin = locate::ffprobe().ok_or("ffprobe недоступен")?;
    let mut info = probe::probe(&probe_bin, p).map_err(human)?;
    if !matches!(
        info.media_type,
        mediachef_core::recipe::MediaType::Audio | mediachef_core::recipe::MediaType::Video
    ) {
        return Err("Нет аудио или видео".into());
    }
    if kind == "source" {
        return expose(&app, p);
    }
    clip_params(&mut info, clip)?;
    let d = info.duration_s.unwrap_or(1.).max(0.01);
    let mut cmd = engine_command(&ff);
    cmd.args([
        "-nostdin",
        "-hide_banner",
        "-loglevel",
        "error",
        "-threads",
        "3",
    ])
    .args(clip_args(clip))
    .arg("-i")
    .arg(p);
    let ext = match kind.as_str() {
        "frames" => {
            let rate = 24. / d;
            cmd.args(["-an","-vf",&format!("fps={rate:.10}:round=up,scale=144:80:force_original_aspect_ratio=increase,crop=144:80,setsar=1,tile=24x1:nb_frames=24"),"-frames:v","1","-q:v","3"]);
            "jpg"
        }
        "wave" => {
            cmd.args(["-vn","-filter_complex","aformat=channel_layouts=mono,aresample=2000,showwavespic=s=1600x100:colors=0x70d6ac:scale=sqrt","-frames:v","1"]);
            "png"
        }
        "gif" => {
            let w = width.unwrap_or(480);
            let f = fps.unwrap_or(15);
            if ![320, 480, 640].contains(&w) || ![10, 15, 24].contains(&f) {
                return Err("Проверьте параметры GIF".into());
            }
            cmd.args([
                "-an",
                "-t",
                &format!("{:.5}", d.min(10.)),
                "-vf",
                &format!("fps={f},scale={w}:-1:flags=lanczos"),
            ]);
            "gif"
        }
        "proxy" => {
            cmd.args([
                "-map",
                "0:v:0?",
                "-map",
                "0:a:0?",
                "-vf",
                "scale=-2:trunc(min(ih\\,720)/2)*2",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-preset",
                "veryfast",
                "-threads",
                "3",
                "-c:a",
                "aac",
                "-movflags",
                "+faststart",
            ]);
            "mp4"
        }
        _ => return Err("Неизвестный вид предпросмотра".into()),
    };
    let output = state.output(ext)?;
    let _guard = state.render.lock().map_err(human)?;
    let result = cmd.arg(&output).output().map_err(human)?;
    if !result.status.success() || !output.is_file() {
        return Err(human(String::from_utf8_lossy(&result.stderr)));
    }
    expose(&app, &output)
}

#[tauri::command(async)]
pub fn studio_record(state: State<Studio>, config: State<AppState>) -> Result<(), String> {
    let device = config
        .settings
        .lock()
        .map_err(human)?
        .dictation
        .input_device
        .clone();
    let mut slot = state.recorder.lock().map_err(human)?;
    if slot.is_some() {
        return Err("Запись уже идёт".into());
    }
    crate::deliver::ensure_microphone_access()?;
    *slot = Some(mic::Recorder::start(&device).map_err(human)?);
    Ok(())
}
#[tauri::command]
pub fn studio_level(state: State<Studio>) -> f32 {
    state
        .recorder
        .lock()
        .ok()
        .and_then(|r| r.as_ref().map(|x| x.level()))
        .unwrap_or(0.)
}
#[tauri::command]
pub fn studio_cancel_transcription(state: State<Studio>) {
    if let Ok(token) = state.transcription.lock() {
        token.cancel()
    }
}

#[tauri::command(async)]
pub fn studio_transcribe(
    app: AppHandle,
    state: State<Studio>,
    config: State<AppState>,
    source: String,
) -> Result<String, String> {
    let token = CancelToken::new();
    *state.transcription.lock().map_err(human)? = token.clone();
    let settings = config.settings.lock().map_err(human)?.clone();
    let d = settings.dictation;
    let mut recording = None;
    let input = match source.as_str() {
        "example" => studio_example(app.clone(), None, None)?,
        "record" | "discard" => {
            let rec = state
                .recorder
                .lock()
                .map_err(human)?
                .take()
                .ok_or("Нет записи")?;
            let saved = rec.stop().map_err(human)?;
            if source == "discard" {
                return Ok(String::new());
            }
            let path = saved.path.display().to_string();
            recording = Some(saved);
            path
        }
        _ => return Err("Нет источника".into()),
    };
    let model =
        models::model_path(&models_dir(&app), &d.model).ok_or("Сначала загрузите модель")?;
    let ff = locate::ffmpeg().ok_or("ffmpeg недоступен")?;
    let whisper = locate::whisper().ok_or("Whisper недоступен")?;
    let lang = if source == "example" {
        "ru"
    } else if !d.language.is_empty() {
        d.language.as_str()
    } else if settings.language == "system" {
        "auto"
    } else {
        settings.language.as_str()
    };
    let result = dictate::transcribe_wav(
        &ff,
        &whisper,
        Path::new(&input),
        &model,
        lang,
        &d.dictionary,
        &token,
    )
    .map_err(human);
    drop(recording);
    result
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn sample_range() {
        let mut p = probe::ProbeInfo {
            duration_s: Some(25.),
            media_type: mediachef_core::recipe::MediaType::Video,
            size_bytes: Some(15000000),
            summary: String::new(),
            raw: serde_json::Value::Null,
        };
        for r in [[-1., 2.], [10., 9.], [0., 26.], [f64::NAN, 1.]] {
            assert!(clip_params(&mut p, Some(r)).is_err())
        }
        clip_params(&mut p, Some([6.52, 15.12])).unwrap();
        assert_eq!(p.duration_s, Some(8.6));
        assert_eq!(
            with_range(vec!["-i".into()], Some([6.52, 15.12]), "video-to-gif")[3],
            "8.600000"
        );
    }
}

// Only return a finished transcription from this application's current queue.
#[tauri::command(async)]
pub fn studio_text(state: State<AppState>, id: u64) -> Result<String, String> {
    let job = state.queue.view(id).ok_or("Задача не найдена")?;
    if job.status != "done" || job.kind != "whisper" || !job.output.ends_with(".txt") {
        return Err("Текст ещё не готов".into());
    }
    let file = std::fs::File::open(job.output).map_err(human)?;
    if file.metadata().map_err(human)?.len() > 8 * 1024 * 1024 {
        return Err("Большой текст доступен через папку с результатами".into());
    }
    std::io::read_to_string(file).map_err(human)
}
