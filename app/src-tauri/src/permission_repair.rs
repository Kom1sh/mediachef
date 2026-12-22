//! Only a user-confirmed repair from the main window may discard a decision.
//! The launch check and the ordinary retry never call tccutil.
use crate::{deliver, dictation, modkey, AppState};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, State, WebviewWindow};

const BUNDLE: &str = "com.mediachef.dev";
static REPAIR: Mutex<()> = Mutex::new(());

#[derive(Clone, Copy, PartialEq, Debug)]
enum Service {
    Accessibility,
    Microphone,
}

impl Service {
    fn args(self) -> [&'static str; 3] {
        let name = match self {
            Self::Accessibility => "Accessibility",
            Self::Microphone => "Microphone",
        };
        ["reset", name, BUNDLE]
    }
}

// Intersect the services the user saw with live status. A permission granted
// while the dialog was open must not be reset, even by a stale frontend.
fn plan(requested: [bool; 2], needs_ax: bool, trusted: bool, microphone: &str) -> Vec<Service> {
    let mut services = Vec::new();
    if requested[0] && needs_ax && !trusted {
        services.push(Service::Accessibility);
    }
    if requested[1] && matches!(microphone, "denied" | "undetermined") {
        services.push(Service::Microphone);
    }
    services
}

fn reset(service: Service) -> Result<(), String> {
    let result = std::process::Command::new("/usr/bin/tccutil")
        .args(service.args())
        .output()
        .map_err(|e| e.to_string())?;
    if result.status.success() {
        Ok(())
    } else {
        Err(format!(
            "tccutil {:?}: {}",
            service,
            String::from_utf8_lossy(&result.stderr).trim()
        ))
    }
}

fn guard(window: &WebviewWindow, app: &AppHandle) -> Result<(), String> {
    if window.label() != "main"
        || app.config().identifier != BUNDLE
        || std::env::var_os("MEDIACHEF_SELFTEST").is_some()
        || !std::env::current_exe().is_ok_and(|p| p.ends_with("Contents/MacOS/mediachef"))
        || dictation::overlay_active()
    {
        return Err("MediaChef: permission repair unavailable".into());
    }
    Ok(())
}

#[tauri::command(async)]
pub fn dictation_repair(
    app: AppHandle,
    window: WebviewWindow,
    state: State<AppState>,
    studio: State<crate::studio::Studio>,
    accessibility: bool,
    microphone: bool,
) -> Result<dictation::Status, String> {
    let _lock = REPAIR.try_lock().map_err(|_| "Busy")?;
    guard(&window, &app)?;
    let _idle = studio.idle_input()?;
    let d = state.settings.lock().map_err(|_| "Busy")?.dictation.clone();
    let trigger = modkey::Trigger::parse(&modkey::native(&d.hotkey));
    let needs_ax = d.enabled && (trigger.is_some() || d.delivery == "type");
    let services = plan(
        [accessibility, microphone],
        needs_ax,
        deliver::can_paste(),
        deliver::microphone_status(),
    );
    for service in &services {
        reset(*service)?;
    }
    if services.contains(&Service::Accessibility) {
        deliver::request_accessibility_prompt();
    }
    if d.enabled && deliver::can_paste() {
        dictation::retry_registration(&app);
    }
    let _ = app.emit_to("main", "dictation:permission-changed", ());
    Ok(dictation::status())
}

#[tauri::command(async)]
pub fn dictation_request_microphone(
    app: AppHandle,
    window: WebviewWindow,
) -> Result<dictation::Status, String> {
    let _lock = REPAIR.try_lock().map_err(|_| "Busy")?;
    guard(&window, &app)?;
    // Only the OS consent sheet. No recording, hotkey synthesis or text input.
    let result = deliver::ensure_microphone_access();
    let _ = app.emit_to("main", "dictation:permission-changed", ());
    result.map(|_| dictation::status())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_missing_and_explicitly_requested_permissions_are_repaired() {
        use Service::*;
        assert_eq!(
            plan([true, true], true, false, "undetermined"),
            [Accessibility, Microphone]
        );
        assert_eq!(plan([true, true], true, true, "denied"), [Microphone]);
        assert_eq!(
            plan([true, true], true, false, "authorized"),
            [Accessibility]
        );
        assert_eq!(plan([false, true], true, false, "denied"), [Microphone]);
        assert_eq!(plan([true, false], true, false, "denied"), [Accessibility]);
        assert!(plan([false, false], true, false, "denied").is_empty());
        assert!(plan([true, true], true, true, "authorized").is_empty());
        for status in ["authorized", "restricted", "unknown"] {
            assert!(plan([true, true], false, false, status).is_empty());
        }
    }
    #[test]
    fn reset_is_always_scoped_to_the_release_bundle() {
        assert_eq!(
            Service::Accessibility.args(),
            ["reset", "Accessibility", "com.mediachef.dev"]
        );
        assert_eq!(
            Service::Microphone.args(),
            ["reset", "Microphone", "com.mediachef.dev"]
        );
    }
}
