//! Before Accessibility is granted the normal CGEvent tap cannot be used.
//! Observe only modifier changes delivered by AppKit. A press here is an
//! invitation to configure dictation, never an instruction to record.
use super::{decode, Key, Trigger};
use crate::dictation::{show_permissions, Event};
use block2::RcBlock;
use objc2::runtime::{AnyClass, AnyObject};
use std::cell::RefCell;
use tauri::AppHandle;

thread_local! {
    // AppKit owns both tokens until removeMonitor:. Access only on the main thread.
    static MONITORS: RefCell<Vec<*mut AnyObject>> = const { RefCell::new(Vec::new()) };
}

fn pressed(app: &AppHandle, trigger: Trigger, event: *mut AnyObject) {
    // SAFETY: AppKit delivers a non-null NSEvent of type flagsChanged.
    let keycode: u16 = unsafe { objc2::msg_send![event, keyCode] };
    if i64::from(keycode) != trigger.keycode() {
        return;
    }
    let flags: usize = unsafe { objc2::msg_send![event, modifierFlags] };
    let key = Key::FlagsChanged {
        keycode: keycode.into(),
        flags: flags as u64,
    };
    if matches!(decode(trigger, key, false).event, Some((Event::Pressed, _))) {
        show_permissions(app);
    }
}

pub fn permission_monitor(app: &AppHandle, pending: Option<Trigger>) {
    let handle = app.clone();
    let _ = app.run_on_main_thread(move || {
        let Some(class) = AnyClass::get(c"NSEvent") else { return };
        MONITORS.with(|tokens| {
            let mut tokens = tokens.borrow_mut();
            for token in tokens.drain(..) {
                // SAFETY: tokens were returned by the two addMonitor methods below.
                unsafe { let _: () = objc2::msg_send![class, removeMonitor: token]; }
            }
            let Some(trigger) = pending else { return };
            let app = handle.clone();
            let local = RcBlock::new(move |event: *mut AnyObject| {
                pressed(&app, trigger, event);
                event
            });
            let global = RcBlock::new(move |event: *mut AnyObject| {
                pressed(&handle, trigger, event);
            });
            // Local and global delivery are disjoint. macOS can withhold global
            // events until authorized, so the UI also exposes setup directly.
            const FLAGS_CHANGED: usize = 1 << 12;
            // SAFETY: NSEventMask is NSUInteger, AppKit copies the blocks.
            unsafe {
                let a: *mut AnyObject = objc2::msg_send![class, addLocalMonitorForEventsMatchingMask: FLAGS_CHANGED, handler: &*local];
                let b: *mut AnyObject = objc2::msg_send![class, addGlobalMonitorForEventsMatchingMask: FLAGS_CHANGED, handler: &*global];
                tokens.extend([a, b].into_iter().filter(|p| !p.is_null()));
            }
        });
    });
}
