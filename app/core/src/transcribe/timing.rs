//! Bound Whisper's final cues to the actual PCM duration. Both the CLI
//! and the embedded engine can extend the final segment into padded silence.
use super::WhisperFormat;
use std::path::Path;

fn parse_ms(s: &str) -> Option<u64> {
    let mut fields = s.split([':', ',', '.']);
    let mut next = || fields.next()?.parse::<u64>().ok();
    let (h, m, s, ms) = (next()?, next()?, next()?, next()?);
    if fields.next().is_some() || m >= 60 || s >= 60 || ms >= 1000 {
        return None;
    }
    h.checked_mul(3600000)?
        .checked_add(m * 60000 + s * 1000 + ms)
}

fn stamp(ms: u64, sep: char) -> String {
    format!(
        "{:02}:{:02}:{:02}{}{:03}",
        ms / 3600000,
        ms / 60000 % 60,
        ms / 1000 % 60,
        sep,
        ms % 1000
    )
}

// Only the plain SRT and VTT formats produced internally enter this path.
fn bound_cues(raw: &str, limit: u64, vtt: bool) -> Option<String> {
    let normalized = raw.replace("\r\n", "\n");
    let mut result = String::new();
    let mut changed = false;
    let mut has_cue = false;
    let mut prefix = String::new();
    for block in normalized.split("\n\n").filter(|s| !s.trim().is_empty()) {
        let mut lines = block.lines();
        let first = lines.next()?;
        if first == "WEBVTT" && vtt {
            result.push_str("WEBVTT\n\n");
            continue;
        }
        let timing = if vtt { first } else { lines.next()? };
        let (a, b) = timing.split_once(" --> ")?;
        let start = parse_ms(a)?;
        let end = parse_ms(b)?;
        if start >= limit || end <= start {
            // Keep trailing words while avoiding zero-duration captions.
            if has_cue {
                result.truncate(result.len() - 2);
                for line in lines {
                    result.push(' ');
                    result.push_str(line.trim());
                }
                result.push_str("\n\n");
            } else {
                for line in lines {
                    prefix.push_str(line.trim());
                    prefix.push(' ');
                }
            }
            changed = true;
            continue;
        }
        if !vtt {
            result.push_str(first);
            result.push('\n');
        }
        if end > limit {
            result.push_str(a);
            result.push_str(" --> ");
            result.push_str(&stamp(limit, if vtt { '.' } else { ',' }));
            changed = true;
        } else {
            result.push_str(timing);
        }
        for line in lines {
            result.push('\n');
            if !prefix.is_empty() {
                result.push_str(&prefix);
                prefix.clear();
            }
            result.push_str(line);
        }
        result.push_str("\n\n");
        has_cue = true;
    }
    if !has_cue && !prefix.trim().is_empty() && limit > 0 {
        // A single zero-length cue still has words. Give it a bounded slot.
        if !vtt {
            result.push_str("1\n");
        }
        let sep = if vtt { '.' } else { ',' };
        result.push_str(&format!(
            "{} --> {}\n{}\n\n",
            stamp(limit.saturating_sub(1000), sep),
            stamp(limit, sep),
            prefix.trim()
        ));
    }
    changed.then_some(result)
}

pub(super) fn constrain(output: &Path, wav: &Path, format: WhisperFormat) -> Result<(), String> {
    if !matches!(format, WhisperFormat::Srt | WhisperFormat::Vtt) {
        return Ok(());
    }
    let audio = hound::WavReader::open(wav).map_err(|e| e.to_string())?;
    let limit = (u64::from(audio.duration()) * 1000)
        .checked_div(u64::from(audio.spec().sample_rate))
        .ok_or("bad sample rate")?;
    let text = std::fs::read_to_string(output).map_err(|e| e.to_string())?;
    if let Some(fixed) = bound_cues(&text, limit, format == WhisperFormat::Vtt) {
        std::fs::write(output, fixed).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn trims_a_partial_srt_cue() {
        let text = "1\r\n00:00:09,320 --> 00:00:11,320\r\nПример\r\n\r\n";
        let result = bound_cues(text, 10000, false).unwrap();
        assert_eq!(result, "1\n00:00:09,320 --> 00:00:10,000\nПример\n\n");
        assert_eq!(bound_cues(&result, 10000, false), None);
    }
    #[test]
    fn preserves_trailing_translation() {
        let text="1\n00:00:23,820 --> 00:00:25,000\n The day will\n\n2\n00:00:25,000 --> 00:00:30,000\n start again.\n\n";
        assert_eq!(
            bound_cues(text, 25000, false).unwrap(),
            "1\n00:00:23,820 --> 00:00:25,000\n The day will start again.\n\n"
        );
    }
    #[test]
    fn vtt_keeps_header_and_lines() {
        let text = "WEBVTT\n\n01:00:00.500 --> 01:00:09.000\none\ntwo\n\n";
        assert_eq!(
            bound_cues(text, 3601100, true).unwrap(),
            "WEBVTT\n\n01:00:00.500 --> 01:00:01.100\none\ntwo\n\n"
        );
    }
    #[test]
    fn zero_length_first_cue_keeps_words() {
        let text="1\n00:00:00,000 --> 00:00:00,000\nHello\n\n2\n00:00:00,010 --> 00:00:02,000\nworld\n\n";
        let fixed = bound_cues(text, 1000, false).unwrap();
        assert!(fixed.contains("Hello world"));
        assert!(fixed.contains("00:00:01,000"));
    }
    #[test]
    fn original_clock_survives_silent_intro() {
        let text = "WEBVTT\n\n00:01:10.500 --> 00:01:15.000\nHello\n\n";
        let fixed = bound_cues(text, 74000, true).unwrap();
        assert!(fixed.contains("00:01:10.500 --> 00:01:14.000"));
    }
    #[test]
    fn valid_cues_unchanged() {
        assert_eq!(
            bound_cues("1\n00:00:12,000 --> 00:00:13,345\nhi\n\n", 13345, false),
            None
        );
    }
}
