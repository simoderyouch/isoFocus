use std::{thread, time::Duration};
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            apply_widget_hints(app.handle());

            let handle = app.handle().clone();
            thread::spawn(move || {
                for delay in [300, 900, 1800] {
                    thread::sleep(Duration::from_millis(delay));
                    apply_widget_hints(&handle);
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn apply_widget_hints<R: tauri::Runtime, M: Manager<R>>(manager: &M) {
    for window in manager.webview_windows().values() {
        let _ = window.set_skip_taskbar(true);
        let _ = window.set_always_on_bottom(true);
        let _ = window.set_resizable(false);
        let _ = window.set_maximizable(false);
        let _ = window.set_minimizable(false);
        let _ = window.set_visible_on_all_workspaces(true);
        let _ = window.set_zoom(1.0);
    }
}
