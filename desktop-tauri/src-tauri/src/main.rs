// OpenCut Editor desktop app (Tauri). Serves the statically exported editor
// from disk through a custom protocol and keeps itself updated from GitHub
// Releases with signed updates.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod codex;

use std::borrow::Cow;
use std::path::{Path, PathBuf};
use std::time::Duration;

use percent_encoding::percent_decode_str;
use tauri::http::{header, Request, Response, StatusCode};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons, MessageDialogKind};
use tauri_plugin_updater::UpdaterExt;

const SCHEME: &str = "opencut";
const UPDATE_CHECK_INTERVAL: Duration = Duration::from_secs(3 * 60 * 60);

/// Folder with the exported web app (bundled as a resource).
fn web_root(app: &AppHandle) -> PathBuf {
    if let Ok(dir) = app.path().resource_dir() {
        let bundled = dir.join("web");
        if bundled.join("projects.html").exists() {
            return bundled;
        }
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../apps/web/out")
}

/// Maps a request path to a file. Every `/editor/<id>` shares the single
/// prebuilt `/editor/_` page; the page reads the real id from the URL.
fn resolve_file(root: &Path, request_path: &str) -> Option<PathBuf> {
    let decoded = percent_decode_str(request_path).decode_utf8_lossy();
    let mut segments: Vec<String> = decoded
        .split('/')
        .filter(|segment| !segment.is_empty())
        .map(str::to_string)
        .collect();
    if segments
        .iter()
        .any(|segment| segment == ".." || segment.contains(['\\', ':']))
    {
        return None;
    }
    if segments.is_empty() {
        segments.push("projects".into());
    }
    if segments[0] == "editor" && segments.len() >= 2 {
        let id = &segments[1];
        let extension = [".html", ".txt"]
            .into_iter()
            .find(|ext| id.ends_with(ext))
            .unwrap_or("");
        segments[1] = format!("_{extension}");
    }

    let relative: PathBuf = segments.iter().collect();
    let base = root.join(&relative);
    let candidates = [
        base.clone(),
        base.with_extension(match base.extension() {
            Some(ext) => format!("{}.html", ext.to_string_lossy()),
            None => "html".into(),
        }),
        base.join("index.html"),
    ];
    candidates.into_iter().find(|candidate| candidate.is_file())
}

fn serve(root: &Path, request: &Request<Vec<u8>>) -> Response<Cow<'static, [u8]>> {
    let path = request.uri().path();
    let (status, file) = match resolve_file(root, path) {
        Some(file) => (StatusCode::OK, Some(file)),
        None => (StatusCode::NOT_FOUND, Some(root.join("404.html"))),
    };
    let body = file.as_ref().and_then(|file| std::fs::read(file).ok());
    let Some(body) = body else {
        return Response::builder()
            .status(StatusCode::NOT_FOUND)
            .body(Cow::Borrowed(&b"Not found"[..]))
            .unwrap();
    };
    let file = file.unwrap();
    let mime = match file.extension().and_then(|ext| ext.to_str()) {
        Some("txt") => "text/plain; charset=utf-8".to_string(),
        Some("wasm") => "application/wasm".to_string(),
        Some("mjs") => "text/javascript".to_string(),
        _ => mime_guess::from_path(&file)
            .first_or_octet_stream()
            .essence_str()
            .to_string(),
    };
    let cache = if path.starts_with("/_next/static/") {
        "public, max-age=31536000, immutable"
    } else {
        // Pages and other unhashed files must never come from the WebView
        // cache, or an update would keep showing the previous version.
        "no-store"
    };
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, mime)
        .header(header::CACHE_CONTROL, cache)
        .body(Cow::Owned(body))
        .unwrap()
}

fn app_url() -> &'static str {
    // WebView2 exposes custom schemes as http://<scheme>.localhost; other
    // platforms use <scheme>://localhost. Either way the origin is stable,
    // so projects saved in the browser storage survive restarts.
    if cfg!(windows) {
        "http://opencut.localhost/projects"
    } else {
        "opencut://localhost/projects"
    }
}

/// After an update, drop the WebView's HTTP cache so no page from the old
/// version is reused. Projects live in IndexedDB, which is left untouched.
fn clear_http_cache_after_update(app: &AppHandle) {
    let Ok(dir) = app.path().app_local_data_dir() else { return };
    let marker = dir.join("last-version");
    let current = app.package_info().version.to_string();
    if std::fs::read_to_string(&marker).ok().as_deref() == Some(current.as_str()) {
        return;
    }
    let profile = dir.join("EBWebView").join("Default");
    for cache in ["Cache", "Code Cache"] {
        let _ = std::fs::remove_dir_all(profile.join(cache));
    }
    let _ = std::fs::create_dir_all(&dir);
    let _ = std::fs::write(&marker, current);
}

async fn check_for_update(app: &AppHandle, manual: bool) {
    let updater = match app.updater() {
        Ok(updater) => updater,
        Err(error) => {
            eprintln!("updater unavailable: {error}");
            return;
        }
    };
    match updater.check().await {
        Ok(Some(update)) => {
            let version = update.version.clone();
            let notes = update.body.clone().unwrap_or_default();
            let accepted = app
                .dialog()
                .message(format!(
                    "Hay una nueva versión ({version}).\n\n{notes}\n\nGuarda tu trabajo: la app se cerrará y se volverá a abrir actualizada."
                ))
                .title("Actualización disponible")
                .kind(MessageDialogKind::Info)
                .buttons(MessageDialogButtons::OkCancelCustom(
                    "Actualizar ahora".into(),
                    "Más tarde".into(),
                ))
                .blocking_show();
            if !accepted {
                return;
            }
            match update.download_and_install(|_, _| {}, || {}).await {
                Ok(()) => app.restart(),
                Err(error) => {
                    app.dialog()
                        .message(format!("No se pudo instalar la actualización:\n{error}"))
                        .kind(MessageDialogKind::Error)
                        .blocking_show();
                }
            }
        }
        Ok(None) => {
            if manual {
                app.dialog()
                    .message("Ya tienes la última versión.")
                    .blocking_show();
            }
        }
        Err(error) => eprintln!("update check failed: {error}"),
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .register_uri_scheme_protocol(SCHEME, |ctx, request| {
            let root = web_root(ctx.app_handle());
            serve(&root, &request)
        })
        .invoke_handler(tauri::generate_handler![
            codex::codex_status,
            codex::codex_install,
            codex::codex_latest_version,
            codex::codex_login,
            codex::codex_logout,
            codex::codex_models,
            codex::codex_run,
            codex::codex_cancel,
            codex::codex_workspace,
            codex::open_workspace,
            codex::mcp_register_tools,
            codex::mcp_respond,
            codex::read_workspace_file,
            codex::write_workspace_file,
        ])
        .setup(|app| {
            clear_http_cache_after_update(app.handle());
            let bridge = codex::start_mcp_server(app.handle().clone());
            app.manage(codex::new_state(bridge));
            let url = app_url().parse().expect("valid app url");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title(format!("OpenCut Editor {}", app.package_info().version))
                .inner_size(1440.0, 900.0)
                .min_inner_size(1024.0, 640.0)
                .maximized(true)
                .background_color(tauri::window::Color(14, 15, 18, 255))
                .build()?;

            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                loop {
                    check_for_update(&handle, false).await;
                    std::thread::sleep(UPDATE_CHECK_INTERVAL);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running OpenCut Editor");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn root() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../apps/web/out")
    }

    #[test]
    fn routes_resolve_to_exported_files() {
        let root = root();
        if !root.exists() {
            return;
        }
        assert!(resolve_file(&root, "/projects").unwrap().ends_with("projects.html"));
        assert!(resolve_file(&root, "/").unwrap().ends_with("projects.html"));
        let editor = resolve_file(&root, "/editor/0b9c-uuid").unwrap();
        assert!(editor.ends_with(Path::new("editor").join("_.html")));
        let flight = resolve_file(&root, "/editor/0b9c-uuid.txt").unwrap();
        assert!(flight.ends_with(Path::new("editor").join("_.txt")));
        assert!(resolve_file(&root, "/editor/abc/__next._tree.txt").is_some());
        assert!(resolve_file(&root, "/../secret").is_none());
    }
}
