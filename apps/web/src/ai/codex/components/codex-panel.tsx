"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
	AiBrain01Icon,
	ArrowUp02Icon,
	Attachment01Icon,
	Cancel01Icon,
	CommandLineIcon,
	Add01Icon,
	StopIcon,
	Wrench01Icon,
	Folder01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { ReactMarkdownWrapper } from "@/components/ui/react-markdown-wrapper";
import { cn } from "@/utils/ui";
import { useCodexChat, type ChatItem } from "../store";
import { cancelCodex, sendCodexMessage } from "../runtime";
import { EFFORT_LABELS, useCodexConnection } from "../use-codex-connection";
import { CodexConnectionCard } from "./codex-connection-card";
import { CodexUpdateBanner } from "./codex-update-banner";
import { codexApi } from "../bridge";

const TOOL_LABELS: Record<string, string> = {
	get_project: "Revisando el proyecto",
	list_catalog: "Consultando el catálogo",
	import_file: "Importando archivo",
	add_media_to_timeline: "Añadiendo a la línea de tiempo",
	add_text: "Añadiendo texto",
	update_element: "Editando clip",
	delete_elements: "Borrando clips",
	split: "Cortando",
	apply_effect: "Aplicando efecto",
	remove_effect: "Quitando efecto",
	add_effect_layer: "Añadiendo capa de efecto",
	set_transition: "Poniendo transición",
	set_animation: "Animando",
	set_voice: "Ajustando la voz",
	set_speed: "Cambiando velocidad",
	remove_background: "Quitando fondo",
	text_to_speech: "Generando voz",
	transcribe_audio: "Transcribiendo audio",
	capture_frame: "Mirando el vídeo",
	seek: "Moviendo el cabezal",
	undo: "Deshaciendo",
	redo: "Rehaciendo",
};

const SUGGESTIONS = [
	"Busca 3 memes de gatos sorprendidos y ponlos en mi proyecto",
	"Añade subtítulos con estilo llamativo a todo el vídeo",
	"Corta los silencios y pon transiciones suaves entre clips",
	"Haz una intro con un título animado de 3 segundos",
];

export function CodexPanel() {
	const { open, setOpen, items, runId, model, effort, setModel, setEffort, reset } = useCodexChat();
	const { desktop, status, models } = useCodexConnection();
	const [text, setText] = useState("");
	const [files, setFiles] = useState<File[]>([]);
	const scrollRef = useRef<HTMLDivElement>(null);
	const fileInput = useRef<HTMLInputElement>(null);
	const running = runId !== null;

	useEffect(() => {
		const element = scrollRef.current;
		if (element) element.scrollTop = element.scrollHeight;
	}, [items, running]);

	if (!open) return null;

	const ready = desktop && status?.installed && status.loggedIn;
	const currentModel = models.find((entry) => entry.slug === model);
	const efforts = currentModel?.supported_reasoning_levels?.map((level) => level.effort) ?? [
		"low",
		"medium",
		"high",
	];

	const submit = () => {
		if (!text.trim() || running) return;
		void sendCodexMessage({ text, files });
		setText("");
		setFiles([]);
	};

	return (
		<aside className="bg-panel ml-1 mr-3 flex h-full w-[360px] shrink-0 flex-col overflow-hidden rounded-lg border">
			<header className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
				<HugeiconsIcon icon={AiBrain01Icon} className="size-4" />
				<span className="flex-1 text-sm font-semibold">Codex</span>
				{ready && (
					<>
						<Button
							size="icon"
							variant="ghost"
							title="Carpeta de trabajo"
							onClick={() => codexApi.openWorkspace()}
						>
							<HugeiconsIcon icon={Folder01Icon} className="size-4" />
						</Button>
						<Button
							size="icon"
							variant="ghost"
							title="Nueva conversación"
							disabled={running}
							onClick={reset}
						>
							<HugeiconsIcon icon={Add01Icon} className="size-4" />
						</Button>
					</>
				)}
				<Button size="icon" variant="ghost" title="Cerrar" onClick={() => setOpen(false)}>
					<HugeiconsIcon icon={Cancel01Icon} className="size-4" />
				</Button>
			</header>

			{!ready ? (
				<div className="p-3">
					<CodexConnectionCard />
				</div>
			) : (
				<>
					<div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
						<CodexUpdateBanner />
						{items.length === 0 && (
							<div className="flex flex-col gap-2 pt-6">
								<p className="text-muted-foreground mb-1 text-center text-xs">
									Pídele a Codex que edite tu vídeo, busque recursos en internet o imite un vídeo
									de ejemplo.
								</p>
								{SUGGESTIONS.map((suggestion) => (
									<button
										key={suggestion}
										type="button"
										onClick={() => setText(suggestion)}
										className="hover:bg-accent rounded-md border px-3 py-2 text-left text-xs transition-colors"
									>
										{suggestion}
									</button>
								))}
							</div>
						)}
						{items.map((item) => (
							<ChatRow key={item.id} item={item} />
						))}
						{running && (
							<div className="text-muted-foreground flex items-center gap-2 text-xs">
								<Spinner className="size-3.5" /> Codex está trabajando…
							</div>
						)}
					</div>

					<div className="shrink-0 border-t p-2.5">
						{files.length > 0 && (
							<div className="mb-2 flex flex-wrap gap-1">
								{files.map((file, index) => (
									<span
										key={`${file.name}-${index}`}
										className="bg-accent flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px]"
									>
										{file.name}
										<button
											type="button"
											onClick={() => setFiles(files.filter((_, i) => i !== index))}
											aria-label="Quitar"
										>
											<HugeiconsIcon icon={Cancel01Icon} className="size-3" />
										</button>
									</span>
								))}
							</div>
						)}
						<div className="bg-background focus-within:ring-ring/40 rounded-lg border focus-within:ring-2">
							<textarea
								value={text}
								onChange={(event) => setText(event.target.value)}
								onKeyDown={(event) => {
									if (event.key === "Enter" && !event.shiftKey) {
										event.preventDefault();
										submit();
									}
									event.stopPropagation();
								}}
								rows={3}
								placeholder="Escribe qué quieres hacer…"
								className="placeholder:text-muted-foreground block w-full resize-none bg-transparent px-3 pt-2.5 text-sm outline-none"
							/>
							<div className="flex items-center gap-1 px-1.5 pb-1.5">
								<input
									ref={fileInput}
									type="file"
									multiple
									accept="image/*,video/*,audio/*"
									className="hidden"
									onChange={(event) => {
										setFiles([...files, ...Array.from(event.target.files ?? [])]);
										event.target.value = "";
									}}
								/>
								<Button
									size="icon"
									variant="ghost"
									title="Adjuntar imagen, vídeo o audio"
									onClick={() => fileInput.current?.click()}
								>
									<HugeiconsIcon icon={Attachment01Icon} className="size-4" />
								</Button>
								<Select
									value={model}
									onValueChange={(value) => {
										setModel(value);
										const next = models.find((entry) => entry.slug === value);
										const levels = next?.supported_reasoning_levels?.map((level) => level.effort);
										if (levels && !levels.includes(effort)) {
											setEffort(next?.default_reasoning_level ?? levels[0] ?? "medium");
										}
									}}
								>
									<SelectTrigger className="h-7 w-auto max-w-[130px] gap-1 border-none bg-transparent px-1.5 text-[11px] shadow-none">
										<SelectValue placeholder="Modelo" />
									</SelectTrigger>
									<SelectContent>
										{models.map((entry) => (
											<SelectItem key={entry.slug} value={entry.slug} className="text-xs">
												{entry.display_name ?? entry.slug}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<Select value={effort} onValueChange={setEffort}>
									<SelectTrigger className="h-7 w-auto gap-1 border-none bg-transparent px-1.5 text-[11px] shadow-none">
										<SelectValue placeholder="Esfuerzo" />
									</SelectTrigger>
									<SelectContent>
										{efforts.map((level) => (
											<SelectItem key={level} value={level} className="text-xs">
												{EFFORT_LABELS[level] ?? level}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<div className="flex-1" />
								{running ? (
									<Button size="icon" variant="secondary" title="Detener" onClick={cancelCodex}>
										<HugeiconsIcon icon={StopIcon} className="size-4" />
									</Button>
								) : (
									<Button size="icon" title="Enviar" disabled={!text.trim()} onClick={submit}>
										<HugeiconsIcon icon={ArrowUp02Icon} className="size-4" />
									</Button>
								)}
							</div>
						</div>
					</div>
				</>
			)}
		</aside>
	);
}

function ChatRow({ item }: { item: ChatItem }) {
	const [expanded, setExpanded] = useState(false);
	switch (item.kind) {
		case "user":
			return (
				<div className="bg-foreground text-background ml-8 self-end rounded-2xl rounded-br-sm px-3 py-2 text-sm whitespace-pre-wrap">
					{item.text}
					{item.attachments.length > 0 && (
						<div className="mt-1 text-[11px] opacity-70">📎 {item.attachments.join(", ")}</div>
					)}
				</div>
			);
		case "assistant":
			return (
				<div className="prose-sm mr-4 text-sm leading-relaxed [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-4">
					<ReactMarkdownWrapper>{item.text}</ReactMarkdownWrapper>
				</div>
			);
		case "reasoning":
			return (
				<button
					type="button"
					onClick={() => setExpanded(!expanded)}
					className="text-muted-foreground text-left text-[11px] italic"
				>
					{expanded ? item.text : `💭 ${item.text.replace(/\*\*/g, "").split("\n")[0].slice(0, 70)}…`}
				</button>
			);
		case "tool": {
			const label = TOOL_LABELS[item.tool] ?? item.tool;
			const failed = item.status === "failed" || Boolean(item.error);
			return (
				<div
					className={cn(
						"flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs",
						failed ? "border-destructive/40 text-destructive" : "text-muted-foreground",
					)}
				>
					{item.status === "in_progress" ? (
						<Spinner className="size-3" />
					) : (
						<HugeiconsIcon icon={Wrench01Icon} className="size-3.5" />
					)}
					<span className="truncate">{label}</span>
					{failed && item.error && <span className="truncate">· {item.error}</span>}
				</div>
			);
		}
		case "command":
			return (
				<div className="rounded-md border text-xs">
					<button
						type="button"
						onClick={() => setExpanded(!expanded)}
						className="text-muted-foreground flex w-full items-center gap-2 px-2.5 py-1.5 text-left"
					>
						{item.status === "in_progress" ? (
							<Spinner className="size-3" />
						) : (
							<HugeiconsIcon icon={CommandLineIcon} className="size-3.5 shrink-0" />
						)}
						<span className="truncate font-mono text-[11px]">{shortCommand(item.command)}</span>
					</button>
					{expanded && (
						<pre className="bg-accent/50 max-h-48 overflow-auto border-t px-2.5 py-1.5 font-mono text-[10px] whitespace-pre-wrap">
							{item.command}
							{item.output ? `\n\n${item.output.slice(-3000)}` : ""}
						</pre>
					)}
				</div>
			);
		case "search":
			return <div className="text-muted-foreground text-xs">🔎 Buscando en la web: {item.query}</div>;
		case "files":
			return (
				<div className="text-muted-foreground text-xs">
					📄 Archivos: {item.paths.map((path) => path.split(/[\\/]/).pop()).join(", ")}
				</div>
			);
		case "error":
			return (
				<div className="border-destructive/40 text-destructive rounded-md border px-2.5 py-1.5 text-xs">
					{item.text}
				</div>
			);
	}
}

function shortCommand(command: string) {
	// Codex wraps commands as `powershell.exe -Command "..."`; show the inner part.
	const match = command.match(/-Command\s+(['"])([\s\S]*)\1\s*$/);
	return (match ? match[2] : command).replace(/\s+/g, " ").slice(0, 120);
}
