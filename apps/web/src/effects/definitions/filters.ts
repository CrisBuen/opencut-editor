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
	// Vida
	{ type: "filter-fresh", name: "Fresco", group: "Vida", saturation: 0.25, contrast: 0.08, brightness: 0.03, highlights: [0.0, 0.03, 0.04] },
	{ type: "filter-vivid", name: "Vívido", group: "Vida", saturation: 0.5, contrast: 0.15 },
	{ type: "filter-bright", name: "Luminoso", group: "Vida", brightness: 0.08, contrast: -0.05, saturation: 0.1, fade: 0.1 },
	{ type: "filter-pastel", name: "Pastel", group: "Vida", saturation: -0.25, fade: 0.35, brightness: 0.05, highlights: [0.04, 0.0, 0.05] },
	{ type: "filter-soft", name: "Suave", group: "Vida", contrast: -0.15, fade: 0.2, warmth: 0.15 },
	{ type: "filter-clear", name: "Claro", group: "Vida", brightness: 0.05, contrast: 0.1, saturation: 0.05, warmth: -0.1 },
	{ type: "filter-sunny", name: "Soleado", group: "Vida", warmth: 0.35, brightness: 0.05, saturation: 0.2, highlights: [0.05, 0.04, 0.0] },
	{ type: "filter-candy", name: "Caramelo", group: "Vida", saturation: 0.45, highlights: [0.06, 0.0, 0.05], brightness: 0.04, contrast: 0.05 },
	{ type: "filter-milk", name: "Leche", group: "Vida", fade: 0.3, brightness: 0.1, saturation: -0.15, contrast: -0.1 },
	// Retrato
	{ type: "filter-portrait-glow", name: "Piel luminosa", group: "Retrato", brightness: 0.05, warmth: 0.15, contrast: -0.08, fade: 0.08, highlights: [0.05, 0.02, 0.02] },
	{ type: "filter-porcelain", name: "Porcelana", group: "Retrato", brightness: 0.08, saturation: -0.2, contrast: -0.05, highlights: [0.02, 0.02, 0.05] },
	{ type: "filter-peach", name: "Melocotón", group: "Retrato", warmth: 0.25, highlights: [0.08, 0.03, 0.02], saturation: 0.05, fade: 0.1 },
	{ type: "filter-rosy", name: "Rosado", group: "Retrato", highlights: [0.08, 0.0, 0.04], shadows: [0.03, 0.0, 0.02], saturation: 0.05 },
	{ type: "filter-bronze", name: "Bronceado", group: "Retrato", warmth: 0.45, contrast: 0.12, saturation: 0.1, shadows: [0.03, 0.01, -0.02] },
	// Cine
	{ type: "filter-teal-orange", name: "Turquesa y naranja", group: "Cine", keywords: ["cinematic", "blockbuster"], shadows: [-0.04, 0.03, 0.08], highlights: [0.1, 0.04, -0.06], contrast: 0.15, saturation: 0.1 },
	{ type: "filter-cinematic", name: "Cinematográfico", group: "Cine", shadows: [0.0, 0.02, 0.05], contrast: 0.2, saturation: -0.1, fade: 0.08 },
	{ type: "filter-noir", name: "Noir", group: "Cine", mono: 1, contrast: 0.45, brightness: -0.03 },
	{ type: "filter-matrix", name: "Verde cibernético", group: "Cine", shadows: [-0.02, 0.06, -0.02], highlights: [-0.03, 0.06, 0.0], saturation: -0.2, contrast: 0.18 },
	{ type: "filter-blockbuster", name: "Taquillero", group: "Cine", shadows: [0.0, 0.04, 0.1], highlights: [0.12, 0.06, -0.04], contrast: 0.25, saturation: 0.15 },
	{ type: "filter-bleach", name: "Blanqueado", group: "Cine", saturation: -0.45, contrast: 0.35, brightness: 0.02 },
	{ type: "filter-desert", name: "Desierto", group: "Cine", warmth: 0.55, saturation: -0.15, contrast: 0.15, highlights: [0.08, 0.05, -0.04] },
	{ type: "filter-arctic", name: "Ártico", group: "Cine", warmth: -0.55, saturation: -0.25, brightness: 0.03, highlights: [0.0, 0.03, 0.08] },
	{ type: "filter-thriller", name: "Suspenso", group: "Cine", shadows: [0.0, 0.03, 0.03], contrast: 0.3, saturation: -0.35, brightness: -0.05 },
	{ type: "filter-western", name: "Western", group: "Cine", warmth: 0.7, saturation: -0.2, contrast: 0.2, fade: 0.1 },
	{ type: "filter-scifi", name: "Ciencia ficción", group: "Cine", shadows: [0.0, 0.02, 0.1], highlights: [0.0, 0.06, 0.1], saturation: -0.1, contrast: 0.2 },
	// Retro
	{ type: "filter-vintage", name: "Vintage", group: "Retro", warmth: 0.35, fade: 0.25, saturation: -0.2, shadows: [0.04, 0.02, 0.0] },
	{ type: "filter-sepia", name: "Sepia", group: "Retro", mono: 1, warmth: 1, highlights: [0.08, 0.03, -0.05], fade: 0.1 },
	{ type: "filter-70s", name: "Años 70", group: "Retro", warmth: 0.5, saturation: -0.1, fade: 0.2, highlights: [0.06, 0.04, -0.06], shadows: [0.03, 0.0, -0.02] },
	{ type: "filter-80s", name: "Años 80", group: "Retro", highlights: [0.08, 0.0, 0.08], shadows: [0.0, 0.0, 0.08], saturation: 0.25, contrast: 0.1 },
	{ type: "filter-90s", name: "Años 90", group: "Retro", fade: 0.15, saturation: 0.1, warmth: 0.15, shadows: [0.0, 0.03, 0.03] },
	{ type: "filter-polaroid", name: "Instantánea", group: "Retro", fade: 0.3, contrast: -0.08, highlights: [0.03, 0.03, 0.0], shadows: [0.0, 0.03, 0.06] },
	{ type: "filter-faded", name: "Desvaído", group: "Retro", fade: 0.45, saturation: -0.3, contrast: -0.1 },
	{ type: "filter-kodak", name: "Carrete clásico", group: "Retro", warmth: 0.25, saturation: 0.15, contrast: 0.12, highlights: [0.06, 0.04, 0.0], fade: 0.05 },
	{ type: "filter-fuji", name: "Película verde", group: "Retro", shadows: [-0.01, 0.04, 0.02], highlights: [0.0, 0.03, 0.02], saturation: 0.05, fade: 0.1 },
	{ type: "filter-lomo", name: "Lomo", group: "Retro", saturation: 0.4, contrast: 0.35, shadows: [0.0, 0.0, 0.06], highlights: [0.06, 0.05, -0.05] },
	// Ambiente
	{ type: "filter-warm", name: "Cálido", group: "Ambiente", warmth: 0.6, saturation: 0.05 },
	{ type: "filter-cool", name: "Frío", group: "Ambiente", warmth: -0.6, saturation: 0.05 },
	{ type: "filter-golden", name: "Hora dorada", group: "Ambiente", warmth: 0.5, highlights: [0.1, 0.06, -0.04], saturation: 0.15, brightness: 0.02 },
	{ type: "filter-moody", name: "Melancólico", group: "Ambiente", contrast: 0.2, saturation: -0.35, brightness: -0.05, shadows: [0.0, 0.01, 0.04] },
	{ type: "filter-dreamy", name: "Soñador", group: "Ambiente", fade: 0.25, highlights: [0.06, 0.02, 0.08], saturation: 0.1, contrast: -0.1 },
	{ type: "filter-night", name: "Noche", group: "Ambiente", warmth: -0.4, brightness: -0.08, contrast: 0.15, shadows: [-0.02, 0.0, 0.08] },
	{ type: "filter-sunset", name: "Atardecer", group: "Ambiente", warmth: 0.6, highlights: [0.12, 0.04, 0.02], shadows: [0.04, 0.0, 0.05], saturation: 0.2 },
	{ type: "filter-twilight", name: "Crepúsculo", group: "Ambiente", highlights: [0.06, 0.0, 0.1], shadows: [0.0, 0.0, 0.1], saturation: 0.1, brightness: -0.03 },
	{ type: "filter-neon-night", name: "Noche neón", group: "Ambiente", highlights: [0.1, 0.0, 0.12], shadows: [0.0, 0.04, 0.1], saturation: 0.35, contrast: 0.2 },
	{ type: "filter-rainy", name: "Día lluvioso", group: "Ambiente", warmth: -0.3, saturation: -0.3, fade: 0.15, contrast: -0.05 },
	{ type: "filter-autumn", name: "Otoño", group: "Ambiente", warmth: 0.5, saturation: 0.25, shadows: [0.04, 0.01, -0.02], highlights: [0.08, 0.03, -0.05] },
	// Estético
	{ type: "filter-anime", name: "Anime", group: "Estético", saturation: 0.45, brightness: 0.05, contrast: 0.12, highlights: [0.0, 0.03, 0.08] },
	{ type: "filter-vaporwave", name: "Vaporwave", group: "Estético", highlights: [0.1, 0.0, 0.12], shadows: [0.0, 0.06, 0.1], saturation: 0.2, fade: 0.15 },
	{ type: "filter-cyberpunk", name: "Cyberpunk", group: "Estético", highlights: [0.12, 0.0, 0.1], shadows: [-0.02, 0.06, 0.12], contrast: 0.3, saturation: 0.3 },
	{ type: "filter-lofi", name: "Lo-fi", group: "Estético", fade: 0.3, warmth: 0.2, saturation: -0.2, contrast: -0.1, highlights: [0.03, 0.02, 0.05] },
	{ type: "filter-y2k", name: "Y2K", group: "Estético", brightness: 0.06, highlights: [0.04, 0.04, 0.1], saturation: 0.3, contrast: 0.1 },
	{ type: "filter-matte", name: "Mate", group: "Estético", fade: 0.25, contrast: 0.05, saturation: -0.1 },
	// B/N
	{ type: "filter-bw", name: "Blanco y negro", group: "B/N", mono: 1 },
	{ type: "filter-bw-high", name: "Alto contraste", group: "B/N", mono: 1, contrast: 0.6 },
	{ type: "filter-bw-soft", name: "Plata", group: "B/N", mono: 1, fade: 0.25, contrast: -0.05 },
	{ type: "filter-bw-blue", name: "Cianotipo", group: "B/N", mono: 1, warmth: -1, contrast: 0.15 },
	{ type: "filter-bw-dark", name: "Carbón", group: "B/N", mono: 1, contrast: 0.35, brightness: -0.08 },
	// Comida
	{ type: "filter-delicious", name: "Delicioso", group: "Comida", warmth: 0.25, saturation: 0.35, contrast: 0.1, brightness: 0.03 },
	{ type: "filter-dessert", name: "Postre", group: "Comida", brightness: 0.06, saturation: 0.25, highlights: [0.05, 0.02, 0.04], fade: 0.05 },
	{ type: "filter-coffee", name: "Café", group: "Comida", warmth: 0.45, contrast: 0.15, saturation: -0.05, shadows: [0.03, 0.01, -0.02] },
	{ type: "filter-fresh-food", name: "Ensalada", group: "Comida", saturation: 0.3, brightness: 0.04, shadows: [-0.01, 0.03, 0.0] },
	// Naturaleza
	{ type: "filter-forest", name: "Bosque", group: "Naturaleza", shadows: [-0.02, 0.04, 0.0], saturation: 0.2, contrast: 0.1 },
	{ type: "filter-ocean", name: "Océano", group: "Naturaleza", warmth: -0.3, highlights: [0.0, 0.04, 0.08], saturation: 0.2 },
	{ type: "filter-tropical", name: "Tropical", group: "Naturaleza", saturation: 0.45, highlights: [0.0, 0.05, 0.06], warmth: 0.1, contrast: 0.1 },
	{ type: "filter-mountain", name: "Montaña", group: "Naturaleza", warmth: -0.2, contrast: 0.2, saturation: 0.1, highlights: [0.0, 0.02, 0.05] },
	{ type: "filter-spring", name: "Primavera", group: "Naturaleza", brightness: 0.05, saturation: 0.3, highlights: [0.03, 0.04, 0.0], fade: 0.05 },
	{ type: "filter-snow", name: "Nevado", group: "Naturaleza", brightness: 0.08, warmth: -0.35, contrast: 0.1, saturation: -0.1 },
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
		params: [percent("intensity", "Intensidad", 100)],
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
		name: "Ajustes",
		category: "adjust",
		group: "Básicas",
		shader: "adjust",
		animated: true,
		keywords: ["brightness", "contrast", "saturation", "exposure", "temperature", "color correction"],
		params: [
			percent("brightness", "Brillo", 0, { min: -100, max: 100 }),
			percent("contrast", "Contraste", 0, { min: -100, max: 100 }),
			percent("saturation", "Saturación", 0, { min: -100, max: 100 }),
			percent("exposure", "Exposición", 0, { min: -100, max: 100 }),
			percent("temperature", "Temperatura", 0, { min: -100, max: 100 }),
			percent("tint", "Matiz", 0, { min: -100, max: 100 }),
			percent("highlights", "Luces", 0, { min: -100, max: 100 }),
			percent("shadows", "Sombras", 0, { min: -100, max: 100 }),
			{ key: "hue", label: "Tono", type: "number", default: 0, min: -180, max: 180, step: 1 },
			percent("vibrance", "Intensidad del color", 0, { min: -100, max: 100 }),
			percent("fade", "Fundido", 0),
			percent("vignette", "Viñeta", 0),
			percent("sharpen", "Nitidez", 0),
			percent("grain", "Grano", 0),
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
	{ type: "adjust-auto", name: "Mejora automática", group: "Preajustes", values: { contrast: 12, saturation: 15, vibrance: 20, sharpen: 25, highlights: -10, shadows: 10 } },
	{ type: "adjust-brighten", name: "Iluminar", group: "Preajustes", values: { exposure: 20, shadows: 20 } },
	{ type: "adjust-boost", name: "Realzar color", group: "Preajustes", values: { saturation: 25, vibrance: 35 } },
	{ type: "adjust-warm", name: "Calentar", group: "Preajustes", values: { temperature: 40, tint: 5 } },
	{ type: "adjust-cool", name: "Enfriar", group: "Preajustes", values: { temperature: -40 } },
	{ type: "adjust-crisp", name: "Nítido", group: "Preajustes", values: { contrast: 20, sharpen: 50 } },
	{ type: "adjust-matte", name: "Mate", group: "Preajustes", values: { fade: 35, contrast: -10 } },
	{ type: "adjust-hdr", name: "HDR", group: "Preajustes", values: { highlights: -40, shadows: 45, contrast: 15, vibrance: 25, sharpen: 30 } },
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
