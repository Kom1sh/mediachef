//! CPU-only whisper.cpp, statically linked into the Windows application.
use super::{whisper_threads, CancelToken, WhisperFormat, WhisperJob};
use serde_json::json;
use std::ffi::{c_void, CStr, CString};
use std::io::{BufWriter, Write};
use std::path::Path;
use std::ptr::NonNull;
use std::sync::OnceLock;
use whisper_rs_sys as sys;

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;

struct Context(NonNull<sys::whisper_context>);

impl Drop for Context {
    fn drop(&mut self) {
        // This context owns its default state and is local to one job.
        unsafe { sys::whisper_free(self.0.as_ptr()) }
    }
}

unsafe extern "C" fn abort(data: *mut c_void) -> bool {
    // whisper_full can call this on a compute thread. CancelToken is atomic.
    unsafe { &*data.cast::<CancelToken>() }.is_cancelled()
}

unsafe extern "C" fn progress(
    _: *mut sys::whisper_context,
    _: *mut sys::whisper_state,
    percent: i32,
    data: *mut c_void,
) {
    // Called synchronously by the decoder on the calling thread. Never unwind
    // through C++, even if the UI callback panics while a window is closing.
    let callback = unsafe { &mut *data.cast::<&mut dyn FnMut(f32)>() };
    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        callback(percent.clamp(0, 100) as f32);
    }));
}

pub(super) fn transcribe(
    job: &WhisperJob,
    wav: &Path,
    output: &Path,
    cancel: &CancelToken,
    mut on_progress: &mut dyn FnMut(f32),
    start_ms: u32,
) -> Result<()> {
    let mut reader = hound::WavReader::open(wav)?;
    let spec = reader.spec();
    if spec.channels != 1 || spec.sample_rate != 16_000 || spec.bits_per_sample != 16 {
        return Err("expected mono 16 kHz PCM16 audio".into());
    }
    // Use the same non-silent start as the CLI's language probe. Keep the
    // original timeline when exporting captions and JSON below.
    let skipped = start_ms * 16;
    if skipped > 0 {
        reader.seek(skipped)?;
    }
    let count = i32::try_from(reader.len() - skipped)?;
    if count == 0 {
        return Err("empty audio track".into());
    }
    let mut samples = Vec::new();
    samples.try_reserve_exact(count as usize)?;
    for (index, sample) in reader.samples::<i16>().enumerate() {
        if index % 16_000 == 0 && cancel.is_cancelled() {
            return Ok(());
        }
        samples.push(f32::from(sample?) / 32768.0);
    }
    let count = i32::try_from(samples.len())?;
    let model = CString::new(job.model.to_str().ok_or("invalid model path")?)?;
    let language = CString::new(job.language.as_str())?;
    let prompt = CString::new(job.prompt.as_str())?;
    // The pinned whisper.cpp API uses UTF-8 paths, including on Windows.
    let ctx = unsafe {
        let mut options = sys::whisper_context_default_params();
        options.use_gpu = false;
        let ptr = sys::whisper_init_from_file_with_params(model.as_ptr(), options);
        Context(NonNull::new(ptr).ok_or("could not load Whisper model")?)
    };
    if cancel.is_cancelled() {
        return Ok(());
    }

    // All buffers and callback data outlive this synchronous call. The native
    // engine joins its worker threads before returning. No pointers escape.
    let status = unsafe {
        let mut params = sys::whisper_full_default_params(
            sys::whisper_sampling_strategy_WHISPER_SAMPLING_BEAM_SEARCH,
        );
        params.n_threads = whisper_threads() as i32;
        params.language = language.as_ptr();
        params.translate = job.translate;
        if job.translate && job.format == WhisperFormat::Srt {
            params.token_timestamps = true;
            params.max_len = 52;
            params.split_on_word = true;
        }
        if !job.prompt.is_empty() {
            params.initial_prompt = prompt.as_ptr();
        }
        params.print_progress = false;
        params.print_realtime = false;
        params.print_timestamps = false;
        params.abort_callback = Some(abort);
        params.abort_callback_user_data = std::ptr::from_ref(cancel).cast_mut().cast();
        params.progress_callback = Some(progress);
        params.progress_callback_user_data = std::ptr::from_mut(&mut on_progress).cast();
        sys::whisper_full(ctx.0.as_ptr(), params, samples.as_ptr(), count)
    };
    if cancel.is_cancelled() {
        return Ok(());
    }
    if status != 0 {
        return Err(format!("speech recognition failed (code {status})").into());
    }
    write_output(&ctx, job, output, i64::from(start_ms))
}

fn timestamp(ms: i64, separator: char) -> String {
    let hours = ms / 3_600_000;
    let minutes = ms / 60_000 % 60;
    let seconds = ms / 1_000 % 60;
    format!(
        "{hours:02}:{minutes:02}:{seconds:02}{separator}{:03}",
        ms % 1_000
    )
}

fn write_output(context: &Context, job: &WhisperJob, output: &Path, offset_ms: i64) -> Result<()> {
    let mut file = BufWriter::new(std::fs::File::create(output)?);
    let ctx = context.0.as_ptr();
    let mut segments = Vec::new();
    if job.format == WhisperFormat::Vtt {
        writeln!(file, "WEBVTT\n")?;
    }
    // A completed context owns the segments until the next decode or free.
    for index in 0..unsafe { sys::whisper_full_n_segments(ctx) } {
        let (start, end, text) = unsafe {
            let text = sys::whisper_full_get_segment_text(ctx, index);
            if text.is_null() {
                return Err("missing segment text".into());
            }
            (
                sys::whisper_full_get_segment_t0(ctx, index) * 10 + offset_ms,
                sys::whisper_full_get_segment_t1(ctx, index) * 10 + offset_ms,
                CStr::from_ptr(text).to_string_lossy(),
            )
        };
        match job.format {
            WhisperFormat::Txt => writeln!(file, "{text}")?,
            WhisperFormat::Srt | WhisperFormat::Vtt => {
                let separator = if job.format == WhisperFormat::Srt {
                    writeln!(file, "{}", index + 1)?;
                    ','
                } else {
                    '.'
                };
                writeln!(
                    file,
                    "{} --> {}\n{text}\n",
                    timestamp(start, separator),
                    timestamp(end, separator)
                )?;
            }
            WhisperFormat::Json => segments.push(json!({
                "offsets": {"from": start, "to": end},
                "timestamps": {"from": timestamp(start, ','), "to": timestamp(end, ',')},
                "text": text,
            })),
        }
    }
    if job.format == WhisperFormat::Json {
        // The native function rewrites a process-global string on each call.
        // Copy it once before another job could invalidate its buffer.
        static SYSTEM_INFO: OnceLock<String> = OnceLock::new();
        let system_info = SYSTEM_INFO.get_or_init(|| unsafe {
            CStr::from_ptr(sys::whisper_print_system_info())
                .to_string_lossy()
                .into_owned()
        });
        // Preserve the public whisper-cli --output-json schema.
        let document = unsafe {
            let lang = sys::whisper_lang_str(sys::whisper_full_lang_id(ctx));
            if lang.is_null() {
                return Err("missing result language".into());
            }
            json!({
                "systeminfo": system_info,
                "model": {
                    "type": CStr::from_ptr(sys::whisper_model_type_readable(ctx)).to_string_lossy(),
                    "multilingual": sys::whisper_is_multilingual(ctx) != 0,
                    "vocab": sys::whisper_model_n_vocab(ctx),
                    "audio": {
                        "ctx": sys::whisper_model_n_audio_ctx(ctx),
                        "state": sys::whisper_model_n_audio_state(ctx),
                        "head": sys::whisper_model_n_audio_head(ctx),
                        "layer": sys::whisper_model_n_audio_layer(ctx),
                    },
                    "text": {
                        "ctx": sys::whisper_model_n_text_ctx(ctx),
                        "state": sys::whisper_model_n_text_state(ctx),
                        "head": sys::whisper_model_n_text_head(ctx),
                        "layer": sys::whisper_model_n_text_layer(ctx),
                    },
                    "mels": sys::whisper_model_n_mels(ctx),
                    "ftype": sys::whisper_model_ftype(ctx),
                },
                "params": {"model": job.model, "language": job.language, "translate": job.translate},
                "result": {"language": CStr::from_ptr(lang).to_string_lossy()},
                "transcription": segments,
            })
        };
        serde_json::to_writer_pretty(&mut file, &document)?;
    }
    file.flush()?;
    Ok(())
}
