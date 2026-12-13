import type { ParamDefinition } from "@/params";
import { defineGenericEffect, percent } from "@/effects/generic";
import type { EffectDefinition } from "@/effects/types";

const P = 0.01; // percent → 0..1
const DEG = Math.PI / 180;

function select(
	key: string,
	label: string,
	defaultValue: string,
	options: Array<[string, string]>,
): ParamDefinition {
	return {
		key,
		label,
		type: "select",
		default: defaultValue,
		options: options.map(([value, optionLabel]) => ({ value, label: optionLabel })),
	};
}

function number(
	key: string,
	label: string,
	defaultValue: number,
	min: number,
	max: number,
	step = 1,
): ParamDefinition {
	return { key, label, type: "number", default: defaultValue, min, max, step };
}

function color(key: string, label: string, defaultValue: string): ParamDefinition {
	return { key, label, type: "color", default: defaultValue };
}

export const visualEffectDefinitions: EffectDefinition[] = [
	// ── Dynamic ──────────────────────────────────────────────
	defineGenericEffect({
		type: "glitch",
		name: "Glitch",
		group: "Dinámicos",
		shader: "glitch",
		animated: true,
		keywords: ["digital", "error", "distort"],
		params: [percent("amount", "Cantidad", 60), percent("speed", "Velocidad", 50)],
		slots: [{ param: "amount", scale: P }, { param: "speed", scale: P }],
	}),
	defineGenericEffect({
		type: "shake",
		name: "Cámara temblorosa",
		group: "Dinámicos",
		shader: "shake",
		animated: true,
		keywords: ["shake", "handheld", "earthquake"],
		params: [
			percent("amount", "Cantidad", 40),
			percent("speed", "Velocidad", 50),
			percent("zoom", "Zoom para ocultar bordes", 100),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "speed", scale: P },
			{ param: "zoom", scale: P },
		],
	}),
	defineGenericEffect({
		type: "strobe",
		name: "Estroboscopio",
		group: "Dinámicos",
		shader: "strobe",
		animated: true,
		keywords: ["flash", "blink", "party"],
		params: [
			number("rate", "Destellos por segundo", 4, 0.5, 20, 0.5),
			percent("intensity", "Intensidad", 80),
			select("mode", "Modo", "0", [
				["0", "Destello blanco"],
				["1", "Parpadeo negro"],
				["2", "Invertir"],
			]),
		],
		slots: [{ param: "rate" }, { param: "intensity", scale: P }, { select: "mode" }],
	}),
	defineGenericEffect({
		type: "wave",
		name: "Ondas",
		group: "Dinámicos",
		shader: "wave",
		animated: true,
		keywords: ["water", "ripple", "wobble"],
		params: [
			percent("amplitude", "Amplitud", 40),
			percent("frequency", "Frecuencia", 40),
			percent("speed", "Velocidad", 50),
			select("direction", "Dirección", "0", [
				["0", "Horizontal"],
				["1", "Vertical"],
			]),
		],
		slots: [
			{ param: "amplitude", scale: P },
			{ param: "frequency", scale: P },
			{ param: "speed", scale: P },
			{ select: "direction" },
		],
	}),
	defineGenericEffect({
		type: "light-leak",
		name: "Fuga de luz",
		group: "Luces",
		shader: "light-leak",
		animated: true,
		keywords: ["leak", "flare", "warm", "film"],
		params: [
			percent("intensity", "Intensidad", 60),
			percent("speed", "Velocidad", 30),
			number("hue", "Tono", 20, 0, 360),
		],
		slots: [
			{ param: "intensity", scale: P },
			{ param: "speed", scale: P },
			{ param: "hue", scale: 1 / 360 },
		],
	}),

	// ── Retro ────────────────────────────────────────────────
	defineGenericEffect({
		type: "vhs",
		name: "VHS",
		group: "Retro",
		shader: "vhs",
		animated: true,
		keywords: ["retro", "tape", "90s", "analog"],
		params: [percent("amount", "Cantidad", 70)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "old-film",
		name: "Película antigua",
		group: "Retro",
		shader: "old-film",
		animated: true,
		keywords: ["sepia", "vintage", "scratches", "cinema"],
		params: [percent("amount", "Cantidad", 80)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "film-grain",
		name: "Grano de película",
		group: "Retro",
		shader: "film-grain",
		animated: true,
		keywords: ["grain", "noise", "film"],
		params: [percent("amount", "Cantidad", 35), number("size", "Tamaño del grano", 1.5, 1, 6, 0.5)],
		slots: [{ param: "amount", scale: P }, { param: "size" }],
	}),
	defineGenericEffect({
		type: "rgb-split",
		name: "Separar RGB",
		group: "Retro",
		shader: "rgb-split",
		keywords: ["chromatic", "aberration", "rgb"],
		params: [percent("amount", "Cantidad", 40), number("angle", "Ángulo", 0, 0, 360)],
		slots: [{ param: "amount", scale: P }, { param: "angle", scale: DEG }],
	}),
	defineGenericEffect({
		type: "pixelate",
		name: "Pixelar",
		group: "Retro",
		shader: "pixelate",
		keywords: ["pixel", "mosaic", "8bit", "censor"],
		params: [number("size", "Tamaño de bloque", 16, 1, 120)],
		slots: [{ param: "size" }],
	}),

	// ── Lens & Light ─────────────────────────────────────────
	defineGenericEffect({
		type: "glow",
		name: "Resplandor",
		group: "Luces",
		shader: "glow",
		keywords: ["bloom", "dreamy", "shine"],
		params: [
			percent("intensity", "Intensidad", 50),
			number("radius", "Radio", 12, 1, 60),
			percent("threshold", "Umbral", 55),
		],
		slots: [{ param: "intensity", scale: P }, { param: "radius" }, { param: "threshold", scale: P }],
	}),
	defineGenericEffect({
		type: "vignette",
		name: "Viñeta",
		group: "Luces",
		shader: "vignette",
		keywords: ["dark corners", "vignette"],
		params: [
			percent("amount", "Cantidad", 60),
			percent("softness", "Suavidad", 50),
			percent("roundness", "Redondez", 0),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "softness", scale: P },
			{ param: "roundness", scale: P },
		],
	}),
	defineGenericEffect({
		type: "zoom-blur",
		name: "Zoom desenfocado",
		group: "Lente",
		shader: "zoom-blur",
		keywords: ["radial", "speed", "zoom"],
		params: [
			percent("amount", "Cantidad", 40),
			percent("centerX", "Centro X", 50),
			percent("centerY", "Centro Y", 50),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "centerX", scale: P },
			{ param: "centerY", scale: P },
		],
	}),
	defineGenericEffect({
		type: "motion-blur",
		name: "Desenfoque de movimiento",
		group: "Lente",
		shader: "motion-blur",
		keywords: ["directional", "speed"],
		params: [percent("amount", "Cantidad", 40), number("angle", "Ángulo", 0, 0, 360)],
		slots: [{ param: "amount", scale: P }, { param: "angle", scale: DEG }],
	}),
	defineGenericEffect({
		type: "fisheye",
		name: "Ojo de pez",
		group: "Lente",
		shader: "fisheye",
		keywords: ["bulge", "pinch", "lens"],
		params: [number("amount", "Cantidad", 50, -100, 100)],
		slots: [{ param: "amount", scale: P }],
	}),

	// ── Distortion ───────────────────────────────────────────
	defineGenericEffect({
		type: "swirl",
		name: "Remolino",
		group: "Distorsión",
		shader: "swirl",
		keywords: ["twist", "vortex"],
		params: [number("angle", "Ángulo", 180, -720, 720), percent("radius", "Radio", 50)],
		slots: [{ param: "angle", scale: DEG }, { param: "radius", scale: P }],
	}),
	defineGenericEffect({
		type: "mirror",
		name: "Espejo",
		group: "Distorsión",
		shader: "mirror",
		keywords: ["symmetry", "reflect"],
		params: [
			select("mode", "Modo", "0", [
				["0", "Left → Right"],
				["3", "Right → Left"],
				["1", "Top → Bottom"],
				["2", "Quad"],
			]),
		],
		slots: [{ select: "mode" }],
	}),
	defineGenericEffect({
		type: "kaleidoscope",
		name: "Caleidoscopio",
		group: "Distorsión",
		shader: "kaleidoscope",
		keywords: ["kaleido", "trippy", "pattern"],
		params: [
			number("segments", "Segmentos", 6, 2, 16),
			number("rotation", "Rotación", 0, 0, 360),
			percent("zoom", "Zoom", 100, { min: 20, max: 300 }),
		],
		slots: [{ param: "segments" }, { param: "rotation", scale: DEG }, { param: "zoom", scale: P }],
	}),
	defineGenericEffect({
		type: "multi-screen",
		name: "Multipantalla",
		group: "Distorsión",
		shader: "multi-screen",
		keywords: ["split", "grid", "tile"],
		params: [number("grid", "Cuadrícula", 2, 2, 6), percent("gap", "Separación", 10)],
		slots: [{ param: "grid" }, { param: "gap", scale: P }],
	}),

	// ── Stylize ──────────────────────────────────────────────
	defineGenericEffect({
		type: "neon-edge",
		name: "Bordes neón",
		group: "Estilizar",
		shader: "neon-edge",
		keywords: ["neon", "outline", "edge", "glow"],
		params: [
			percent("intensity", "Intensidad", 50),
			color("color", "Color", "#00f0ff"),
			percent("original", "Mantener original", 30),
		],
		slots: [{ param: "intensity", scale: P }, { color: "color" }, { param: "original", scale: P }],
	}),
	defineGenericEffect({
		type: "sketch",
		name: "Boceto",
		group: "Estilizar",
		shader: "sketch",
		keywords: ["pencil", "drawing", "comic"],
		params: [percent("amount", "Cantidad", 100), percent("lines", "Oscuridad de línea", 50)],
		slots: [{ param: "amount", scale: P }, { param: "lines", scale: P }],
	}),
	defineGenericEffect({
		type: "comic",
		name: "Cómic",
		group: "Estilizar",
		shader: "posterize",
		keywords: ["cartoon", "posterize", "toon"],
		params: [number("levels", "Niveles de color", 5, 2, 16), percent("outline", "Contorno", 80)],
		slots: [{ param: "levels" }, { param: "outline", scale: P }],
	}),
	defineGenericEffect({
		type: "halftone",
		name: "Semitono",
		group: "Estilizar",
		shader: "halftone",
		keywords: ["dots", "print", "pop art"],
		params: [number("size", "Tamaño de punto", 8, 3, 40), percent("color", "Color", 0)],
		slots: [{ param: "size" }, { param: "color", scale: P }],
	}),
	defineGenericEffect({
		type: "duotone",
		name: "Duotono",
		group: "Estilizar",
		shader: "duotone",
		keywords: ["two tone", "gradient map"],
		params: [
			color("shadows", "Sombras", "#1b0b54"),
			color("highlights", "Luces", "#ff7a59"),
			percent("amount", "Cantidad", 100),
		],
		slots: [{ color: "shadows" }, { color: "highlights" }, { param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "invert",
		name: "Invertir",
		group: "Estilizar",
		shader: "invert",
		keywords: ["negative"],
		params: [percent("amount", "Cantidad", 100)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "cinema-bars",
		name: "Barras de cine",
		group: "Estilizar",
		shader: "cinema-bars",
		keywords: ["letterbox", "widescreen", "movie"],
		params: [
			percent("size", "Tamaño de barra", 12, { max: 50 }),
			select("orientation", "Orientación", "0", [
				["0", "Horizontal"],
				["1", "Vertical"],
			]),
		],
		slots: [{ param: "size", scale: P }, { select: "orientation" }],
	}),

	// ── Keying ───────────────────────────────────────────────
	defineGenericEffect({
		type: "chroma-key",
		name: "Croma (pantalla verde)",
		group: "Recorte",
		shader: "chroma-key",
		keywords: ["green screen", "remove background", "key"],
		params: [
			color("key", "Color a quitar", "#00ff00"),
			percent("tolerance", "Tolerancia", 40),
			percent("softness", "Suavidad", 30),
			percent("spill", "Quitar reflejo verde", 50),
		],
		slots: [
			{ color: "key" },
			{ param: "tolerance", scale: P },
			{ param: "softness", scale: P },
			{ param: "spill", scale: P },
		],
	}),
];
