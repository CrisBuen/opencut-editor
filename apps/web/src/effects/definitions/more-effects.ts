import type { ParamDefinition } from "@/params";
import { defineGenericEffect, percent } from "@/effects/generic";
import type { EffectDefinition } from "@/effects/types";

// Effects built on the multi-mode shaders: particles, distort, stylize, light, frame.
const P = 0.01;

function number(key: string, label: string, def: number, min: number, max: number, step = 1): ParamDefinition {
	return { key, label, type: "number", default: def, min, max, step };
}
function color(key: string, label: string, def: string): ParamDefinition {
	return { key, label, type: "color", default: def };
}

// ── Partículas ──────────────────────────────────────────────────────────
const PARTICLES: Array<[string, string, number, string, number, number, number, string[]]> = [
	// type, nombre, modo, color, densidad, velocidad, tamaño, palabras clave
	["snow", "Nieve", 0, "#ffffff", 45, 30, 40, ["nieve", "invierno", "navidad"]],
	["rain", "Lluvia", 1, "#ffffff", 70, 60, 50, ["lluvia", "tormenta"]],
	["hearts", "Corazones", 2, "#ffffff", 30, 25, 50, ["amor", "san valentín", "love"]],
	["sparkles", "Destellos", 3, "#ffffff", 35, 20, 50, ["brillo", "estrellas", "magia"]],
	["bubbles", "Burbujas", 4, "#ffffff", 30, 25, 60, ["burbujas", "agua"]],
	["confetti", "Confeti", 5, "#ffffff", 55, 40, 45, ["fiesta", "cumpleaños", "celebrar"]],
	["bokeh", "Bokeh", 6, "#ffffff", 40, 15, 80, ["luces", "desenfoque", "noche"]],
	["dust", "Polvo", 7, "#ffffff", 35, 10, 25, ["polvo", "partículas"]],
	["fireflies", "Luciérnagas", 8, "#ffffff", 30, 15, 60, ["noche", "bosque", "magia"]],
];

const particleEffects = PARTICLES.map(([type, name, mode, tint, density, speed, size, keywords]) =>
	defineGenericEffect({
		type: `particles-${type}`,
		name,
		group: "Partículas",
		shader: "particles",
		animated: true,
		keywords,
		params: [
			percent("density", "Cantidad", density),
			percent("speed", "Velocidad", speed),
			percent("size", "Tamaño", size),
			color("tint", "Color", tint),
			percent("opacity", "Opacidad", 100),
		],
		slots: [
			{ constant: mode },
			{ param: "density", scale: P },
			{ param: "speed", scale: P },
			{ param: "size", scale: P },
			{ color: "tint" },
			{ param: "opacity", scale: P },
		],
	}),
);

// ── Distorsión ──────────────────────────────────────────────────────────
const DISTORT: Array<[string, string, number, number, number, boolean, string[]]> = [
	// type, nombre, modo, intensidad, número, animado, palabras clave
	["spin-blur", "Desenfoque giratorio", 0, 40, 1, false, ["giro", "rotación"]],
	["water-ripple", "Ondas de agua", 1, 60, 1, true, ["agua", "ondas"]],
	["heat-haze", "Calor", 2, 60, 1, true, ["calor", "espejismo", "desierto"]],
	["bulge", "Abultar", 3, 70, 1, false, ["lupa", "ojo de pez", "abultar"]],
	["pinch", "Pellizcar", 4, 70, 1, false, ["pellizco", "encoger"]],
	["tiles", "Mosaico repetido", 5, 0, 3, false, ["repetir", "cuadrícula", "grid"]],
	["scroll-split", "Franjas en movimiento", 6, 50, 6, true, ["franjas", "desplazar"]],
	["jelly", "Gelatina", 7, 60, 1, true, ["ondular", "tambaleo"]],
	["radial-blur", "Desenfoque radial", 8, 50, 1, false, ["zoom", "velocidad"]],
	["shatter", "Cristal roto", 9, 50, 6, false, ["roto", "cristal", "fragmentos"]],
];

const distortEffects = DISTORT.map(([type, name, mode, amount, count, animated, keywords]) =>
	defineGenericEffect({
		type: `distort-${type}`,
		name,
		group: "Distorsión",
		shader: "distort",
		animated,
		keywords,
		params: [
			percent("amount", "Intensidad", amount),
			percent("speed", "Velocidad", 40),
			percent("x", "Centro X", 50),
			percent("y", "Centro Y", 50),
			number("count", "Divisiones", count, 1, 12),
		],
		slots: [
			{ constant: mode },
			{ param: "amount", scale: P * (mode === 3 || mode === 4 ? 1.5 : 1) },
			{ param: "speed", scale: P },
			{ param: "x", scale: P },
			{ param: "y", scale: P },
			{ param: "count" },
		],
	}),
);

// ── Estilos ─────────────────────────────────────────────────────────────
const STYLES: Array<[string, string, number, string[]]> = [
	["cartoon", "Dibujo animado", 0, ["cartoon", "caricatura", "cómic"]],
	["oil-paint", "Pintura al óleo", 1, ["pintura", "óleo", "arte"]],
	["emboss", "Relieve", 2, ["relieve", "metal"]],
	["thermal", "Cámara térmica", 3, ["térmica", "calor", "infrarrojo"]],
	["night-vision", "Visión nocturna", 4, ["noche", "militar", "verde"]],
	["hex-mosaic", "Mosaico hexagonal", 5, ["hexágono", "panal"]],
	["crosshatch", "Tinta cruzada", 6, ["tinta", "boceto", "dibujo"]],
	["color-pop", "Color selectivo", 7, ["selectivo", "un color", "blanco y negro"]],
	["cross-process", "Proceso cruzado", 8, ["revelado", "analógico"]],
	["color-pencil", "Lápices de color", 9, ["lápiz", "dibujo", "boceto"]],
	["crt", "Televisión CRT", 10, ["tv", "antiguo", "pantalla"]],
	["dither", "Dither retro", 11, ["8 bits", "retro", "consola"]],
	["watercolor", "Acuarela", 12, ["acuarela", "pintura"]],
	["pop-art", "Pop art", 13, ["pop", "cómic", "warhol"]],
];

const styleEffects = STYLES.map(([type, name, mode, keywords]) =>
	defineGenericEffect({
		type: `style-${type}`,
		name,
		group: "Estilos",
		shader: "stylize",
		animated: mode === 4,
		keywords,
		params: [
			percent("amount", "Intensidad", 100),
			...(mode === 7
				? [number("hue", "Tono a conservar", 0, 0, 360), percent("tolerance", "Tolerancia", 15)]
				: []),
			...(mode === 0 || mode === 5 || mode === 11
				? [number("levels", mode === 5 ? "Tamaño" : "Niveles", mode === 5 ? 4 : 5, 2, 16)]
				: []),
		],
		slots: [
			{ constant: mode },
			{ param: "amount", scale: P },
			...(mode === 7 ? [{ param: "hue", scale: 1 / 360 }, { param: "tolerance", scale: P }] : [{ constant: 0 }, { constant: 0 }]),
			...(mode === 0 || mode === 5 || mode === 11 ? [{ param: "levels" }] : [{ constant: 5 }]),
		],
	}),
);

// ── Luces ───────────────────────────────────────────────────────────────
const LIGHTS: Array<[string, string, number, string, number, number, boolean, string[]]> = [
	["lens-flare", "Destello de lente", 0, "#ffd9a0", 25, 25, false, ["flare", "sol", "lente"]],
	["light-rays", "Rayos de luz", 1, "#fff1c4", 50, 10, true, ["rayos", "sol", "divino"]],
	["rainbow", "Arcoíris", 2, "#ffffff", 50, 50, false, ["arcoíris", "colores"]],
	["shine", "Brillo deslizante", 3, "#ffffff", 50, 50, true, ["brillo", "reflejo", "shine"]],
	["neon-border", "Borde neón", 4, "#00e5ff", 50, 50, true, ["neón", "marco", "borde"]],
	["sun-glow", "Resplandor solar", 5, "#ffb15c", 30, 20, false, ["sol", "atardecer", "cálido"]],
	["disco", "Luces disco", 6, "#ffffff", 50, 50, true, ["fiesta", "discoteca", "colores"]],
	["lightning", "Relámpago", 7, "#dfe9ff", 50, 60, true, ["rayo", "tormenta", "flash"]],
];

const lightEffects = LIGHTS.map(([type, name, mode, tint, x, y, animated, keywords]) =>
	defineGenericEffect({
		type: `light-${type}`,
		name,
		group: "Luces",
		shader: "light",
		animated,
		keywords,
		params: [
			percent("intensity", "Intensidad", 80),
			percent("speed", "Velocidad", 40),
			percent("x", "Posición X", x),
			percent("y", "Posición Y", y),
			color("tint", "Color", tint),
		],
		slots: [
			{ constant: mode },
			{ param: "intensity", scale: P },
			{ param: "speed", scale: P },
			{ param: "x", scale: P },
			{ param: "y", scale: P },
			{ color: "tint" },
		],
	}),
);

// ── Marcos ──────────────────────────────────────────────────────────────
const FRAMES: Array<[string, string, number, number, number, string, boolean, string[]]> = [
	["rounded", "Esquinas redondeadas", 0, 0, 20, "#000000", false, ["redondo", "esquinas"]],
	["border", "Borde", 1, 15, 10, "#ffffff", false, ["borde", "marco"]],
	["blur-fill", "Fondo desenfocado", 2, 30, 50, "#000000", false, ["fondo", "vertical", "relleno"]],
	["film-frame", "Cinta de película", 3, 30, 0, "#000000", true, ["película", "cine", "35mm"]],
	["polaroid", "Polaroid", 4, 40, 0, "#f7f5ef", false, ["foto", "instantánea", "marco"]],
];

const frameEffects = FRAMES.map(([type, name, mode, size, radius, tint, animated, keywords]) =>
	defineGenericEffect({
		type: `frame-${type}`,
		name,
		group: "Marcos",
		shader: "frame",
		animated,
		keywords,
		params: [
			percent("size", "Tamaño", size),
			percent("radius", mode === 2 ? "Desenfoque" : "Redondeo", radius),
			color("tint", "Color", tint),
		],
		slots: [
			{ constant: mode },
			{ param: "size", scale: P },
			{ param: "radius", scale: P },
			{ color: "tint" },
		],
	}),
);

export const moreEffectDefinitions: EffectDefinition[] = [
	...particleEffects,
	...lightEffects,
	...distortEffects,
	...styleEffects,
	...frameEffects,
];
