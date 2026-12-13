"use client";

import { useEffect } from "react";
import { useEditor } from "@/editor/use-editor";
import { generateUUID } from "@/utils/id";
import { codexApi, isDesktopApp, listen } from "./bridge";
import { codexToolManifest, runCodexTool } from "./tools";
import { applyCodexEvent, useCodexChat } from "./store";

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|bmp)$/i;

/**
 * Wires the editor to the desktop app: publishes the tool list for the MCP
 * server, answers Codex's tool calls and feeds `codex exec` events into the
 * chat. Mounted once inside the editor.
 */
export function useCodexRuntime() {
	const editor = useEditor();

	useEffect(() => {
		if (process.env.NODE_ENV === "development") {
			(window as unknown as Record<string, unknown>).__opencutCodexTool = (name: string, args: Record<string, unknown>) =>
				runCodexTool(editor, name, args);
		}
		if (!isDesktopApp()) return;
		let disposed = false;
		const unlisteners: Array<() => void> = [];

		codexApi.registerTools(codexToolManifest()).catch(console.error);

		const track = (promise: Promise<() => void>) =>
			promise.then((unlisten) => {
				if (disposed) unlisten();
				else unlisteners.push(unlisten);
			});

		track(
			listen<{ callId: string; name: string; arguments: Record<string, unknown> }>(
				"opencut-mcp-call",
				async ({ callId, name, arguments: args }) => {
					const result = await runCodexTool(editor, name, args);
					await codexApi.respond(callId, result);
				},
			),
		);
		track(
			listen<{ runId: string; event: Record<string, unknown> }>("codex-event", ({ runId, event }) => {
				applyCodexEvent(runId, event);
			}),
		);
		track(
			listen<{ runId: string; code: number | null; stderr: string }>("codex-exit", ({ runId, code, stderr }) => {
				const chat = useCodexChat.getState();
				if (chat.runId !== runId) return;
				chat.setRunId(null);
				if (code !== 0 && code !== null) {
					const hasError = chat.items.some((item) => item.id.startsWith(runId) && item.kind === "error");
					const lastLine = stderr.trim().split("\n").filter(Boolean).pop();
					if (!hasError) {
						chat.upsert({
							id: `${runId}-exit`,
							kind: "error",
							text: lastLine ? `Codex se detuvo: ${lastLine}` : "Codex se detuvo.",
						});
					}
				}
			}),
		);

		return () => {
			disposed = true;
			for (const unlisten of unlisteners) unlisten();
		};
	}, [editor]);
}

export async function sendCodexMessage({ text, files }: { text: string; files: File[] }) {
	const chat = useCodexChat.getState();
	if (chat.runId) return;
	const runId = generateUUID();
	const saved: string[] = [];
	for (const file of files) {
		saved.push(await codexApi.writeFile(file.name, new Uint8Array(await file.arrayBuffer())));
	}
	const images = saved.filter((path) => IMAGE_EXT.test(path));
	let prompt = text.trim();
	if (saved.length) {
		prompt += `\n\nArchivos adjuntos (carpeta adjuntos/): ${saved
			.map((path) => path.split(/[\\/]/).pop())
			.join(", ")}`;
	}
	chat.upsert({
		id: `${runId}-user`,
		kind: "user",
		text: text.trim(),
		attachments: files.map((file) => file.name),
	});
	chat.setRunId(runId);
	try {
		await codexApi.run({
			runId,
			prompt,
			threadId: chat.threadId ?? undefined,
			model: chat.model || undefined,
			effort: chat.effort || undefined,
			images,
		});
	} catch (error) {
		chat.setRunId(null);
		chat.upsert({
			id: `${runId}-error`,
			kind: "error",
			text: error instanceof Error ? error.message : String(error),
		});
	}
}

export function cancelCodex() {
	const { runId, setRunId } = useCodexChat.getState();
	if (!runId) return;
	codexApi.cancel(runId).catch(console.error);
	setRunId(null);
}
