/**
 * Thin wrapper over the desktop app's IPC (window.__TAURI__, exposed with
 * withGlobalTauri). In the browser build these are unavailable and the
 * Codex features show a "desktop only" notice instead.
 */
type Unlisten = () => void;

interface TauriGlobal {
	core: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> };
	event: {
		listen: <T>(event: string, handler: (event: { payload: T }) => void) => Promise<Unlisten>;
	};
}

function tauri(): TauriGlobal | null {
	if (typeof window === "undefined") return null;
	return ((window as unknown as { __TAURI__?: TauriGlobal }).__TAURI__ ?? null);
}

export function isDesktopApp(): boolean {
	return tauri() !== null;
}

export function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
	const api = tauri();
	if (!api) return Promise.reject(new Error("Disponible solo en la app de escritorio"));
	return api.core.invoke<T>(cmd, args);
}

export async function listen<T>(event: string, handler: (payload: T) => void): Promise<Unlisten> {
	const api = tauri();
	if (!api) return () => undefined;
	return api.event.listen<T>(event, (e) => handler(e.payload));
}

export interface CodexStatus {
	installed: boolean;
	loggedIn: boolean;
	version?: string;
	detail?: string;
}

export interface CodexModel {
	slug: string;
	display_name?: string;
	description?: string;
	visibility?: string;
	default_reasoning_level?: string;
	supported_reasoning_levels?: Array<{ effort: string; description?: string }>;
	input_modalities?: string[];
}

export const codexApi = {
	status: () => invoke<CodexStatus>("codex_status"),
	install: () => invoke<string>("codex_install"),
	latestVersion: () => invoke<string | null>("codex_latest_version"),
	login: () => invoke<string>("codex_login"),
	logout: () => invoke<string>("codex_logout"),
	models: async (): Promise<CodexModel[]> => {
		const raw = await invoke<{ models?: CodexModel[] }>("codex_models");
		return (raw.models ?? []).filter((model) => model.visibility === "list");
	},
	run: (request: {
		runId: string;
		prompt: string;
		threadId?: string;
		model?: string;
		effort?: string;
		images?: string[];
	}) => invoke<void>("codex_run", { request }),
	cancel: (runId: string) => invoke<void>("codex_cancel", { runId }),
	workspace: () => invoke<string>("codex_workspace"),
	openWorkspace: () => invoke<void>("open_workspace"),
	registerTools: (tools: unknown) => invoke<void>("mcp_register_tools", { tools }),
	respond: (callId: string, result: unknown) => invoke<void>("mcp_respond", { callId, result }),
	readFile: async (path: string): Promise<ArrayBuffer> => {
		const data = await invoke<ArrayBuffer | number[]>("read_workspace_file", { path });
		return data instanceof ArrayBuffer ? data : new Uint8Array(data).buffer;
	},
	writeFile: (name: string, bytes: Uint8Array) =>
		invoke<string>("write_workspace_file", { name, data: Array.from(bytes) }),
};
