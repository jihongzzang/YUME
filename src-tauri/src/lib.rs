use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager, PhysicalPosition, WebviewUrl, WebviewWindowBuilder,
};

const SETTINGS_SIZE: (f64, f64) = (300.0, 640.0);

/// Keeps a window of `size` inside `start..start + room`, preferring the start when it cannot fit.
fn fit(wanted: i32, size: i32, start: i32, room: i32) -> i32 {
    wanted.min(start + room - size).max(start)
}

/// Opens the settings window beside Luna, on a Liquid Glass background where macOS supports it.
#[tauri::command]
fn open_settings(app: AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window("settings") {
        window.show()?;
        return window.set_focus();
    }
    let monitor = app.get_webview_window("main").and_then(|main| main.current_monitor().ok().flatten());
    // The form scrolls, so a short display gets a shorter window.
    let height = monitor.as_ref().map_or(SETTINGS_SIZE.1, |m| {
        SETTINGS_SIZE.1.min(m.work_area().size.height as f64 / m.scale_factor())
    });
    let window = WebviewWindowBuilder::new(&app, "settings", WebviewUrl::App("settings.html".into()))
        .title("YUME 설정")
        .inner_size(SETTINGS_SIZE.0, height)
        .transparent(true)
        .decorations(false)
        .resizable(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .shadow(true)
        .visible(false)
        .build()?;

    #[cfg(target_os = "macos")]
    {
        use window_vibrancy::{apply_liquid_glass, apply_vibrancy, LiquidGlassOptions, NSGlassEffectViewStyle, NSVisualEffectMaterial, NSVisualEffectState};
        let glass = LiquidGlassOptions::new(NSGlassEffectViewStyle::Regular).radius(18.0);
        if apply_liquid_glass(&window, glass).is_err() {
            let _ = apply_vibrancy(&window, NSVisualEffectMaterial::HudWindow, Some(NSVisualEffectState::Active), Some(18.0));
        }
    }

    if let (Some(main), Ok(size)) = (app.get_webview_window("main"), window.outer_size()) {
        if let (Ok(pos), Ok(main_size), Some(monitor)) = (main.outer_position(), main.outer_size(), monitor) {
            let area = monitor.work_area();
            let gap = (8.0 * monitor.scale_factor()) as i32;
            let (w, h) = (size.width as i32, size.height as i32);
            let left = pos.x - w - gap;
            let x = if left >= area.position.x { left } else { pos.x + main_size.width as i32 + gap };
            let x = fit(x, w, area.position.x, area.size.width as i32);
            let y = fit(pos.y + main_size.height as i32 - h, h, area.position.y, area.size.height as i32);
            window.set_position(PhysicalPosition::new(x, y))?;
        }
    }
    window.show()?;
    window.set_focus()
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .invoke_handler(tauri::generate_handler![open_settings, quit])
        .setup(|app| {
            // A companion lives in the menu bar, not the Dock.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);

            let toggle = MenuItem::with_id(app, "toggle", "루나 숨기기", true, None::<&str>)?;
            let settings = MenuItem::with_id(app, "settings", "설정…", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "종료", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&toggle, &settings, &quit])?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("YUME")
                .menu(&menu)
                .on_menu_event(move |app, event| {
                    let Some(window) = app.get_webview_window("main") else { return };
                    match event.id.as_ref() {
                        "toggle" => {
                            let visible = window.is_visible().unwrap_or(true);
                            let _ = if visible { window.hide() } else { window.show() };
                            let _ = toggle.set_text(if visible { "루나 보이기" } else { "루나 숨기기" });
                        }
                        "settings" => {
                            let _ = window.show();
                            let _ = toggle.set_text("루나 숨기기");
                            let _ = open_settings(app.clone());
                        }
                        "quit" => app.exit(0),
                        _ => {}
                    }
                })
                .build(app)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::fit;

    #[test]
    fn settings_window_stays_on_short_and_offset_displays() {
        assert_eq!(fit(100, 640, 25, 900), 100);
        assert_eq!(fit(800, 640, 25, 900), 285);
        assert_eq!(fit(-900, 640, -1080, 600), -1080);
        assert_eq!(fit(50, 640, 25, 600), 25);
    }
}
