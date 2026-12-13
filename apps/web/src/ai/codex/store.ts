import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChatItem =
	| { id: string; kind: "user"; text: string; attachments: string[] }
	| { id: string; kind: "assistant"; text: string }
	| { id: string; kind: "reasoning"; text: string }
	| { id: string; kind: "command"; command: string; output: string; status: string; exitCode?: number | null }
	| { id: string; kind: "tool"; tool: string; status: string; error?: string }
	| { id: string; kind: "search"; query: string }
	| { id: string; kind: "files"; paths: string[] }
	| { id: string; kind: "error"; text: string };

interface CodexChatState {
	open: boolean;
	model: string;
	effort: string;
	threadId: string | null;
	runId: string | null;
	items: ChatItem[];
	usage: { input: number; output: number } | null;
	setOpen: (open: boolean) => void;
	toggle: () => void;
	setModel: (model: string) => void;
	setEffort: (effort: string) => void;
	setThreadId: (threadId: string | null) => void;
	setRunId: (runId: string | null) => void;
	upsert: (item: ChatItem) => void;
	setUsage: (usage: { input: number; output: number } | null) => void;
	reset: () => void;
}

export const useCodexChat = create<CodexChatState>()(
	persist(
		(set) => ({
			open: false,
			model: "",
			effort: "medium",
			threadId: null,
			runId: null,
			items: [],
			usage: null,
			setOpen: (open) => set({ open }),
			toggle: () => set((state) => ({ open: !state.open })),
			setModel: (model) => set({ model }),
			setEffort: (effort) => set({ effort }),
			setThreadId: (threadId) => set({ threadId }),
			setRunId: (runId) => set({ runId }),
			upsert: (item) =>
				set((state) => {
					const index = state.items.findIndex((existing) => existing.id === item.id);
					if (index === -1) return { items: [...state.items, item] };
					const items = state.items.slice();
					items[index] = item;
					return { items };
				}),
			setUsage: (usage) => set({ usage }),
			reset: () => set({ items: [], threadId: null, usage: null }),
		}),
		{
			name: "opencut-codex-chat",
			partialize: (state) => ({
				open: state.open,
				model: state.model,
				effort: state.effort,
				threadId: state.threadId,
				items: state.items.slice(-200),
			}),
		},
	),
);

/** Turns one `codex exec --json` event into chat state changes. */
export function applyCodexEvent(runId: string, event: Record<string, unknown>) {
	const chat = useCodexChat.getState();
	const type = String(event.type ?? "");
	if (type === "thread.started" && typeof event.thread_id === "string") {
		chat.setThreadId(event.thread_id);
		return;
	}
	if (type === "turn.completed") {
		const usage = event.usage as { input_tokens?: number; output_tokens?: number } | undefined;
		if (usage) chat.setUsage({ input: usage.input_tokens ?? 0, output: usage.output_tokens ?? 0 });
		return;
	}
	if (type === "turn.failed" || type === "error") {
		const message =
			(event.error as { message?: string } | undefined)?.message ??
			(typeof event.message === "string" ? event.message : "Error de Codex");
		// Codex reports MCP reconnects as transient errors; don't spam the chat.
		if (/reconnecting/i.test(message)) return;
		chat.upsert({ id: `${runId}-error-${chat.items.length}`, kind: "error", text: friendlyError(message) });
		return;
	}
	if (!type.startsWith("item.")) return;
	const item = event.item as Record<string, unknown> | undefined;
	if (!item) return;
	const id = `${runId}-${String(item.id ?? Math.random())}`;
	switch (item.type) {
		case "agent_message":
			chat.upsert({ id, kind: "assistant", text: String(item.text ?? "") });
			break;
		case "reasoning":
			if (item.text) chat.upsert({ id, kind: "reasoning", text: String(item.text) });
			break;
		case "command_execution":
			chat.upsert({
				id,
				kind: "command",
				command: String(item.command ?? ""),
				output: String(item.aggregated_output ?? ""),
				status: String(item.status ?? ""),
				exitCode: (item.exit_code as number | null | undefined) ?? null,
			});
			break;
		case "mcp_tool_call":
			chat.upsert({
				id,
				kind: "tool",
				tool: String(item.tool ?? ""),
				status: String(item.status ?? ""),
				error: (item.error as { message?: string } | undefined)?.message,
			});
			break;
		case "web_search":
			chat.upsert({ id, kind: "search", query: String(item.query ?? "") });
			break;
		case "file_change": {
			const changes = (item.changes as Array<{ path?: string }> | undefined) ?? [];
			chat.upsert({ id, kind: "files", paths: changes.map((change) => String(change.path ?? "")) });
			break;
		}
		case "error":
			chat.upsert({ id, kind: "error", text: friendlyError(String(item.message ?? "")) });
			break;
	}
}

export function friendlyError(message: string): string {
	if (/model_not_found|does not exist|not supported when using codex with a chatgpt/i.test(message)) {
		return "Ese modelo no está disponible con tu cuenta. Elige otro en el selector de modelo.";
	}
	if (/usage limit|rate limit|429/i.test(message)) {
		return "Alcanzaste el límite de uso de tu plan de ChatGPT. Espera un poco o cambia a un modelo más ligero.";
	}
	if (/not logged in|unauthorized|401|login/i.test(message)) {
		return "Codex no tiene la sesión iniciada. Ve a Ajustes → Conexiones e inicia sesión.";
	}
	return message;
}
