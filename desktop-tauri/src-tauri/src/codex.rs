//! Codex CLI connection.
//!
//! The app drives the user's own Codex CLI (signed in with their ChatGPT
//! account) and exposes the editor to it as a local MCP server. Tool calls
//! travel: Codex → HTTP (127.0.0.1, random port, bearer token) → this module
//! → webview event → editor code → `mcp_respond` → back to Codex.

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::{json, Value};
use tauri::{AppHandle, Emitter, Manager, State};

#[cfg(windows)]
use std::os::windows::process::CommandExt;
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

const TOOL_CALL_TIMEOUT: Duration = Duration::from_secs(600);

pub struct McpBridge {
    pub port: u16,
    pub token: String,
    tools: Mutex<Value>,
    pending: Mutex<HashMap<String, Sender<Value>>>,
    counter: AtomicU64,
}

pub struct CodexState {
    pub bridge: Arc<McpBridge>,
    runs: Mutex<HashMap<String, u32>>,
}

fn random_token() -> String {
    let mut bytes = [0u8; 32];
    getrandom::getrandom(&mut bytes).expect("system randomness");
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn codex_command(args: &[&str]) -> Command {
    #[cfg(windows)]
    {
        // `codex` is an npm shim (codex.cmd); run it through cmd.
        let mut command = Command::new("cmd");
        command.arg("/C").arg("codex").args(args);
        command.creation_flags(CREATE_NO_WINDOW);
        command
    }
    #[cfg(not(windows))]
    {
        let mut command = Command::new("codex");
        command.args(args);
        command
    }
}

fn workspace_dir(app: &AppHandle) -> PathBuf {
    let base = app
        .path()
        .app_local_data_dir()
        .unwrap_or_else(|_| std::env::temp_dir().join("opencut-editor"));
    let dir = base.join("codex-workspace");
    let _ = std::fs::create_dir_all(dir.join("descargas"));
    let _ = std::fs::write(dir.join("AGENTS.md"), include_str!("codex_agents.md"));
    dir
}

// ---------------------------------------------------------------- MCP server

fn rpc_result(id: &Value, result: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "result": result })
}

fn rpc_error(id: &Value, code: i64, message: &str) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } })
}

fn handle_rpc(app: &AppHandle, bridge: &McpBridge, message: &Value) -> Option<Value> {
    let id = message.get("id")?.clone();
    let method = message.get("method").and_then(Value::as_str).unwrap_or("");
    let params = message.get("params").cloned().unwrap_or(Value::Null);
    Some(match method {
        "initialize" => {
            let version = params
                .get("protocolVersion")
                .and_then(Value::as_str)
                .unwrap_or("2025-03-26");
            rpc_result(
                &id,
                json!({
                    "protocolVersion": version,
                    "capabilities": { "tools": { "listChanged": false } },
                    "serverInfo": { "name": "opencut-editor", "version": app.package_info().version.to_string() },
                    "instructions": "Herramientas para editar el proyecto abierto en OpenCut Editor."
                }),
            )
        }
        "ping" => rpc_result(&id, json!({})),
        "tools/list" => {
            let tools = bridge.tools.lock().unwrap().clone();
            rpc_result(&id, json!({ "tools": tools }))
        }
        "tools/call" => {
            let call_id = format!("call-{}", bridge.counter.fetch_add(1, Ordering::SeqCst));
            let (tx, rx) = mpsc::channel();
            bridge.pending.lock().unwrap().insert(call_id.clone(), tx);
            let _ = app.emit(
                "opencut-mcp-call",
                json!({
                    "callId": call_id,
                    "name": params.get("name").cloned().unwrap_or(Value::Null),
                    "arguments": params.get("arguments").cloned().unwrap_or(json!({})),
                }),
            );
            let result = rx.recv_timeout(TOOL_CALL_TIMEOUT).unwrap_or_else(|_| {
                json!({
                    "content": [{ "type": "text", "text": "La app no respondió a tiempo (¿está abierto un proyecto en el editor?)." }],
                    "isError": true
                })
            });
            bridge.pending.lock().unwrap().remove(&call_id);
            rpc_result(&id, result)
        }
        _ => rpc_error(&id, -32601, "Method not found"),
    })
}

pub fn start_mcp_server(app: AppHandle) -> Arc<McpBridge> {
    let server = tiny_http::Server::http("127.0.0.1:0").expect("bind MCP server");
    let port = server
        .server_addr()
        .to_ip()
        .map(|addr| addr.port())
        .unwrap_or(0);
    let bridge = Arc::new(McpBridge {
        port,
        token: random_token(),
        tools: Mutex::new(json!([])),
        pending: Mutex::new(HashMap::new()),
        counter: AtomicU64::new(1),
    });
    let server = Arc::new(server);
    let thread_bridge = bridge.clone();
    std::thread::spawn(move || {
        for mut request in server.incoming_requests() {
            let app = app.clone();
            let bridge = thread_bridge.clone();
            std::thread::spawn(move || {
                let authorized = request.headers().iter().any(|header| {
                    header.field.equiv("Authorization")
                        && header.value.as_str() == format!("Bearer {}", bridge.token)
                });
                if !authorized {
                    let _ = request.respond(tiny_http::Response::empty(401));
                    return;
                }
                if request.method() != &tiny_http::Method::Post {
                    let _ = request.respond(tiny_http::Response::empty(405));
                    return;
                }
                let mut body = String::new();
                if request.as_reader().read_to_string(&mut body).is_err() {
                    let _ = request.respond(tiny_http::Response::empty(400));
                    return;
                }
                let parsed: Value = match serde_json::from_str(&body) {
                    Ok(value) => value,
                    Err(_) => {
                        let _ = request.respond(tiny_http::Response::empty(400));
                        return;
                    }
                };
                let reply = match &parsed {
                    Value::Array(items) => {
                        let replies: Vec<Value> = items
                            .iter()
                            .filter_map(|item| handle_rpc(&app, &bridge, item))
                            .collect();
                        if replies.is_empty() { None } else { Some(Value::Array(replies)) }
                    }
                    single => handle_rpc(&app, &bridge, single),
                };
                let response = match reply {
                    Some(value) => tiny_http::Response::from_string(value.to_string())
                        .with_header(
                            tiny_http::Header::from_bytes("Content-Type", "application/json")
                                .unwrap(),
                        )
                        .boxed(),
                    None => tiny_http::Response::empty(202).boxed(),
                };
                let _ = request.respond(response);
            });
        }
    });
    bridge
}

pub fn new_state(bridge: Arc<McpBridge>) -> CodexState {
    CodexState { bridge, runs: Mutex::new(HashMap::new()) }
}

// ------------------------------------------------------------------ commands

fn run_capture(args: &[&str]) -> Result<(bool, String), String> {
    let output = codex_command(args)
        .stdin(Stdio::null())
        .output()
        .map_err(|error| error.to_string())?;
    let mut text = String::from_utf8_lossy(&output.stdout).to_string();
    text.push_str(&String::from_utf8_lossy(&output.stderr));
    Ok((output.status.success(), text))
}

#[tauri::command]
pub async fn codex_status() -> Value {
    tauri::async_runtime::spawn_blocking(|| {
        let version = run_capture(&["--version"]);
        let Ok((true, version)) = version else {
            return json!({ "installed": false, "loggedIn": false, "detail": "" });
        };
        let (_, login) = run_capture(&["login", "status"]).unwrap_or((false, String::new()));
        let logged_in = login.to_lowercase().contains("logged in");
        json!({
            "installed": true,
            "version": version.trim(),
            "loggedIn": logged_in,
            "detail": login.trim(),
        })
    })
    .await
    .unwrap_or_else(|_| json!({ "installed": false, "loggedIn": false }))
}

#[tauri::command]
pub async fn codex_install() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        let mut command = {
            let mut command = Command::new("cmd");
            command.args(["/C", "npm", "install", "-g", "@openai/codex@latest"]);
            command.creation_flags(CREATE_NO_WINDOW);
            command
        };
        #[cfg(not(windows))]
        let mut command = {
            let mut command = Command::new("npm");
            command.args(["install", "-g", "@openai/codex@latest"]);
            command
        };
        let output = command.stdin(Stdio::null()).output().map_err(|error| {
            format!("No se encontró npm ({error}). Instala Node.js desde nodejs.org y vuelve a intentarlo.")
        })?;
        let text = format!(
            "{}{}",
            String::from_utf8_lossy(&output.stdout),
            String::from_utf8_lossy(&output.stderr)
        );
        if output.status.success() { Ok(text) } else { Err(text) }
    })
    .await
    .map_err(|error| error.to_string())?
}

/// Latest Codex CLI version published on npm, if it can be fetched.
#[tauri::command]
pub async fn codex_latest_version() -> Option<String> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        let mut command = {
            let mut command = Command::new("cmd");
            command.args(["/C", "npm", "view", "@openai/codex", "version"]);
            command.creation_flags(CREATE_NO_WINDOW);
            command
        };
        #[cfg(not(windows))]
        let mut command = {
            let mut command = Command::new("npm");
            command.args(["view", "@openai/codex", "version"]);
            command
        };
        let output = command.stdin(Stdio::null()).output().ok()?;
        let version = String::from_utf8_lossy(&output.stdout).trim().to_string();
        (output.status.success() && !version.is_empty()).then_some(version)
    })
    .await
    .ok()
    .flatten()
}

#[tauri::command]
pub async fn codex_login() -> Result<String, String> {
    // Opens the browser for the ChatGPT sign-in and waits until it finishes.
    tauri::async_runtime::spawn_blocking(|| {
        let (ok, text) = run_capture(&["login"])?;
        if ok { Ok(text) } else { Err(text) }
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn codex_logout() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let (_, text) = run_capture(&["logout"])?;
        Ok(text)
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn codex_models() -> Result<Value, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let output = codex_command(&["debug", "models"])
            .stdin(Stdio::null())
            .output()
            .map_err(|error| error.to_string())?;
        serde_json::from_slice::<Value>(&output.stdout).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub fn mcp_register_tools(state: State<'_, CodexState>, tools: Value) {
    *state.bridge.tools.lock().unwrap() = tools;
}

#[tauri::command]
pub fn mcp_respond(state: State<'_, CodexState>, call_id: String, result: Value) {
    if let Some(sender) = state.bridge.pending.lock().unwrap().remove(&call_id) {
        let _ = sender.send(result);
    }
}

#[tauri::command]
pub fn codex_workspace(app: AppHandle) -> String {
    workspace_dir(&app).to_string_lossy().to_string()
}

fn inside_workspace(app: &AppHandle, path: &str) -> Result<PathBuf, String> {
    let root = workspace_dir(app)
        .canonicalize()
        .map_err(|error| error.to_string())?;
    let candidate = Path::new(path);
    let full = if candidate.is_absolute() { candidate.to_path_buf() } else { root.join(candidate) };
    let full = full.canonicalize().map_err(|_| format!("No existe el archivo: {path}"))?;
    if !full.starts_with(&root) {
        return Err("Solo se pueden importar archivos de la carpeta de trabajo de Codex.".into());
    }
    Ok(full)
}

#[tauri::command]
pub fn read_workspace_file(app: AppHandle, path: String) -> Result<tauri::ipc::Response, String> {
    let full = inside_workspace(&app, &path)?;
    let bytes = std::fs::read(&full).map_err(|error| error.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}

#[tauri::command]
pub fn write_workspace_file(app: AppHandle, name: String, data: Vec<u8>) -> Result<String, String> {
    let safe: String = name
        .chars()
        .map(|c| if c.is_alphanumeric() || matches!(c, '.' | '-' | '_' | ' ') { c } else { '_' })
        .collect();
    let dir = workspace_dir(&app).join("adjuntos");
    std::fs::create_dir_all(&dir).map_err(|error| error.to_string())?;
    let path = dir.join(if safe.is_empty() { "archivo".into() } else { safe });
    std::fs::write(&path, data).map_err(|error| error.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub fn open_workspace(app: AppHandle) {
    let dir = workspace_dir(&app);
    #[cfg(windows)]
    let _ = Command::new("explorer").arg(dir).spawn();
    #[cfg(target_os = "macos")]
    let _ = Command::new("open").arg(dir).spawn();
    #[cfg(all(unix, not(target_os = "macos")))]
    let _ = Command::new("xdg-open").arg(dir).spawn();
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunRequest {
    run_id: String,
    prompt: String,
    thread_id: Option<String>,
    model: Option<String>,
    effort: Option<String>,
    #[serde(default)]
    images: Vec<String>,
}

fn quote_toml(value: &str) -> String {
    format!("\"{}\"", value.replace('\\', "\\\\").replace('"', "\\\""))
}

#[tauri::command]
pub fn codex_run(app: AppHandle, state: State<'_, CodexState>, request: RunRequest) -> Result<(), String> {
    let workspace = workspace_dir(&app);
    let bridge = &state.bridge;
    let mut args: Vec<String> = vec!["exec".into()];
    if let Some(thread) = request.thread_id.as_ref().filter(|t| !t.is_empty()) {
        args.push("resume".into());
        args.push(thread.clone());
    }
    args.extend([
        "--json".into(),
        "--skip-git-repo-check".into(),
        "-c".into(),
        format!("mcp_servers.opencut.url={}", quote_toml(&format!("http://127.0.0.1:{}/mcp", bridge.port))),
        "-c".into(),
        "mcp_servers.opencut.bearer_token_env_var=\"OPENCUT_MCP_TOKEN\"".into(),
        "-c".into(),
        "mcp_servers.opencut.tool_timeout_sec=600".into(),
        // The editor's own tools are local and undoable; there is no one to
        // answer an approval prompt in `codex exec`, so pre-approve them.
        "-c".into(),
        "mcp_servers.opencut.default_tools_approval_mode=\"approve\"".into(),
        "-c".into(),
        "mcp_servers.opencut.startup_timeout_sec=30".into(),
        "-c".into(),
        "sandbox_mode=\"workspace-write\"".into(),
        "-c".into(),
        "sandbox_workspace_write.network_access=true".into(),
        "-c".into(),
        "approval_policy=\"never\"".into(),
    ]);
    if let Some(model) = request.model.as_ref().filter(|m| !m.is_empty()) {
        args.push("-m".into());
        args.push(model.clone());
    }
    if let Some(effort) = request.effort.as_ref().filter(|e| !e.is_empty()) {
        args.push("-c".into());
        args.push(format!("model_reasoning_effort={}", quote_toml(effort)));
    }
    for image in &request.images {
        args.push("-i".into());
        args.push(image.clone());
    }
    args.push("-".into());

    let arg_refs: Vec<&str> = args.iter().map(String::as_str).collect();
    let mut child: Child = codex_command(&arg_refs)
        .current_dir(&workspace)
        .env("OPENCUT_MCP_TOKEN", &bridge.token)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("No se pudo iniciar Codex: {error}"))?;

    if let Some(mut stdin) = child.stdin.take() {
        let prompt = request.prompt.clone();
        std::thread::spawn(move || {
            let _ = stdin.write_all(prompt.as_bytes());
        });
    }

    let run_id = request.run_id.clone();
    state.runs.lock().unwrap().insert(run_id.clone(), child.id());

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();
    let stderr_tail = Arc::new(Mutex::new(String::new()));
    if let Some(stderr) = stderr {
        let tail = stderr_tail.clone();
        std::thread::spawn(move || {
            for line in BufReader::new(stderr).lines().map_while(Result::ok) {
                let mut tail = tail.lock().unwrap();
                tail.push_str(&line);
                tail.push('\n');
                if tail.len() > 4000 {
                    let cut = tail.len() - 4000;
                    tail.drain(..cut);
                }
            }
        });
    }

    let app_for_thread = app.clone();
    std::thread::spawn(move || {
        if let Some(stdout) = stdout {
            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                let event = serde_json::from_str::<Value>(&line).unwrap_or(json!({ "type": "raw", "text": line }));
                let _ = app_for_thread.emit("codex-event", json!({ "runId": run_id, "event": event }));
            }
        }
        let code = child.wait().ok().and_then(|status| status.code());
        let tail = stderr_tail.lock().unwrap().clone();
        let _ = app_for_thread.emit(
            "codex-exit",
            json!({ "runId": run_id, "code": code, "stderr": tail }),
        );
        if let Some(state) = app_for_thread.try_state::<CodexState>() {
            state.runs.lock().unwrap().remove(&run_id);
        }
    });
    Ok(())
}

#[tauri::command]
pub fn codex_cancel(state: State<'_, CodexState>, run_id: String) {
    if let Some(pid) = state.runs.lock().unwrap().remove(&run_id) {
        #[cfg(windows)]
        {
            let _ = Command::new("taskkill")
                .args(["/T", "/F", "/PID", &pid.to_string()])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        }
        #[cfg(not(windows))]
        {
            let _ = Command::new("kill").arg(pid.to_string()).output();
        }
    }
}
