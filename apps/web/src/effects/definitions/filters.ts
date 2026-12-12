import { defineGenericEffect, percent } from "@/effects/generic";
import type { EffectDefinition } from "@/effects/types";

/** Grading values fed to the `color-grade` shader, all in shader units. */
interface GradePreset {
	type: string;
	name: string;
	group: string;
	keywords?: string[];
	shadows?: [number, number, number];
	highlights?: [number, number, number];
	saturation?: number;
	contrast?: number;
	fade?: number;
	mono?: number;
	warmth?: number;
	brightness?: number;
}

const PRESETS: GradePreset[] = [
	// Life
	{ type: "filter-fresh", name: "Fresh", group: "Life", saturation: 0.25, contrast: 0.08, brightness: 0.03, highlights: [0.0, 0.03, 0.04] },
	{ type: "filter-vivid", name: "Vivid", group: "Life", saturation: 0.5, contrast: 0.15 },
	{ type: "filter-bright", name: "Bright", group: "Life", brightness: 0.08, contrast: -0.05, saturation: 0.1, fade: 0.1 },
	{ type: "filter-pastel", name: "Pastel", group: "Life", saturation: -0.25, fade: 0.35, brightness: 0.05, highlights: [0.04, 0.0, 0.05] },
	{ type: "filter-soft", name: "Soft", group: "Life", contrast: -0.15, fade: 0.2, warmth: 0.15 },
	// Movies
	{ type: "filter-teal-orange", name: "Teal & Orange", group: "Movies", keywords: ["cinematic", "blockbuster"], shadows: [-0.04, 0.03, 0.08], highlights: [0.1, 0.04, -0.06], contrast: 0.15, saturation: 0.1 },
	{ type: "filter-cinematic", name: "Cinematic", group: "Movies", shadows: [0.0, 0.02, 0.05], contrast: 0.2, saturation: -0.1, fade: 0.08 },
	{ type: "filter-noir", name: "Noir", group: "Movies", mono: 1, contrast: 0.45, brightness: -0.03 },
	{ type: "filter-matrix", name: "Cyber Green", group: "Movies", shadows: [-0.02, 0.06, -0.02], highlights: [-0.03, 0.06, 0.0], saturation: -0.2, contrast: 0.18 },
	{ type: "filter-blockbuster", name: "Blockbuster", group: "Movies", shadows: [0.0, 0.04, 0.1], highlights: [0.12, 0.06, -0.04], contrast: 0.25, saturation: 0.15 },
	// Retro
	{ type: "filter-vintage", name: "Vintage", group: "Retro", warmth: 0.35, fade: 0.25, saturation: -0.2, shadows: [0.04, 0.02, 0.0] },
	{ type: "filter-sepia", name: "Sepia", group: "Retro", mono: 1, warmth: 1, highlights: [0.08, 0.03, -0.05], fade: 0.1 },
	{ type: "filter-70s", name: "70s", group: "Retro", warmth: 0.5, saturation: -0.1, fade: 0.2, highlights: [0.06, 0.04, -0.06], shadows: [0.03, 0.0, -0.02] },
	{ type: "filter-polaroid", name: "Polaroid", group: "Retro", fade: 0.3, contrast: -0.08, highlights: [0.03, 0.03, 0.0], shadows: [0.0, 0.03, 0.06] },
	{ type: "filter-faded", name: "Faded", group: "Retro", fade: 0.45, saturation: -0.3, contrast: -0.1 },
	// Mood
	{ type: "filter-warm", name: "Warm", group: "Mood", warmth: 0.6, saturation: 0.05 },
	{ type: "filter-cool", name: "Cool", group: "Mood", warmth: -0.6, saturation: 0.05 },
	{ type: "filter-golden", name: "Golden Hour", group: "Mood", warmth: 0.5, highlights: [0.1, 0.06, -0.04], saturation: 0.15, brightness: 0.02 },
	{ type: "filter-moody", name: "Moody", group: "Mood", contrast: 0.2, saturation: -0.35, brightness: -0.05, shadows: [0.0, 0.01, 0.04] },
	{ type: "filter-dreamy", name: "Dreamy", group: "Mood", fade: 0.25, highlights: [0.06, 0.02, 0.08], saturation: 0.1, contrast: -0.1 },
	{ type: "filter-night", name: "Night", group: "Mood", warmth: -0.4, brightness: -0.08, contrast: 0.15, shadows: [-0.02, 0.0, 0.08] },
	// Black & white
	{ type: "filter-bw", name: "B&W", group: "B&W", mono: 1 },
	{ type: "filter-bw-high", name: "High Contrast", group: "B&W", mono: 1, contrast: 0.6 },
	{ type: "filter-bw-soft", name: "Silver", group: "B&W", mono: 1, fade: 0.25, contrast: -0.05 },
	// Food & Nature
	{ type: "filter-delicious", name: "Delicious", group: "Food", warmth: 0.25, saturation: 0.35, contrast: 0.1, brightness: 0.03 },
	{ type: "filter-forest", name: "Forest", group: "Nature", shadows: [-0.02, 0.04, 0.0], saturation: 0.2, contrast: 0.1 },
	{ type: "filter-ocean", name: "Ocean", group: "Nature", warmth: -0.3, highlights: [0.0, 0.04, 0.08], saturation: 0.2 },
];

function presetToDefinition(preset: GradePreset): EffectDefinition {
	const shadows = preset.shadows ?? [0, 0, 0];
	const highlights = preset.highlights ?? [0, 0, 0];
	return defineGenericEffect({
		type: preset.type,
		name: preset.name,
		category: "filter",
		group: preset.group,
		shader: "color-grade",
		keywords: ["filter", "lut", "color", ...(preset.keywords ?? [])],
		params: [percent("intensity", "Intensity", 100)],
		slots: [
			{ param: "intensity", scale: 0.01 },
			{ constant: shadows[0] },
			{ constant: shadows[1] },
			{ constant: shadows[2] },
			{ constant: highlights[0] },
			{ constant: highlights[1] },
			{ constant: highlights[2] },
			{ constant: preset.saturation ?? 0 },
			{ constant: preset.contrast ?? 0 },
			{ constant: preset.fade ?? 0 },
			{ constant: preset.mono ?? 0 },
			{ constant: preset.warmth ?? 0 },
			{ constant: preset.brightness ?? 0 },
		],
	});
}

export const filterDefinitions: EffectDefinition[] = PRESETS.map(presetToDefinition);

const S = 0.01;

const baseAdjust: EffectDefinition[] = [
	defineGenericEffect({
		type: "adjust",
		name: "Adjust",
		category: "adjust",
		group: "Basic",
		shader: "adjust",
		animated: true,
		keywords: ["brightness", "contrast", "saturation", "exposure", "temperature", "color correction"],
		params: [
			percent("brightness", "Brightness", 0, { min: -100, max: 100 }),
			percent("contrast", "Contrast", 0, { min: -100, max: 100 }),
			percent("saturation", "Saturation", 0, { min: -100, max: 100 }),
			percent("exposure", "Exposure", 0, { min: -100, max: 100 }),
			percent("temperature", "Temperature", 0, { min: -100, max: 100 }),
			percent("tint", "Tint", 0, { min: -100, max: 100 }),
			percent("highlights", "Highlights", 0, { min: -100, max: 100 }),
			percent("shadows", "Shadows", 0, { min: -100, max: 100 }),
			{ key: "hue", label: "Hue", type: "number", default: 0, min: -180, max: 180, step: 1 },
			percent("vibrance", "Vibrance", 0, { min: -100, max: 100 }),
			percent("fade", "Fade", 0),
			percent("vignette", "Vignette", 0),
			percent("sharpen", "Sharpen", 0),
			percent("grain", "Grain", 0),
		],
		slots: [
			{ param: "brightness", scale: S },
			{ param: "contrast", scale: S },
			{ param: "saturation", scale: S },
			{ param: "exposure", scale: S * 2 },
			{ param: "temperature", scale: S },
			{ param: "tint", scale: S },
			{ param: "highlights", scale: S },
			{ param: "shadows", scale: S },
			{ param: "hue", scale: Math.PI / 180 },
			{ param: "vibrance", scale: S },
			{ param: "fade", scale: S },
			{ param: "vignette", scale: S },
			{ param: "sharpen", scale: S },
			{ param: "grain", scale: S },
		],
	}),
];

/** One-click starting points that reuse the Adjust controls with different defaults. */
const ADJUST_PRESETS: Array<{ type: string; name: string; group: string; values: Record<string, number> }> = [
	{ type: "adjust-auto", name: "Auto Enhance", group: "Presets", values: { contrast: 12, saturation: 15, vibrance: 20, sharpen: 25, highlights: -10, shadows: 10 } },
	{ type: "adjust-brighten", name: "Brighten", group: "Presets", values: { exposure: 20, shadows: 20 } },
	{ type: "adjust-boost", name: "Boost Color", group: "Presets", values: { saturation: 25, vibrance: 35 } },
	{ type: "adjust-warm", name: "Warm Up", group: "Presets", values: { temperature: 40, tint: 5 } },
	{ type: "adjust-cool", name: "Cool Down", group: "Presets", values: { temperature: -40 } },
	{ type: "adjust-crisp", name: "Crisp", group: "Presets", values: { contrast: 20, sharpen: 50 } },
	{ type: "adjust-matte", name: "Matte", group: "Presets", values: { fade: 35, contrast: -10 } },
	{ type: "adjust-hdr", name: "HDR", group: "Presets", values: { highlights: -40, shadows: 45, contrast: 15, vibrance: 25, sharpen: 30 } },
];

export const adjustDefinitions: EffectDefinition[] = [
	...baseAdjust,
	...ADJUST_PRESETS.map((preset) => ({
		...baseAdjust[0],
		type: preset.type,
		name: preset.name,
		group: preset.group,
		params: baseAdjust[0].params.map((param) =>
			param.type === "number" && param.key in preset.values
				? { ...param, default: preset.values[param.key] }
				: param,
		),
	})),
];
