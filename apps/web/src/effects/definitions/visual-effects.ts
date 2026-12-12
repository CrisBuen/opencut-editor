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
		group: "Dynamic",
		shader: "glitch",
		animated: true,
		keywords: ["digital", "error", "distort"],
		params: [percent("amount", "Amount", 60), percent("speed", "Speed", 50)],
		slots: [{ param: "amount", scale: P }, { param: "speed", scale: P }],
	}),
	defineGenericEffect({
		type: "shake",
		name: "Camera Shake",
		group: "Dynamic",
		shader: "shake",
		animated: true,
		keywords: ["shake", "handheld", "earthquake"],
		params: [
			percent("amount", "Amount", 40),
			percent("speed", "Speed", 50),
			percent("zoom", "Zoom to hide edges", 100),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "speed", scale: P },
			{ param: "zoom", scale: P },
		],
	}),
	defineGenericEffect({
		type: "strobe",
		name: "Strobe",
		group: "Dynamic",
		shader: "strobe",
		animated: true,
		keywords: ["flash", "blink", "party"],
		params: [
			number("rate", "Flashes / sec", 4, 0.5, 20, 0.5),
			percent("intensity", "Intensity", 80),
			select("mode", "Mode", "0", [
				["0", "White flash"],
				["1", "Black blink"],
				["2", "Invert"],
			]),
		],
		slots: [{ param: "rate" }, { param: "intensity", scale: P }, { select: "mode" }],
	}),
	defineGenericEffect({
		type: "wave",
		name: "Wave",
		group: "Dynamic",
		shader: "wave",
		animated: true,
		keywords: ["water", "ripple", "wobble"],
		params: [
			percent("amplitude", "Amplitude", 40),
			percent("frequency", "Frequency", 40),
			percent("speed", "Speed", 50),
			select("direction", "Direction", "0", [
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
		name: "Light Leak",
		group: "Light",
		shader: "light-leak",
		animated: true,
		keywords: ["leak", "flare", "warm", "film"],
		params: [
			percent("intensity", "Intensity", 60),
			percent("speed", "Speed", 30),
			number("hue", "Hue", 20, 0, 360),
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
		params: [percent("amount", "Amount", 70)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "old-film",
		name: "Old Film",
		group: "Retro",
		shader: "old-film",
		animated: true,
		keywords: ["sepia", "vintage", "scratches", "cinema"],
		params: [percent("amount", "Amount", 80)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "film-grain",
		name: "Film Grain",
		group: "Retro",
		shader: "film-grain",
		animated: true,
		keywords: ["grain", "noise", "film"],
		params: [percent("amount", "Amount", 35), number("size", "Grain size", 1.5, 1, 6, 0.5)],
		slots: [{ param: "amount", scale: P }, { param: "size" }],
	}),
	defineGenericEffect({
		type: "rgb-split",
		name: "RGB Split",
		group: "Retro",
		shader: "rgb-split",
		keywords: ["chromatic", "aberration", "rgb"],
		params: [percent("amount", "Amount", 40), number("angle", "Angle", 0, 0, 360)],
		slots: [{ param: "amount", scale: P }, { param: "angle", scale: DEG }],
	}),
	defineGenericEffect({
		type: "pixelate",
		name: "Pixelate",
		group: "Retro",
		shader: "pixelate",
		keywords: ["pixel", "mosaic", "8bit", "censor"],
		params: [number("size", "Block size", 16, 1, 120)],
		slots: [{ param: "size" }],
	}),

	// ── Lens & Light ─────────────────────────────────────────
	defineGenericEffect({
		type: "glow",
		name: "Glow",
		group: "Light",
		shader: "glow",
		keywords: ["bloom", "dreamy", "shine"],
		params: [
			percent("intensity", "Intensity", 50),
			number("radius", "Radius", 12, 1, 60),
			percent("threshold", "Threshold", 55),
		],
		slots: [{ param: "intensity", scale: P }, { param: "radius" }, { param: "threshold", scale: P }],
	}),
	defineGenericEffect({
		type: "vignette",
		name: "Vignette",
		group: "Light",
		shader: "vignette",
		keywords: ["dark corners", "vignette"],
		params: [
			percent("amount", "Amount", 60),
			percent("softness", "Softness", 50),
			percent("roundness", "Roundness", 0),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "softness", scale: P },
			{ param: "roundness", scale: P },
		],
	}),
	defineGenericEffect({
		type: "zoom-blur",
		name: "Zoom Blur",
		group: "Lens",
		shader: "zoom-blur",
		keywords: ["radial", "speed", "zoom"],
		params: [
			percent("amount", "Amount", 40),
			percent("centerX", "Center X", 50),
			percent("centerY", "Center Y", 50),
		],
		slots: [
			{ param: "amount", scale: P },
			{ param: "centerX", scale: P },
			{ param: "centerY", scale: P },
		],
	}),
	defineGenericEffect({
		type: "motion-blur",
		name: "Motion Blur",
		group: "Lens",
		shader: "motion-blur",
		keywords: ["directional", "speed"],
		params: [percent("amount", "Amount", 40), number("angle", "Angle", 0, 0, 360)],
		slots: [{ param: "amount", scale: P }, { param: "angle", scale: DEG }],
	}),
	defineGenericEffect({
		type: "fisheye",
		name: "Fisheye",
		group: "Lens",
		shader: "fisheye",
		keywords: ["bulge", "pinch", "lens"],
		params: [number("amount", "Amount", 50, -100, 100)],
		slots: [{ param: "amount", scale: P }],
	}),

	// ── Distortion ───────────────────────────────────────────
	defineGenericEffect({
		type: "swirl",
		name: "Swirl",
		group: "Distortion",
		shader: "swirl",
		keywords: ["twist", "vortex"],
		params: [number("angle", "Angle", 180, -720, 720), percent("radius", "Radius", 50)],
		slots: [{ param: "angle", scale: DEG }, { param: "radius", scale: P }],
	}),
	defineGenericEffect({
		type: "mirror",
		name: "Mirror",
		group: "Distortion",
		shader: "mirror",
		keywords: ["symmetry", "reflect"],
		params: [
			select("mode", "Mode", "0", [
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
		name: "Kaleidoscope",
		group: "Distortion",
		shader: "kaleidoscope",
		keywords: ["kaleido", "trippy", "pattern"],
		params: [
			number("segments", "Segments", 6, 2, 16),
			number("rotation", "Rotation", 0, 0, 360),
			percent("zoom", "Zoom", 100, { min: 20, max: 300 }),
		],
		slots: [{ param: "segments" }, { param: "rotation", scale: DEG }, { param: "zoom", scale: P }],
	}),
	defineGenericEffect({
		type: "multi-screen",
		name: "Multi Screen",
		group: "Distortion",
		shader: "multi-screen",
		keywords: ["split", "grid", "tile"],
		params: [number("grid", "Grid", 2, 2, 6), percent("gap", "Gap", 10)],
		slots: [{ param: "grid" }, { param: "gap", scale: P }],
	}),

	// ── Stylize ──────────────────────────────────────────────
	defineGenericEffect({
		type: "neon-edge",
		name: "Neon Edges",
		group: "Stylize",
		shader: "neon-edge",
		keywords: ["neon", "outline", "edge", "glow"],
		params: [
			percent("intensity", "Intensity", 50),
			color("color", "Color", "#00f0ff"),
			percent("original", "Keep original", 30),
		],
		slots: [{ param: "intensity", scale: P }, { color: "color" }, { param: "original", scale: P }],
	}),
	defineGenericEffect({
		type: "sketch",
		name: "Sketch",
		group: "Stylize",
		shader: "sketch",
		keywords: ["pencil", "drawing", "comic"],
		params: [percent("amount", "Amount", 100), percent("lines", "Line darkness", 50)],
		slots: [{ param: "amount", scale: P }, { param: "lines", scale: P }],
	}),
	defineGenericEffect({
		type: "comic",
		name: "Comic",
		group: "Stylize",
		shader: "posterize",
		keywords: ["cartoon", "posterize", "toon"],
		params: [number("levels", "Color levels", 5, 2, 16), percent("outline", "Outline", 80)],
		slots: [{ param: "levels" }, { param: "outline", scale: P }],
	}),
	defineGenericEffect({
		type: "halftone",
		name: "Halftone",
		group: "Stylize",
		shader: "halftone",
		keywords: ["dots", "print", "pop art"],
		params: [number("size", "Dot size", 8, 3, 40), percent("color", "Color", 0)],
		slots: [{ param: "size" }, { param: "color", scale: P }],
	}),
	defineGenericEffect({
		type: "duotone",
		name: "Duotone",
		group: "Stylize",
		shader: "duotone",
		keywords: ["two tone", "gradient map"],
		params: [
			color("shadows", "Shadows", "#1b0b54"),
			color("highlights", "Highlights", "#ff7a59"),
			percent("amount", "Amount", 100),
		],
		slots: [{ color: "shadows" }, { color: "highlights" }, { param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "invert",
		name: "Invert",
		group: "Stylize",
		shader: "invert",
		keywords: ["negative"],
		params: [percent("amount", "Amount", 100)],
		slots: [{ param: "amount", scale: P }],
	}),
	defineGenericEffect({
		type: "cinema-bars",
		name: "Cinema Bars",
		group: "Stylize",
		shader: "cinema-bars",
		keywords: ["letterbox", "widescreen", "movie"],
		params: [
			percent("size", "Bar size", 12, { max: 50 }),
			select("orientation", "Orientation", "0", [
				["0", "Horizontal"],
				["1", "Vertical"],
			]),
		],
		slots: [{ param: "size", scale: P }, { select: "orientation" }],
	}),

	// ── Keying ───────────────────────────────────────────────
	defineGenericEffect({
		type: "chroma-key",
		name: "Chroma Key",
		group: "Keying",
		shader: "chroma-key",
		keywords: ["green screen", "remove background", "key"],
		params: [
			color("key", "Key color", "#00ff00"),
			percent("tolerance", "Tolerance", 40),
			percent("softness", "Softness", 30),
			percent("spill", "Spill removal", 50),
		],
		slots: [
			{ color: "key" },
			{ param: "tolerance", scale: P },
			{ param: "softness", scale: P },
			{ param: "spill", scale: P },
		],
	}),
];
