/**
 * Editor tools exposed to Codex through the desktop app's MCP server.
 * Every mutating tool goes through the editor's command system, so the user
 * can undo anything Codex does.
 */
import type { EditorCore } from "@/core";
import type {
	RetimeConfig,
	TimelineElement,
	TimelineTrack,
	VoiceEffectConfig,
} from "@/timeline";
import { effectsRegistry } from "@/effects";
import { clipAnimationsRegistry, transitionsRegistry } from "@/motion/definitions";
import type { ClipAnimationKind, ClipAnimations } from "@/motion/types";
import { VOICE_EFFECTS } from "@/voice/definitions";
import { SPEED_CURVE_PRESETS, buildConstantRetime } from "@/retime";
import { TEXT_STYLE_PRESETS } from "@/text/presets";
import { DEFAULTS } from "@/timeline/defaults";
import { buildEffectElement, buildElementFromMedia, buildTextElement } from "@/timeline/element-utils";
import { DEFAULT_NEW_ELEMENT_DURATION } from "@/timeline/creation";
import { mediaTimeFromSeconds, mediaTimeToSeconds, type MediaTime } from "@/wasm";
import { importFilesToTimeline } from "@/media/import-to-timeline";
import { TTS_VOICES, synthesizeSpeech } from "@/ai/text-to-speech";
import { loadFullFont } from "@/fonts/google-fonts";
import { SYSTEM_FONTS } from "@/fonts/system-fonts";
import { codexApi } from "./bridge";

type Args = Record<string, unknown>;

export interface ToolContent {
	content: Array<
		| { type: "text"; text: string }
		| { type: "image"; data: string; mimeType: string }
	>;
	isError?: boolean;
}

interface ToolDefinition {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
	run: (editor: EditorCore, args: Args) => Promise<ToolContent | unknown>;
}

// ------------------------------------------------------------------ helpers

const secondsToTime = (seconds: number): MediaTime =>
	mediaTimeFromSeconds({ seconds: Math.max(0, seconds) });
const timeToSeconds = (time: MediaTime): number =>
	Math.round(mediaTimeToSeconds({ time }) * 1000) / 1000;

function num(value: unknown): number | undefined {
	const n = typeof value === "string" ? Number(value) : value;
	return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

function str(value: unknown): string | undefined {
	return typeof value === "string" && value.length > 0 ? value : undefined;
}

function allTracks(editor: EditorCore): TimelineTrack[] {
	const tracks = editor.scenes.getActiveScene().tracks;
	return [...tracks.overlay, tracks.main, ...tracks.audio];
}

function findElement(editor: EditorCore, elementId: unknown) {
	const id = str(elementId);
	if (!id) throw new Error("Falta element_id");
	for (const track of allTracks(editor)) {
		const element = (track.elements as TimelineElement[]).find((e) => e.id === id);
		if (element) return { track, element };
	}
	throw new Error(`No existe el clip ${id}. Usa get_project para ver los ids.`);
}

function patchElement(editor: EditorCore, trackId: string, elementId: string, patch: Partial<TimelineElement>) {
	editor.timeline.updateElements({ updates: [{ trackId, elementId, patch }] });
}

function summarizeElement(element: TimelineElement) {
	const params = element.params as Record<string, unknown>;
	const base: Record<string, unknown> = {
		id: element.id,
		type: element.type,
		name: element.name,
		start: timeToSeconds(element.startTime),
		end: timeToSeconds((element.startTime + element.duration) as MediaTime),
		duration: timeToSeconds(element.duration),
	};
	if ("mediaId" in element) base.mediaId = element.mediaId;
	if (element.trimStart) base.trimStart = timeToSeconds(element.trimStart);
	if (element.trimEnd) base.trimEnd = timeToSeconds(element.trimEnd);
	if (element.type === "text") {
		base.text = params.content;
		base.font = params.fontFamily;
		base.color = params.color;
	}
	const extra = element as Partial<{
		effects: Array<{ id: string; type: string; enabled: boolean }>;
		clipAnimations: ClipAnimations;
		transitionIn: { type: string; duration: number };
		retime: RetimeConfig;
		voiceEffect: VoiceEffectConfig;
		denoise: boolean;
		removeBackground: boolean;
		hidden: boolean;
	}>;
	if (extra.effects?.length) base.effects = extra.effects.map((e) => ({ id: e.id, type: e.type, enabled: e.enabled }));
	if (extra.clipAnimations && Object.keys(extra.clipAnimations).length) base.animations = extra.clipAnimations;
	if (extra.transitionIn) base.transitionIn = extra.transitionIn;
	if (extra.retime) {
		base.speed = extra.retime.curve
			? { curve: extra.retime.curve.preset ?? "custom" }
			: { rate: extra.retime.rate };
	}
	if (extra.voiceEffect) base.voice = extra.voiceEffect;
	if (extra.denoise) base.denoise = true;
	if (extra.removeBackground) base.removeBackground = true;
	if (extra.hidden) base.hidden = true;
	const transform = Object.fromEntries(
		Object.entries(params).filter(([key]) => key.startsWith("transform.") || key === "opacity" || key === "volume"),
	);
	if (Object.keys(transform).length) base.params = transform;
	return base;
}

const text = (value: unknown): ToolContent => ({
	content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 1) }],
});

async function blobToBase64(blob: Blob): Promise<string> {
	const buffer = new Uint8Array(await blob.arrayBuffer());
	let binary = "";
	for (let i = 0; i < buffer.length; i += 0x8000) {
		binary += String.fromCharCode(...buffer.subarray(i, i + 0x8000));
	}
	return btoa(binary);
}

async function shrinkImage(blob: Blob, maxWidth = 768): Promise<Blob> {
	const bitmap = await createImageBitmap(blob);
	const scale = Math.min(1, maxWidth / bitmap.width);
	const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
	canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	return canvas.convertToBlob({ type: "image/jpeg", quality: 0.82 });
}

const MIME_BY_EXT: Record<string, string> = {
	jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp",
	bmp: "image/bmp", svg: "image/svg+xml", mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm",
	mkv: "video/x-matroska", avi: "video/x-msvideo", m4v: "video/mp4", mp3: "audio/mpeg", wav: "audio/wav",
	ogg: "audio/ogg", m4a: "audio/mp4", aac: "audio/aac", flac: "audio/flac", opus: "audio/ogg",
};

// -------------------------------------------------------------------- tools

const PARAM_HELP =
	"Claves comunes: transform.positionX, transform.positionY (píxeles desde el centro), transform.scaleX, transform.scaleY (1 = 100%), transform.rotate (grados), opacity (0-1), volume (dB, 0 = original), muted. Texto: content, fontFamily (cualquier fuente de Google Fonts), fontSize, color (#rrggbb), fontWeight (normal|bold), fontStyle, textAlign, letterSpacing, lineHeight, stroke.width (0-40), stroke.color, shadow.enabled, shadow.color, shadow.blur, shadow.offsetX, shadow.offsetY, gradient.enabled, gradient.color, background.enabled, background.color, background.cornerRadius.";

export const CODEX_TOOLS: ToolDefinition[] = [
	{
		name: "get_project",
		description:
			"Devuelve el estado del proyecto abierto: tamaño del lienzo, fps, duración, posición del cabezal, clips seleccionados, pistas con sus clips (ids, tiempos en segundos, efectos, animaciones…) y recursos importados.",
		inputSchema: { type: "object", properties: {} },
		run: async (editor) => {
			const project = editor.project.getActive();
			const tracks = allTracks(editor).map((track) => ({
				id: track.id,
				type: track.type,
				name: track.name,
				elements: (track.elements as TimelineElement[]).map(summarizeElement),
			}));
			return text({
				name: project?.metadata.name,
				canvas: project?.settings.canvasSize,
				fps: project?.settings.fps,
				duration: timeToSeconds(editor.timeline.getTotalDuration()),
				playhead: timeToSeconds(editor.playback.getCurrentTime()),
				selected: editor.selection.getSelectedElements().map((ref) => ref.elementId),
				tracks,
				media: editor.media.getAssets().map((asset) => ({
					id: asset.id,
					name: asset.name,
					type: asset.type,
					duration: asset.duration,
					width: asset.width,
					height: asset.height,
				})),
			});
		},
	},
	{
		name: "list_catalog",
		description:
			"Lista los ids disponibles de una categoría: effects, filters, adjust, transitions, animations, voices, speed_curves, text_styles, tts_voices.",
		inputSchema: {
			type: "object",
			properties: {
				kind: {
					type: "string",
					enum: ["effects", "filters", "adjust", "transitions", "animations", "voices", "speed_curves", "text_styles", "tts_voices"],
				},
			},
			required: ["kind"],
		},
		run: async (_editor, args) => {
			const kind = str(args.kind);
			const byCategory = (category: string) =>
				effectsRegistry
					.getAll()
					.filter((d) => (d.category ?? "effect") === category)
					.map((d) => ({ id: d.type, name: d.name, group: d.group }));
			switch (kind) {
				case "effects": return text(byCategory("effect"));
				case "filters": return text(byCategory("filter"));
				case "adjust": return text(byCategory("adjust"));
				case "transitions":
					return text(transitionsRegistry.getAll().map((d) => ({ id: d.type, name: d.name, group: d.group, defaultDuration: d.defaultDuration })));
				case "animations":
					return text(clipAnimationsRegistry.getAll().map((d) => ({ id: d.type, name: d.name, kinds: d.kinds })));
				case "voices":
					return text(VOICE_EFFECTS.map((v) => ({ id: v.id, name: v.name, category: v.category })));
				case "speed_curves":
					return text(SPEED_CURVE_PRESETS.map((p) => ({ id: p.id, name: p.name })));
				case "text_styles":
					return text(TEXT_STYLE_PRESETS.map((p) => ({ id: p.id, name: p.name, group: p.group, font: p.params.fontFamily })));
				case "tts_voices":
					return text(TTS_VOICES);
				default:
					throw new Error("kind no válido");
			}
		},
	},
	{
		name: "import_file",
		description:
			"Importa un archivo (imagen, vídeo o audio) de la carpeta de trabajo de Codex al proyecto. Por defecto también lo coloca en la línea de tiempo.",
		inputSchema: {
			type: "object",
			properties: {
				path: { type: "string", description: "Ruta relativa a la carpeta de trabajo, p. ej. descargas/meme.jpg" },
				add_to_timeline: { type: "boolean", default: true },
				start_seconds: { type: "number", description: "Dónde colocarlo; por defecto en el cabezal" },
			},
			required: ["path"],
		},
		run: async (editor, args) => {
			const path = str(args.path);
			if (!path) throw new Error("Falta path");
			const bytes = await codexApi.readFile(path);
			const name = path.split(/[\\/]/).pop() ?? "archivo";
			const ext = name.split(".").pop()?.toLowerCase() ?? "";
			const file = new File([bytes], name, { type: MIME_BY_EXT[ext] ?? "application/octet-stream" });
			const start = num(args.start_seconds);
			const imported = await importFilesToTimeline({
				editor,
				files: [file],
				startTime: start !== undefined ? secondsToTime(start) : undefined,
				addToTimeline: args.add_to_timeline !== false,
			});
			if (imported.length === 0) throw new Error("Formato no compatible");
			return text({ imported });
		},
	},
	{
		name: "add_media_to_timeline",
		description: "Coloca en la línea de tiempo un recurso ya importado (media id de get_project).",
		inputSchema: {
			type: "object",
			properties: {
				media_id: { type: "string" },
				start_seconds: { type: "number" },
				duration_seconds: { type: "number", description: "Solo para imágenes" },
			},
			required: ["media_id"],
		},
		run: async (editor, args) => {
			const asset = editor.media.getAssets().find((a) => a.id === str(args.media_id));
			if (!asset) throw new Error("No existe ese media_id");
			const start = num(args.start_seconds);
			const duration =
				num(args.duration_seconds) !== undefined
					? secondsToTime(num(args.duration_seconds) as number)
					: asset.duration != null
						? mediaTimeFromSeconds({ seconds: asset.duration })
						: DEFAULT_NEW_ELEMENT_DURATION;
			const element = buildElementFromMedia({
				mediaId: asset.id,
				mediaType: asset.type,
				name: asset.name,
				duration,
				startTime: start !== undefined ? secondsToTime(start) : editor.playback.getCurrentTime(),
				buffer: asset.type === "audio" ? new AudioBuffer({ length: 1, sampleRate: 44100 }) : undefined,
			});
			editor.timeline.insertElement({
				element,
				placement: { mode: "auto", trackType: asset.type === "audio" ? "audio" : "video" },
			});
			return text("Añadido");
		},
	},
	{
		name: "add_text",
		description: `Añade un texto. Puedes partir de un estilo (list_catalog text_styles) y sobrescribir parámetros. ${PARAM_HELP}`,
		inputSchema: {
			type: "object",
			properties: {
				text: { type: "string" },
				start_seconds: { type: "number" },
				duration_seconds: { type: "number" },
				style_id: { type: "string" },
				params: { type: "object", additionalProperties: true },
			},
			required: ["text"],
		},
		run: async (editor, args) => {
			const preset = TEXT_STYLE_PRESETS.find((p) => p.id === str(args.style_id));
			const params = {
				...DEFAULTS.text.element.params,
				...(preset?.params ?? {}),
				...((args.params as Record<string, unknown>) ?? {}),
				content: String(args.text ?? ""),
			} as Record<string, unknown>;
			const family = String(params.fontFamily ?? "");
			if (family && !SYSTEM_FONTS.has(family)) await loadFullFont({ family }).catch(() => undefined);
			const start = num(args.start_seconds);
			const duration = num(args.duration_seconds);
			const element = buildTextElement({
				raw: {
					...DEFAULTS.text.element,
					name: String(args.text ?? "Texto").slice(0, 30),
					params: params as never,
					...(duration ? { duration: secondsToTime(duration) } : {}),
				},
				startTime: start !== undefined ? secondsToTime(start) : editor.playback.getCurrentTime(),
			});
			editor.timeline.insertElement({ element, placement: { mode: "auto" } });
			return text("Texto añadido");
		},
	},
	{
		name: "update_element",
		description: `Cambia un clip: parámetros, posición en el tiempo, duración, recorte, nombre u ocultar. ${PARAM_HELP}`,
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				params: { type: "object", additionalProperties: true },
				start_seconds: { type: "number" },
				duration_seconds: { type: "number" },
				trim_start_seconds: { type: "number" },
				trim_end_seconds: { type: "number" },
				name: { type: "string" },
				hidden: { type: "boolean" },
			},
			required: ["element_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			const patch: Record<string, unknown> = {};
			if (args.params && typeof args.params === "object") {
				const params = args.params as Record<string, unknown>;
				const family = str(params.fontFamily);
				if (family && !SYSTEM_FONTS.has(family)) await loadFullFont({ family }).catch(() => undefined);
				patch.params = { ...element.params, ...params };
			}
			if (num(args.start_seconds) !== undefined) patch.startTime = secondsToTime(num(args.start_seconds) as number);
			if (num(args.duration_seconds) !== undefined) patch.duration = secondsToTime(num(args.duration_seconds) as number);
			if (num(args.trim_start_seconds) !== undefined) patch.trimStart = secondsToTime(num(args.trim_start_seconds) as number);
			if (num(args.trim_end_seconds) !== undefined) patch.trimEnd = secondsToTime(num(args.trim_end_seconds) as number);
			if (str(args.name)) patch.name = args.name;
			if (typeof args.hidden === "boolean") patch.hidden = args.hidden;
			patchElement(editor, track.id, element.id, patch as Partial<TimelineElement>);
			return text("Actualizado");
		},
	},
	{
		name: "delete_elements",
		description: "Borra clips de la línea de tiempo.",
		inputSchema: {
			type: "object",
			properties: { element_ids: { type: "array", items: { type: "string" } } },
			required: ["element_ids"],
		},
		run: async (editor, args) => {
			const ids = Array.isArray(args.element_ids) ? args.element_ids : [];
			const refs = ids.map((id) => {
				const { track, element } = findElement(editor, id);
				return { trackId: track.id, elementId: element.id };
			});
			editor.timeline.deleteElements({ elements: refs });
			return text(`Borrados ${refs.length}`);
		},
	},
	{
		name: "split",
		description: "Corta clips en un segundo concreto. Sin element_ids corta todos los clips que pasan por ese momento.",
		inputSchema: {
			type: "object",
			properties: {
				seconds: { type: "number" },
				element_ids: { type: "array", items: { type: "string" } },
			},
			required: ["seconds"],
		},
		run: async (editor, args) => {
			const time = secondsToTime(num(args.seconds) ?? 0);
			let refs: { trackId: string; elementId: string }[];
			if (Array.isArray(args.element_ids) && args.element_ids.length) {
				refs = args.element_ids.map((id) => {
					const { track, element } = findElement(editor, id);
					return { trackId: track.id, elementId: element.id };
				});
			} else {
				refs = [];
				for (const track of allTracks(editor)) {
					for (const element of track.elements as TimelineElement[]) {
						if (element.startTime < time && element.startTime + element.duration > time) {
							refs.push({ trackId: track.id, elementId: element.id });
						}
					}
				}
			}
			const right = editor.timeline.splitElements({ elements: refs, splitTime: time });
			return text({ newRightSideIds: right.map((r) => r.elementId) });
		},
	},
	{
		name: "apply_effect",
		description: "Aplica un efecto, filtro o ajuste (ids de list_catalog effects/filters/adjust) a un clip visual.",
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				effect_id: { type: "string" },
				params: { type: "object", additionalProperties: true, description: "Opcional: valores de sus parámetros" },
			},
			required: ["element_id", "effect_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			const effectType = str(args.effect_id) ?? "";
			if (!effectsRegistry.has(effectType)) throw new Error("effect_id no existe; usa list_catalog");
			const effectId = editor.timeline.addClipEffect({ trackId: track.id, elementId: element.id, effectType });
			if (args.params && typeof args.params === "object") {
				editor.timeline.updateClipEffectParams({
					trackId: track.id,
					elementId: element.id,
					effectId,
					params: args.params as never,
				});
			}
			return text({ effectInstanceId: effectId });
		},
	},
	{
		name: "remove_effect",
		description: "Quita un efecto de un clip (effect instance id que aparece en get_project).",
		inputSchema: {
			type: "object",
			properties: { element_id: { type: "string" }, effect_instance_id: { type: "string" } },
			required: ["element_id", "effect_instance_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			editor.timeline.removeClipEffect({ trackId: track.id, elementId: element.id, effectId: String(args.effect_instance_id) });
			return text("Quitado");
		},
	},
	{
		name: "add_effect_layer",
		description: "Añade un efecto como capa en la línea de tiempo que afecta a todo lo que hay debajo durante un rango.",
		inputSchema: {
			type: "object",
			properties: {
				effect_id: { type: "string" },
				start_seconds: { type: "number" },
				duration_seconds: { type: "number" },
			},
			required: ["effect_id"],
		},
		run: async (editor, args) => {
			const effectType = str(args.effect_id) ?? "";
			if (!effectsRegistry.has(effectType)) throw new Error("effect_id no existe");
			const start = num(args.start_seconds);
			const element = buildEffectElement({
				effectType,
				startTime: start !== undefined ? secondsToTime(start) : editor.playback.getCurrentTime(),
			});
			const duration = num(args.duration_seconds);
			if (duration) (element as { duration: MediaTime }).duration = secondsToTime(duration);
			editor.timeline.insertElement({ element, placement: { mode: "auto" } });
			return text("Capa de efecto añadida");
		},
	},
	{
		name: "set_transition",
		description: "Pone (o quita con transition_id null) la transición de entrada de un clip, desde el clip anterior de la misma pista.",
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				transition_id: { type: ["string", "null"] },
				duration_seconds: { type: "number" },
			},
			required: ["element_id", "transition_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			const type = str(args.transition_id);
			if (!type) {
				patchElement(editor, track.id, element.id, { transitionIn: undefined } as never);
				return text("Transición quitada");
			}
			const definition = transitionsRegistry.tryGet(type);
			if (!definition) throw new Error("transition_id no existe");
			patchElement(editor, track.id, element.id, {
				transitionIn: { type, duration: num(args.duration_seconds) ?? definition.defaultDuration },
			} as never);
			return text("Transición aplicada");
		},
	},
	{
		name: "set_animation",
		description: "Pone o quita (animation_id null) una animación de entrada (in), salida (out) o en bucle (loop) en un clip visual.",
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				slot: { type: "string", enum: ["in", "out", "loop"] },
				animation_id: { type: ["string", "null"] },
				duration_seconds: { type: "number" },
			},
			required: ["element_id", "slot", "animation_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			const slot = str(args.slot) as ClipAnimationKind;
			const current = ((element as { clipAnimations?: ClipAnimations }).clipAnimations ?? {}) as ClipAnimations;
			const next: ClipAnimations = { ...current };
			const type = str(args.animation_id);
			if (!type) delete next[slot];
			else {
				const definition = clipAnimationsRegistry.tryGet(type);
				if (!definition) throw new Error("animation_id no existe");
				if (!definition.kinds.includes(slot)) throw new Error(`Esa animación no sirve para ${slot}`);
				next[slot] = { type, duration: num(args.duration_seconds) ?? (slot === "loop" ? 1 : 0.5) };
			}
			patchElement(editor, track.id, element.id, { clipAnimations: next } as never);
			return text("Animación actualizada");
		},
	},
	{
		name: "set_voice",
		description: "Modificador de voz y reducción de ruido para clips de audio o vídeo. voice_id null quita el efecto.",
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				voice_id: { type: ["string", "null"] },
				strength: { type: "number", description: "0-100, por defecto 100" },
				denoise: { type: "boolean" },
			},
			required: ["element_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			if (element.type !== "audio" && element.type !== "video") throw new Error("Solo clips de audio o vídeo");
			const patch: Record<string, unknown> = {};
			if ("voice_id" in args) {
				const id = str(args.voice_id);
				if (id && !VOICE_EFFECTS.some((v) => v.id === id)) throw new Error("voice_id no existe");
				patch.voiceEffect = id ? { id, strength: num(args.strength) ?? 100 } : undefined;
			}
			if (typeof args.denoise === "boolean") patch.denoise = args.denoise || undefined;
			patchElement(editor, track.id, element.id, patch as never);
			return text("Audio actualizado");
		},
	},
	{
		name: "set_speed",
		description: "Cambia la velocidad de un clip de vídeo o audio: rate constante (0.1-5) o una curva (curve_preset de list_catalog speed_curves).",
		inputSchema: {
			type: "object",
			properties: {
				element_id: { type: "string" },
				rate: { type: "number" },
				curve_preset: { type: "string" },
				maintain_pitch: { type: "boolean" },
			},
			required: ["element_id"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			if (element.type !== "audio" && element.type !== "video") throw new Error("Solo clips de audio o vídeo");
			let retime: RetimeConfig | undefined;
			const presetId = str(args.curve_preset);
			if (presetId) {
				const preset = SPEED_CURVE_PRESETS.find((p) => p.id === presetId);
				if (!preset) throw new Error("curve_preset no existe");
				retime = { rate: 1, curve: { points: preset.points, span: 0, preset: preset.id } };
			} else {
				const rate = num(args.rate) ?? 1;
				retime = rate === 1 && !args.maintain_pitch
					? undefined
					: buildConstantRetime({ rate, maintainPitch: args.maintain_pitch === true });
			}
			editor.timeline.updateElementRetime({ trackId: track.id, elementId: element.id, retime });
			return text("Velocidad actualizada");
		},
	},
	{
		name: "remove_background",
		description: "Activa o desactiva quitar el fondo (recorte de persona con IA) en un clip de vídeo o imagen.",
		inputSchema: {
			type: "object",
			properties: { element_id: { type: "string" }, enabled: { type: "boolean" } },
			required: ["element_id", "enabled"],
		},
		run: async (editor, args) => {
			const { track, element } = findElement(editor, args.element_id);
			if (element.type !== "video" && element.type !== "image") throw new Error("Solo vídeo o imagen");
			patchElement(editor, track.id, element.id, { removeBackground: args.enabled === true || undefined } as never);
			return text("Listo");
		},
	},
	{
		name: "text_to_speech",
		description: "Genera una voz en off a partir de un texto y la añade como audio (voces en list_catalog tts_voices).",
		inputSchema: {
			type: "object",
			properties: {
				text: { type: "string" },
				voice_id: { type: "string" },
				start_seconds: { type: "number" },
			},
			required: ["text"],
		},
		run: async (editor, args) => {
			const content = String(args.text ?? "").trim();
			if (!content) throw new Error("Texto vacío");
			const voiceId = str(args.voice_id) ?? TTS_VOICES[0].id;
			const blob = await synthesizeSpeech({ text: content, voiceId });
			const file = new File([blob], `Voz - ${content.slice(0, 24)}.wav`, { type: "audio/wav" });
			const start = num(args.start_seconds);
			const imported = await importFilesToTimeline({
				editor,
				files: [file],
				startTime: start !== undefined ? secondsToTime(start) : undefined,
			});
			return text({ imported });
		},
	},
	{
		name: "transcribe_audio",
		description: "Transcribe el audio de todo el proyecto (qué se dice y cuándo). Con add_captions también crea los subtítulos.",
		inputSchema: {
			type: "object",
			properties: { add_captions: { type: "boolean" }, language: { type: "string", description: "p. ej. es, en; por defecto automático" } },
		},
		run: async (editor, args) => {
			const [{ extractTimelineAudio }, { decodeAudioToFloat32 }, { transcriptionService }, { DEFAULT_TRANSCRIPTION_SAMPLE_RATE }, { buildCaptionChunks }, { insertCaptionChunksAsTextTrack }] =
				await Promise.all([
					import("@/media/mediabunny"),
					import("@/media/audio"),
					import("@/services/transcription/service"),
					import("@/transcription/audio"),
					import("@/transcription/caption"),
					import("@/subtitles/insert"),
				]);
			const audioBlob = await extractTimelineAudio({
				tracks: editor.scenes.getActiveScene().tracks,
				mediaAssets: editor.media.getAssets(),
				totalDuration: editor.timeline.getTotalDuration(),
			});
			const { samples } = await decodeAudioToFloat32({ audioBlob, sampleRate: DEFAULT_TRANSCRIPTION_SAMPLE_RATE });
			const result = await transcriptionService.transcribe({
				audioData: samples,
				language: (str(args.language) as never) ?? undefined,
			});
			if (args.add_captions) {
				insertCaptionChunksAsTextTrack({ editor, captions: buildCaptionChunks({ segments: result.segments }) });
			}
			return text({ language: result.language, segments: result.segments });
		},
	},
	{
		name: "capture_frame",
		description: "Devuelve una imagen de cómo se ve el vídeo en un segundo concreto (por defecto en el cabezal).",
		inputSchema: { type: "object", properties: { seconds: { type: "number" } } },
		run: async (editor, args) => {
			const seconds = num(args.seconds);
			const blob = await editor.renderer.captureFrame({
				time: seconds !== undefined ? secondsToTime(seconds) : undefined,
			});
			if (!blob) throw new Error("No hay nada que capturar todavía");
			const small = await shrinkImage(blob);
			return {
				content: [{ type: "image", data: await blobToBase64(small), mimeType: "image/jpeg" }],
			} satisfies ToolContent;
		},
	},
	{
		name: "seek",
		description: "Mueve el cabezal a un segundo concreto.",
		inputSchema: { type: "object", properties: { seconds: { type: "number" } }, required: ["seconds"] },
		run: async (editor, args) => {
			editor.playback.seek({ time: secondsToTime(num(args.seconds) ?? 0) });
			return text("Listo");
		},
	},
	{
		name: "undo",
		description: "Deshace el último cambio.",
		inputSchema: { type: "object", properties: {} },
		run: async (editor) => {
			editor.command.undo();
			return text("Deshecho");
		},
	},
	{
		name: "redo",
		description: "Rehace el último cambio deshecho.",
		inputSchema: { type: "object", properties: {} },
		run: async (editor) => {
			editor.command.redo();
			return text("Rehecho");
		},
	},
];

export function codexToolManifest() {
	return CODEX_TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
}

export async function runCodexTool(editor: EditorCore, name: string, args: Args): Promise<ToolContent> {
	const tool = CODEX_TOOLS.find((t) => t.name === name);
	if (!tool) return { content: [{ type: "text", text: `Herramienta desconocida: ${name}` }], isError: true };
	if (!editor.project.getActive()) {
		return { content: [{ type: "text", text: "No hay ningún proyecto abierto en el editor." }], isError: true };
	}
	try {
		const result = await tool.run(editor, args ?? {});
		return result as ToolContent;
	} catch (error) {
		return {
			content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }],
			isError: true,
		};
	}
}
