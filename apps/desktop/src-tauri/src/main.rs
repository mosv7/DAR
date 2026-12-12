#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod blender;
mod store;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde_json::Value;
use tauri::Manager;
#[tauri::command]
fn storage(
    store: tauri::State<'_, store::Store>,
    op: String,
    kind: String,
    id: String,
    arg: Value,
) -> Result<Value, String> {
    store::handle(&store, &op, &kind, &id, arg)
}
#[tauri::command]
async fn export_file(name: String, data: String) -> Result<bool, String> {
    let (stem, ext) = name.rsplit_once('.').ok_or("Missing extension")?;
    if !matches!(ext, "dar" | "csv" | "glb" | "png") {
        return Err("Invalid output format".into());
    }
    let clean: String = stem
        .chars()
        .filter(|c| c.is_alphanumeric() || " _-".contains(*c))
        .take(100)
        .collect();
    let file = rfd::AsyncFileDialog::new()
        .set_file_name(format!("{clean}.{ext}"))
        .add_filter("DAR Studio", &[ext])
        .save_file()
        .await;
    if let Some(file) = file {
        if file.path().extension().and_then(|v| v.to_str()) != Some(ext) {
            return Err(format!("Choose a .{ext} file"));
        }
        let bytes = STANDARD.decode(data).map_err(|e| e.to_string())?;
        let parent = file.path().parent().ok_or("Invalid directory")?;
        let mut staged = tempfile::NamedTempFile::new_in(parent).map_err(|e| e.to_string())?;
        use std::io::Write;
        staged.write_all(&bytes).map_err(|e| e.to_string())?;
        staged.as_file().sync_all().map_err(|e| e.to_string())?;
        staged.persist(file.path()).map_err(|e| e.to_string())?;
        return Ok(true);
    }
    Ok(false)
}
#[tauri::command]
fn self_check() -> bool {
    std::env::args().any(|arg| arg == "--self-check")
}
#[tauri::command]
fn finish_check(app: tauri::AppHandle, code: i32) {
    if self_check() {
        app.exit(code)
    }
}
fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let check = self_check();
            let mut window =
                tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?;
            let dir = if check {
                let tmp = tempfile::tempdir()?;
                let path = tmp.path().to_path_buf();
                app.manage(tmp);
                window = window.visible(false).data_directory(path.join("webview"));
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(55));
                    handle.exit(31);
                });
                path
            } else {
                app.path().app_local_data_dir()?
            };
            std::fs::create_dir_all(&dir)?;
            app.manage(store::open(&dir.join("studio.sqlite3")).map_err(std::io::Error::other)?);
            window.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            self_check,
            finish_check,
            storage,
            export_file,
            blender::render_scene
        ])
        .run(tauri::generate_context!())
        .expect("DAR Studio could not start")
}
