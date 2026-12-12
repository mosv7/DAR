use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs, process::Command};
#[tauri::command]
pub async fn render_scene(
    data: String,
    width: u32,
    height: u32,
    samples: u32,
    denoise: bool,
) -> Result<bool, String> {
    if !(64..=8192).contains(&width)
        || !(64..=8192).contains(&height)
        || !(1..=4096).contains(&samples)
    {
        return Err("Invalid render settings".into());
    }
    let Some(app) = rfd::AsyncFileDialog::new()
        .set_title("Select your installed Blender executable")
        .add_filter("Blender", &["exe"])
        .pick_file()
        .await
    else {
        return Ok(false);
    };
    if !app.file_name().eq_ignore_ascii_case("blender.exe") {
        return Err("Choose blender.exe".into());
    }
    let Some(file) = rfd::AsyncFileDialog::new()
        .set_file_name("DAR.png")
        .add_filter("PNG", &["png"])
        .save_file()
        .await
    else {
        return Ok(false);
    };
    if file.path().extension().and_then(|v| v.to_str()) != Some("png") {
        return Err("Choose a .png file".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        render(
            app.path(),
            file.path(),
            &data,
            width,
            height,
            samples,
            denoise,
        )
    })
    .await
    .map_err(|e| e.to_string())?
}
fn render(
    app: &std::path::Path,
    file: &std::path::Path,
    data: &str,
    width: u32,
    height: u32,
    samples: u32,
    denoise: bool,
) -> Result<bool, String> {
    let scene = STANDARD.decode(data).map_err(|e| e.to_string())?;
    if !scene.starts_with(b"glTF") || scene.len() > 128_000_000 {
        return Err("Invalid scene or scene exceeds 128 MB".into());
    }
    let dir = tempfile::tempdir().map_err(|e| e.to_string())?;
    let glb = dir.path().join("scene.glb");
    let script = dir.path().join("render.py");
    fs::write(&glb, scene).map_err(|e| e.to_string())?;
    fs::write(&script, include_str!("../../../../tools/blender/render.py"))
        .map_err(|e| e.to_string())?;
    let png = dir.path().join("render.png");
    let mut command = Command::new(app);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let output = command
        .args([
            "--background",
            "--factory-startup",
            "--disable-autoexec",
            "--python-exit-code",
            "1",
            "--python",
        ])
        .arg(script)
        .arg("--")
        .arg(glb)
        .arg(&png)
        .args([
            width.to_string(),
            height.to_string(),
            samples.to_string(),
            u8::from(denoise).to_string(),
        ])
        .output()
        .map_err(|e| e.to_string())?;
    if !output.status.success() || !png.is_file() {
        return Err("Blender could not render this scene".into());
    }
    let mut staged = tempfile::NamedTempFile::new_in(file.parent().ok_or("No output folder")?)
        .map_err(|e| e.to_string())?;
    let mut source = fs::File::open(png).map_err(|e| e.to_string())?;
    std::io::copy(&mut source, &mut staged).map_err(|e| e.to_string())?;
    staged.as_file().sync_all().map_err(|e| e.to_string())?;
    staged.persist(file).map_err(|e| e.to_string())?;
    Ok(true)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    #[ignore = "Requires DAR_BLENDER and DAR_SCENE fixtures"]
    fn cycles_png() {
        let app = std::env::var("DAR_BLENDER").unwrap();
        let bytes = fs::read(std::env::var("DAR_SCENE").unwrap()).unwrap();
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("دار #1.png");
        render(
            std::path::Path::new(&app),
            &path,
            &STANDARD.encode(bytes),
            960,
            700,
            4,
            true,
        )
        .unwrap();
        let img = fs::read(path).unwrap();
        assert_eq!(&img[0..8], b"\x89PNG\r\n\x1a\n");
        assert_eq!(u32::from_be_bytes(img[16..20].try_into().unwrap()), 960);
        assert_eq!(u32::from_be_bytes(img[20..24].try_into().unwrap()), 700);
    }
}
