//! Preflight the destination before reserving a queue entry. The input file
//! already exists; its size is not a reservation for the encoder.
use mediachef_core::{
    probe::ProbeInfo,
    recipe::{Engine, Recipe},
};
use std::collections::HashMap;
use std::path::Path;

const MB: u64 = 1_000_000;
const WHISPER_MIN_FREE: u64 = 50 * 1024 * 1024;

fn output_bytes(
    recipe: &Recipe,
    params: &HashMap<String, String>,
    info: &ProbeInfo,
) -> Option<u64> {
    // Keep the existing fixed reserve for small text outputs. A burn job
    // ends in a newly encoded video whose size depends on its content.
    if recipe.engine == Engine::Whisper && !crate::is_burn(recipe) {
        return Some(WHISPER_MIN_FREE);
    }
    if let Some(fit) = &recipe.fit_size {
        // fit::derive validates this parameter before the disk check.
        let target = params.get(&fit.param)?.parse::<f64>().ok()?;
        return Some((target * MB as f64).ceil() as u64);
    }

    // Only fixed-rate audio can be estimated from time. Avoid using the
    // duration of a long video when its only audio track is much shorter.
    if !matches!(recipe.id.as_str(), "extract-audio-mp3" | "convert-mp3-wav") {
        return None;
    }
    let mut tracks = info.raw["streams"]
        .as_array()?
        .iter()
        .filter(|s| s["codec_type"] == "audio");
    let audio = tracks.next()?;
    if tracks.next().is_some() {
        return None; // FFmpeg selects the stream at run time.
    }
    let duration = info.duration_s?;
    let track_duration = audio["duration"]
        .as_str()
        .and_then(|s| s.parse::<f64>().ok());
    let seconds = duration.min(track_duration.unwrap_or(duration));
    if !seconds.is_finite() || seconds <= 0.0 {
        return None;
    }
    let bytes_per_second = if recipe.id == "extract-audio-mp3" {
        params
            .get("bitrate")?
            .strip_suffix('k')?
            .parse::<u64>()
            .ok()?
            .saturating_mul(125)
    } else {
        // FFmpeg's default WAV encoder is PCM signed 16-bit.
        let rate = audio["sample_rate"].as_str()?.parse::<u64>().ok()?;
        rate.saturating_mul(audio["channels"].as_u64()?)
            .saturating_mul(2)
    };
    Some((seconds * bytes_per_second as f64).ceil() as u64)
}

fn check_capacity(dir: &Path, free: u64, estimate: Option<u64>) -> Result<(), String> {
    // With variable-rate video, remuxes and custom commands the
    // final size is unknown. Refuse a full volume, let the encoder report
    // actual write failures and clean up its partial output otherwise.
    if free == 0 {
        return Err(format!(
            "not enough disk space: disk full in {}",
            dir.display()
        ));
    }
    if let Some(need) = estimate.filter(|need| *need > free) {
        return Err(format!(
            "not enough disk space: need ~{}MB, available {}MB in {}",
            need.div_ceil(MB),
            free / MB,
            dir.display()
        ));
    }
    Ok(())
}

pub fn check_output(
    dir: &Path,
    recipe: &Recipe,
    params: &HashMap<String, String>,
    info: &ProbeInfo,
) -> Result<(), String> {
    let Ok(free) = fs2::available_space(dir) else {
        // A missing fixed folder has its own diagnostic in settings.
        return Ok(());
    };
    check_capacity(dir, free, output_bytes(recipe, params, info))
}

#[cfg(test)]
mod tests {
    use super::*;
    use mediachef_core::{catalog, recipe::MediaType, template};
    use serde_json::json;

    fn video() -> ProbeInfo {
        ProbeInfo {
            duration_s: Some(3600.0),
            media_type: MediaType::Video,
            size_bytes: Some(116_995 * 1024 * 1024 / 2),
            summary: String::new(),
            raw: json!({"streams": [{"codec_type": "audio", "sample_rate": "44100", "channels": 2}]}),
        }
    }

    #[test]
    fn large_file_and_short_clips_do_not_reserve_twice_the_source() {
        let mut info = video();
        let recipes = catalog::bundled();
        let folder = Path::new("exports");
        assert_eq!(
            (info.size_bytes.unwrap() * 2).div_ceil(1024 * 1024),
            116_995
        );
        for recipe in &recipes {
            let params = template::resolve_params(recipe, &HashMap::new()).unwrap();
            let estimate = output_bytes(recipe, &params, &info);
            assert!(
                check_capacity(folder, 1_000 * MB, estimate).is_ok(),
                "{}",
                recipe.id
            );
        }
        crate::studio::clip_params(&mut info, Some([100.0, 110.0])).unwrap();
        for recipe in &recipes {
            let params = template::resolve_params(recipe, &HashMap::new()).unwrap();
            let estimate = output_bytes(recipe, &params, &info);
            match recipe.id.as_str() {
                "extract-audio-mp3" => assert_eq!(estimate, Some(240_000)),
                "convert-mp3-wav" => assert_eq!(estimate, Some(1_764_000)),
                "compress-video-size" => assert_eq!(estimate, Some(10 * MB)),
                _ if recipe.engine == Engine::Whisper && !crate::is_burn(recipe) => {
                    assert_eq!(estimate, Some(WHISPER_MIN_FREE));
                }
                _ => assert_eq!(estimate, None, "{}", recipe.id),
            }
        }
    }

    #[test]
    fn mp3_uses_the_audio_track_and_the_selected_bitrate() {
        let recipes = catalog::bundled();
        let recipe = crate::find_recipe(&recipes, "extract-audio-mp3").unwrap();
        let mut info = video();
        info.raw["streams"][0]["duration"] = json!("30.5");
        let params = HashMap::from([("bitrate".to_string(), "320k".to_string())]);
        assert_eq!(output_bytes(recipe, &params, &info), Some(1_220_000));
        info.raw["streams"]
            .as_array_mut()
            .unwrap()
            .push(json!({"codec_type": "audio"}));
        assert_eq!(output_bytes(recipe, &params, &info), None);
    }

    #[test]
    fn size_target_uses_decimal_mb_and_reports_available_capacity() {
        let recipes = catalog::bundled();
        let recipe = crate::find_recipe(&recipes, "compress-video-size").unwrap();
        let params = HashMap::from([("size_mb".to_owned(), "25".to_owned())]);
        let estimate = output_bytes(recipe, &params, &video());
        assert_eq!(estimate, Some(25 * MB));
        let folder = Path::new("exports");
        check_capacity(folder, 25 * MB, estimate).unwrap();
        let err = check_capacity(folder, 25 * MB - 1, estimate).unwrap_err();
        assert_eq!(
            err,
            "not enough disk space: need ~25MB, available 24MB in exports"
        );
        assert!(crate::human(err).contains("disk space"));
        assert!(check_capacity(folder, 0, None).is_err());
        let tmp = tempfile::tempdir().unwrap();
        let impossible = HashMap::from([("size_mb".to_string(), u64::MAX.to_string())]);
        assert!(check_output(tmp.path(), recipe, &impossible, &video()).is_err());
        check_output(&tmp.path().join("missing"), recipe, &params, &video()).unwrap();
    }
}
