use std::path::{Path, PathBuf};

fn find(bin: &str, env_key: &str) -> Option<PathBuf> {
    if let Ok(p) = std::env::var(env_key) {
        let p = PathBuf::from(p);
        if p.exists() {
            return Some(p);
        }
    }
    let bin_name = if cfg!(target_os = "windows") {
        format!("{bin}.exe")
    } else {
        bin.to_string()
    };
    let triple = format!(
        "{}-{}",
        std::env::consts::ARCH,
        if cfg!(target_os = "macos") {
            "apple-darwin"
        } else if cfg!(target_os = "windows") {
            "pc-windows-msvc"
        } else {
            "unknown-linux-gnu"
        }
    );
    // A shipped MediaChef carries its own engines: tauri's `externalBin` copies
    // them next to the app executable (Contents/MacOS on macOS) under their
    // plain names — the host-triple suffix that the source `binaries/` dir
    // requires is stripped on the way in. This step sits above the dev chain on
    // purpose: a bundle must run the ffmpeg it was tested with rather than
    // whatever the machine happens to have on PATH or in Homebrew. In a dev tree
    // the same copies land in `target/{debug,release}/`, so binaries built there
    // (the smoke runner, `tauri dev`) take the sidecars over PATH too — that is
    // intended, and `MEDIACHEF_*` above is the way to point them elsewhere.
    if let Some(p) = std::env::current_exe()
        .ok()
        .as_deref()
        .and_then(Path::parent)
        .and_then(|dir| find_near(dir, &bin_name))
    {
        return Some(p);
    }
    // Dev tree: the sidecars themselves, as `fetch-sidecars` left them in
    // `app/src-tauri/binaries/<name>-<triple>`. The copies the step above finds
    // in `target/debug/` are put there by tauri-build, which locates the target
    // dir by walking three levels up from OUT_DIR — and Rust 1.100's Cargo moved
    // OUT_DIR (13.11: the copies stopped appearing, smoke fell through to
    // Homebrew's ffmpeg without libass and the burn recipe failed). Reading the
    // source dir does not depend on Cargo's layout. In a shipped app this
    // build-machine path does not exist and the bundle's own engines win above.
    if let Some(p) = dev_sidecar(
        &PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../src-tauri/binaries"),
        bin,
        &triple,
    ) {
        return Some(p);
    }
    let repo_bin = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .join("bin")
        .join(triple)
        .join(&bin_name);
    if repo_bin.exists() {
        return Some(repo_bin);
    }
    if let Some(p) = which_path(&bin_name) {
        return Some(p);
    }
    // GUI apps launched from Finder get launchd's minimal PATH
    // (/usr/bin:/bin:/usr/sbin:/sbin) — Homebrew never appears in it, so a
    // bundled MediaChef.app would miss a perfectly installed ffmpeg. Probe the
    // two well-known Homebrew prefixes (Apple Silicon, then Intel) directly.
    if cfg!(target_os = "macos") {
        for prefix in ["/opt/homebrew/bin", "/usr/local/bin"] {
            let p = PathBuf::from(prefix).join(&bin_name);
            if p.exists() {
                return Some(p);
            }
        }
    }
    None
}

/// `dir/bin_name`, if that is a file we could actually execute.
///
/// `bin_name` arrives with the platform suffix already applied by the caller, so
/// the match is verbatim — no extension guessing here. Files only: a directory
/// of the same name passes `exists()` and would be handed to the runner as a
/// binary, which fails much later and much more confusingly. Same for files
/// that cannot run: a 0-byte placeholder `touch`-ed to appease tauri-build gets
/// copied next to the executable like a real sidecar and, executable bit set,
/// even "runs" as an empty script that exits 0 — so require content, and on
/// unix the exec bit too (Windows has no such bit; being a file is the check).
fn find_near(dir: &Path, bin_name: &str) -> Option<PathBuf> {
    let p = dir.join(bin_name);
    let meta = p.metadata().ok()?;
    if !meta.is_file() || meta.len() == 0 {
        return None;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if meta.permissions().mode() & 0o111 == 0 {
            return None;
        }
    }
    Some(p)
}

/// `dir/<bin>-<triple>[.exe]` — a sidecar under its source name, the way
/// tauri's `externalBin` wants it in `src-tauri/binaries/`.
fn dev_sidecar(dir: &Path, bin: &str, triple: &str) -> Option<PathBuf> {
    let ext = if cfg!(target_os = "windows") {
        ".exe"
    } else {
        ""
    };
    find_near(dir, &format!("{bin}-{triple}{ext}"))
}

fn which_path(bin: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    std::env::split_paths(&path)
        .map(|d| d.join(bin))
        .find(|c| c.exists())
}

pub fn ffmpeg() -> Option<PathBuf> {
    find("ffmpeg", "MEDIACHEF_FFMPEG")
}
pub fn ffprobe() -> Option<PathBuf> {
    find("ffprobe", "MEDIACHEF_FFPROBE")
}
#[derive(Debug, PartialEq, Eq)]
pub enum WhisperEngine {
    Cli(PathBuf),
    #[cfg(any(windows, feature = "embedded-whisper"))]
    Embedded,
}

pub fn whisper() -> Option<WhisperEngine> {
    #[cfg(any(windows, feature = "embedded-whisper"))]
    {
        // An explicit developer override still selects the CLI. Never pick up
        // a leftover sidecar from a previous installation on Windows.
        if let Some(path) = std::env::var_os("MEDIACHEF_WHISPER").map(PathBuf::from) {
            if path.is_file() {
                return Some(WhisperEngine::Cli(path));
            }
        }
        Some(WhisperEngine::Embedded)
    }
    #[cfg(not(any(windows, feature = "embedded-whisper")))]
    find("whisper-cli", "MEDIACHEF_WHISPER").map(WhisperEngine::Cli)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Fixture files below stand in for real sidecars, which arrive `chmod +x`;
    /// `fs::write` alone leaves 644 and `find_near` now rightly refuses that.
    fn make_executable(p: &Path) {
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(p, std::fs::Permissions::from_mode(0o755)).unwrap();
        }
        #[cfg(not(unix))]
        let _ = p;
    }

    /// `find_near` is the pure half of the "sidecar next to the executable"
    /// step: `current_exe` cannot be faked inside a test, so the directory is
    /// the parameter and only the thin wrapper in `find` is untested.
    #[test]
    fn find_near_picks_up_a_file_in_the_directory() {
        let dir = tempfile::tempdir().unwrap();
        let fake = dir.path().join("ffmpeg");
        std::fs::write(&fake, b"#!/bin/sh\n").unwrap();
        make_executable(&fake);
        assert_eq!(find_near(dir.path(), "ffmpeg"), Some(fake));
    }

    /// The dev-tree step reads the sidecar under its source name, triple and
    /// all — the name `fetch-sidecars` gives it in `src-tauri/binaries/`.
    #[test]
    fn dev_sidecar_uses_the_source_name_with_triple() {
        let dir = tempfile::tempdir().unwrap();
        let ext = if cfg!(target_os = "windows") {
            ".exe"
        } else {
            ""
        };
        let triple = "aarch64-apple-darwin";
        assert_eq!(dev_sidecar(dir.path(), "ffmpeg", triple), None);
        // A plain `ffmpeg` is the *copied* name — not what this step looks for.
        let copied = dir.path().join(format!("ffmpeg{ext}"));
        std::fs::write(&copied, b"#!/bin/sh\n").unwrap();
        make_executable(&copied);
        assert_eq!(dev_sidecar(dir.path(), "ffmpeg", triple), None);
        let source = dir.path().join(format!("ffmpeg-{triple}{ext}"));
        std::fs::write(&source, b"#!/bin/sh\n").unwrap();
        make_executable(&source);
        assert_eq!(dev_sidecar(dir.path(), "ffmpeg", triple), Some(source));
    }

    /// The real tree: wherever Cargo puts its build dir, a fetched sidecar is
    /// found — this is what the smoke runner and `tauri dev` rely on.
    #[test]
    fn ffmpeg_prefers_a_fetched_sidecar_over_path() {
        let binaries = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../src-tauri/binaries");
        let any_ffmpeg = std::fs::read_dir(&binaries)
            .map(|d| {
                d.flatten()
                    .any(|e| e.file_name().to_string_lossy().starts_with("ffmpeg-"))
            })
            .unwrap_or(false);
        if !any_ffmpeg || std::env::var_os("MEDIACHEF_FFMPEG").is_some() {
            return; // no sidecars fetched in this tree, or an explicit override
        }
        let found = ffmpeg().expect("a fetched sidecar must be found");
        let inside = found.starts_with(&binaries)
            || found
                .parent()
                .is_some_and(|d| std::env::current_exe().is_ok_and(|e| e.starts_with(d)));
        assert!(inside, "picked {} instead of the sidecar", found.display());
    }

    #[test]
    fn find_near_is_none_when_the_binary_is_absent() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(find_near(dir.path(), "ffmpeg"), None);
        // A same-named directory is not a binary — `exists()` would say yes and
        // hand the runner something that can never be spawned.
        std::fs::create_dir(dir.path().join("ffprobe")).unwrap();
        assert_eq!(find_near(dir.path(), "ffprobe"), None);
    }

    /// The placeholder class: a 0-byte file `touch`-ed to satisfy tauri-build
    /// would be copied beside the executable and, with the exec bit set, even
    /// "run" (as an empty script, exiting 0) — never hand it to the runner.
    /// Likewise a file with content but no exec bit is data, not an engine.
    #[test]
    fn find_near_refuses_placeholders() {
        let dir = tempfile::tempdir().unwrap();
        let empty = dir.path().join("ffmpeg");
        std::fs::write(&empty, b"").unwrap();
        make_executable(&empty);
        assert_eq!(find_near(dir.path(), "ffmpeg"), None);
        #[cfg(unix)]
        {
            let data = dir.path().join("ffprobe");
            std::fs::write(&data, b"not a binary").unwrap();
            assert_eq!(find_near(dir.path(), "ffprobe"), None);
        }
    }

    /// The suffix lives in the `bin_name` the caller builds (`.exe` on
    /// Windows), so the lookup must match that name exactly rather than
    /// guessing extensions of its own.
    #[test]
    fn find_near_matches_the_name_it_was_given_verbatim() {
        let dir = tempfile::tempdir().unwrap();
        let windows_style = dir.path().join("whisper-cli.exe");
        std::fs::write(&windows_style, b"MZ").unwrap();
        make_executable(&windows_style);
        assert_eq!(find_near(dir.path(), "whisper-cli"), None);
        assert_eq!(
            find_near(dir.path(), "whisper-cli.exe"),
            Some(windows_style)
        );
    }

    #[test]
    fn whisper_resolves_from_env() {
        let dir = tempfile::tempdir().unwrap();
        let fake = dir.path().join("whisper-cli");
        std::fs::write(&fake, b"#!/bin/sh\n").unwrap();
        std::env::set_var("MEDIACHEF_WHISPER", &fake);
        assert_eq!(whisper(), Some(WhisperEngine::Cli(fake)));
        std::env::remove_var("MEDIACHEF_WHISPER");
    }
}
