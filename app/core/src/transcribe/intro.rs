//! Whisper chooses the language from the beginning of the PCM buffer even
//! when --offset-t is set. A long muted Zoom introduction can therefore
//! select English for a Russian meeting. Probe after near-digital silence.
use super::{whisper_threads, CancelToken, WhisperJob};
use crate::process::run_streaming;
use std::path::Path;

const RATE: u32 = 16_000;
const BLOCK: u32 = RATE / 10;
const MIN_BLOCKS: u32 = 100;
const PREROLL: u32 = 10;

#[derive(Debug, PartialEq, Eq)]
pub(super) enum Intro {
    Silent,
    Skip(u32),
    Full,
}

/// Inspect only the 16 kHz PCM produced by our decoder. Skip a long muted
/// introduction, retaining a second of preroll before the first sound. Only
/// digital zero qualifies as a silent file: never reject a quiet recording.
pub(super) fn inspect(wav: &Path, cancel: &CancelToken) -> Intro {
    scan(wav, cancel).unwrap_or(Intro::Full)
}
fn scan(wav: &Path, cancel: &CancelToken) -> Option<Intro> {
    let mut reader = hound::WavReader::open(wav).ok()?;
    let spec = reader.spec();
    if spec.channels != 1 || spec.sample_rate != RATE || spec.bits_per_sample != 16 {
        return None;
    }
    let mut nonzero = false;
    for (i, sample) in reader.samples::<i16>().enumerate() {
        let i = i as u32;
        if i.is_multiple_of(RATE) && cancel.is_cancelled() {
            return None;
        }
        let level = sample.ok()?.unsigned_abs();
        nonzero |= level > 0;
        // -66 dBFS, below ordinary speech. Keep very quiet files intact.
        if level > 16 {
            let blocks = i / BLOCK;
            return Some(if blocks >= MIN_BLOCKS {
                Intro::Skip((blocks - PREROLL) * 100)
            } else {
                Intro::Full
            });
        }
    }
    Some(if nonzero { Intro::Full } else { Intro::Silent })
}

fn detected(line: &str) -> Option<String> {
    let value = line
        .split_once("auto-detected language:")?
        .1
        .split_whitespace()
        .next()?;
    ((2..=3).contains(&value.len()) && value.bytes().all(|c| c.is_ascii_lowercase()))
        .then(|| value.to_owned())
}

/// Use the same CLI and model as the job. Limit extra disk space to 30s of
/// mono PCM. The actual run uses the *original* WAV with the detected language
/// and an offset, keeping cue positions relative to the original recording.
pub(super) fn language(
    bin: &Path,
    job: &WhisperJob,
    wav: &Path,
    start: u32,
    cancel: &CancelToken,
) -> Option<String> {
    if job.language != "auto" {
        return Some(job.language.clone());
    }
    let probe = wav.with_file_name("language.wav");
    let mut r = hound::WavReader::open(wav).ok()?;
    r.seek(start * (RATE / 1000)).ok()?;
    let mut writer = hound::WavWriter::create(&probe, r.spec()).ok()?;
    for sample in r.samples::<i16>().take((RATE * 30) as usize) {
        writer.write_sample(sample.ok()?).ok()?;
    }
    writer.finalize().ok()?;
    if cancel.is_cancelled() {
        return None;
    }
    let args = vec![
        "-m".into(),
        job.model.display().to_string(),
        "-f".into(),
        probe.display().to_string(),
        "-l".into(),
        "auto".into(),
        "-t".into(),
        whisper_threads().to_string(),
        "--detect-language".into(),
    ];
    let mut found = None;
    let exit = run_streaming(bin, &args, cancel, |_, line| {
        if let Some(lang) = detected(line) {
            found = Some(lang)
        }
    })
    .ok()?;
    if !exit.success || exit.cancelled {
        return None;
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;
    fn start(pause: u32, peak: i16) -> Intro {
        let dir = tempfile::tempdir().unwrap();
        let wav = dir.path().join("test.wav");
        let mut writer = hound::WavWriter::create(
            &wav,
            hound::WavSpec {
                channels: 1,
                sample_rate: RATE,
                bits_per_sample: 16,
                sample_format: hound::SampleFormat::Int,
            },
        )
        .unwrap();
        for _ in 0..pause * BLOCK {
            writer.write_sample(0i16).unwrap();
        }
        writer.write_sample(peak).unwrap();
        writer.finalize().unwrap();
        inspect(&wav, &CancelToken::new())
    }
    #[test]
    fn keeps_a_second_before_the_zoom_intro() {
        assert_eq!(start(716, 100), Intro::Skip(70600));
    }
    #[test]
    fn distinguishes_quiet_recordings_from_digital_silence() {
        assert_eq!(start(0, 0), Intro::Silent);
        assert_eq!(start(110, 1), Intro::Full);
        assert_eq!(start(95, 1500), Intro::Full);
        assert_eq!(start(110, 0), Intro::Silent);
        assert_eq!(start(0, 20), Intro::Full);
    }
    #[test]
    fn recognizes_whisper_language_codes_only() {
        assert_eq!(
            detected("whisper_full_with_state: auto-detected language: ru (p = 0.995379)")
                .as_deref(),
            Some("ru")
        );
        assert_eq!(
            detected("auto-detected language: yue").as_deref(),
            Some("yue")
        );
        assert_eq!(detected("auto-detected language: --bad"), None);
        assert_eq!(detected("error: invalid language"), None);
    }
}
