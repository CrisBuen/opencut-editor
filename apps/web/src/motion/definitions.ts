import { DefinitionRegistry } from "@/params/registry";
import type {
	ClipAnimationDefinition,
	MotionSample,
	TransitionDefinition,
} from "./types";

// ── Easing ──────────────────────────────────────────────────────────────
export const ease = {
	outCubic: (t: number) => 1 - (1 - t) ** 3,
	inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
	outBack: (t: number) => {
		const c1 = 1.70158;
		const c3 = c1 + 1;
		return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
	},
	outElastic: (t: number) => {
		if (t === 0 || t === 1) return t;
		return 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
	},
	outBounce: (t: number) => {
		const n1 = 7.5625;
		const d1 = 2.75;
		if (t < 1 / d1) return n1 * t * t;
		if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
		if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
		return n1 * (t -= 2.625 / d1) * t + 0.984375;
	},
};

const IN_OUT = ["in", "out"] as const;

function fadeWith(p: number, sample: MotionSample): MotionSample {
	return { opacity: Math.min(1, p * 1.6), ...sample };
}

// ── In / Out animations ─────────────────────────────────────────────────
const inOutAnimations: ClipAnimationDefinition[] = [
	{ type: "fade", name: "Fundido", kinds: [...IN_OUT], sample: (p) => ({ opacity: p }) },
	{
		type: "zoom-in",
		name: "Acercar",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: 0.4 + 0.6 * ease.outCubic(p) }),
	},
	{
		type: "zoom-out",
		name: "Alejar",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: 1.8 - 0.8 * ease.outCubic(p) }),
	},
	{
		type: "slide-left",
		name: "Deslizar izquierda",
		kinds: [...IN_OUT],
		sample: (p) => ({ dx: (1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-right",
		name: "Deslizar derecha",
		kinds: [...IN_OUT],
		sample: (p) => ({ dx: -(1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-up",
		name: "Deslizar arriba",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: (1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-down",
		name: "Deslizar abajo",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: -(1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "pop",
		name: "Aparecer",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: Math.max(0.01, ease.outBack(p)) }),
	},
	{
		type: "bounce",
		name: "Rebote",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: -(1 - ease.outBounce(p)) * 0.6, opacity: Math.min(1, p * 4) }),
	},
	{
		type: "elastic",
		name: "Elástico",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: Math.max(0.01, ease.outElastic(p)) }),
	},
	{
		type: "spin",
		name: "Girar",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outCubic(p)) * -360, scale: 0.3 + 0.7 * ease.outCubic(p) }),
	},
	{
		type: "rotate",
		name: "Rotar",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outCubic(p)) * 90 }),
	},
	{
		type: "swing",
		name: "Balanceo",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outElastic(p)) * 25 }),
	},
	{
		type: "drop",
		name: "Caer",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { dy: -(1 - ease.outBack(p)) * 0.4, scale: 1.2 - 0.2 * p }),
	},
	{
		type: "blur",
		name: "Desenfoque",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 1, progress: p } }),
	},
	{
		type: "wipe-right",
		name: "Barrido derecha",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 2, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-left",
		name: "Barrido izquierda",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 3, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-up",
		name: "Barrido arriba",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 4, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-down",
		name: "Barrido abajo",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 5, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "glitch",
		name: "Glitch",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 6, progress: p } }),
	},
	{
		type: "flicker",
		name: "Parpadeo",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 7, progress: p } }),
	},
	{
		type: "pixelate",
		name: "Pixelar",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 8, progress: p } }),
	},
	{ type: "fade-zoom", name: "Fundido con zoom", kinds: [...IN_OUT], sample: (p) => ({ opacity: p, scale: 1.15 - 0.15 * ease.outCubic(p) }) },
	{ type: "rise", name: "Subir suave", kinds: [...IN_OUT], sample: (p) => ({ opacity: p, dy: (1 - ease.outCubic(p)) * 0.15 }) },
	{ type: "sink", name: "Bajar suave", kinds: [...IN_OUT], sample: (p) => ({ opacity: p, dy: -(1 - ease.outCubic(p)) * 0.15 }) },
	{ type: "slide-up-left", name: "Diagonal arriba izq.", kinds: [...IN_OUT], sample: (p) => ({ dx: (1 - ease.outCubic(p)), dy: (1 - ease.outCubic(p)) }) },
	{ type: "slide-up-right", name: "Diagonal arriba der.", kinds: [...IN_OUT], sample: (p) => ({ dx: -(1 - ease.outCubic(p)), dy: (1 - ease.outCubic(p)) }) },
	{ type: "slide-down-left", name: "Diagonal abajo izq.", kinds: [...IN_OUT], sample: (p) => ({ dx: (1 - ease.outCubic(p)), dy: -(1 - ease.outCubic(p)) }) },
	{ type: "slide-down-right", name: "Diagonal abajo der.", kinds: [...IN_OUT], sample: (p) => ({ dx: -(1 - ease.outCubic(p)), dy: -(1 - ease.outCubic(p)) }) },
	{ type: "roll-left", name: "Rodar izquierda", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { dx: (1 - ease.outCubic(p)) * 0.8, rotate: (1 - ease.outCubic(p)) * 180 }) },
	{ type: "roll-right", name: "Rodar derecha", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { dx: -(1 - ease.outCubic(p)) * 0.8, rotate: -(1 - ease.outCubic(p)) * 180 }) },
	{ type: "spiral", name: "Espiral", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { rotate: (1 - ease.outCubic(p)) * 720, scale: Math.max(0.01, ease.outCubic(p)) }) },
	{ type: "shake-in", name: "Temblor", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { dx: Math.sin(p * 40) * 0.04 * (1 - p) }) },
	{ type: "rubber", name: "Goma", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { scale: Math.max(0.01, 1 + Math.sin(p * Math.PI * 3) * 0.25 * (1 - p) - (1 - p) * 0.3) }) },
	{ type: "tilt", name: "Inclinar", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { rotate: (1 - ease.outBack(p)) * -20, dy: (1 - ease.outCubic(p)) * 0.1 }) },
	{ type: "zoom-spin", name: "Zoom giratorio", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { scale: 2.5 - 1.5 * ease.outCubic(p), rotate: (1 - ease.outCubic(p)) * 90 }) },
	{ type: "rgb-split", name: "Separar RGB", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 9, progress: ease.outCubic(p) } }) },
	{ type: "circle-reveal", name: "Círculo", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 10, progress: ease.inOutCubic(p) } }) },
	{ type: "swirl", name: "Remolino", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 11, progress: ease.outCubic(p) } }) },
	{ type: "wipe-diagonal", name: "Barrido diagonal", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 12, progress: ease.inOutCubic(p) } }) },
	{ type: "blinds", name: "Persianas", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 13, progress: p } }) },
	{ type: "dissolve-noise", name: "Disolver", kinds: [...IN_OUT], sample: (p) => ({ shader: { kind: 14, progress: p } }) },
	{ type: "zoom-blur", name: "Zoom desenfocado", kinds: [...IN_OUT], sample: (p) => fadeWith(p, { scale: 1.3 - 0.3 * ease.outCubic(p), shader: { kind: 15, progress: ease.outCubic(p) } }) },
];

// ── Loop (combo) animations ─────────────────────────────────────────────
const TAU = Math.PI * 2;
const loopAnimations: ClipAnimationDefinition[] = [
	{ type: "pulse", name: "Pulso", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.06 * Math.sin(p * TAU) }) },
	{ type: "heartbeat", name: "Latido", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.1 * Math.max(0, Math.sin(p * TAU * 2)) ** 8 }) },
	{ type: "float", name: "Flotar", kinds: ["loop"], sample: (p) => ({ dy: 0.02 * Math.sin(p * TAU) }) },
	{ type: "sway", name: "Vaivén", kinds: ["loop"], sample: (p) => ({ rotate: 6 * Math.sin(p * TAU) }) },
	{ type: "wiggle", name: "Meneo", kinds: ["loop"], sample: (p) => ({ rotate: 4 * Math.sin(p * TAU * 4), dx: 0.005 * Math.sin(p * TAU * 3) }) },
	{ type: "spin-loop", name: "Girar", kinds: ["loop"], sample: (p) => ({ rotate: p * 360 }) },
	{ type: "jelly", name: "Gelatina", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.05 * Math.sin(p * TAU * 2) }) },
	{ type: "ken-burns", name: "Ken Burns", kinds: ["loop"], sample: (p) => ({ scale: 1.0 + 0.15 * p, dx: 0.03 * p }) },
	{ type: "blink", name: "Parpadear", kinds: ["loop"], sample: (p) => ({ opacity: p < 0.5 ? 1 : 0.15 }) },
	{ type: "breathe", name: "Respirar", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.03 * Math.sin(p * TAU) }) },
	{ type: "shake-loop", name: "Temblor", kinds: ["loop"], sample: (p) => ({ dx: 0.006 * Math.sin(p * TAU * 9), dy: 0.006 * Math.cos(p * TAU * 7) }) },
	{ type: "pendulum", name: "Péndulo", kinds: ["loop"], sample: (p) => ({ rotate: 12 * Math.sin(p * TAU), dy: 0.01 * Math.abs(Math.cos(p * TAU)) }) },
	{ type: "hop", name: "Saltar", kinds: ["loop"], sample: (p) => ({ dy: 0.05 * Math.abs(Math.sin(p * TAU)) }) },
	{ type: "zoom-pulse", name: "Zoom rítmico", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.12 * Math.max(0, Math.sin(p * TAU)) ** 4 }) },
	{ type: "slow-zoom-out", name: "Alejar lento", kinds: ["loop"], sample: (p) => ({ scale: 1.15 - 0.15 * p }) },
	{ type: "spin-reverse", name: "Girar al revés", kinds: ["loop"], sample: (p) => ({ rotate: -p * 360 }) },
	{ type: "orbit", name: "Órbita", kinds: ["loop"], sample: (p) => ({ dx: 0.02 * Math.cos(p * TAU), dy: 0.02 * Math.sin(p * TAU) }) },
	{ type: "flash-loop", name: "Destellar", kinds: ["loop"], sample: (p) => ({ opacity: 0.55 + 0.45 * Math.cos(p * TAU) }) },
	{ type: "drift", name: "Deriva", kinds: ["loop"], sample: (p) => ({ dx: 0.015 * Math.sin(p * TAU), rotate: 2 * Math.sin(p * TAU * 0.5) }) },
];

export const clipAnimationsRegistry = new DefinitionRegistry<string, ClipAnimationDefinition>(
	"clip animation",
);

// ── Transitions ─────────────────────────────────────────────────────────
const transitions: TransitionDefinition[] = [
	// Básicas
	{ type: "dissolve", name: "Disolver", group: "Básicas", shaderKind: 0, defaultDuration: 0.5 },
	{ type: "fade-black", name: "Fundido a negro", group: "Básicas", shaderKind: 1, defaultDuration: 0.8 },
	{ type: "fade-white", name: "Fundido a blanco", group: "Básicas", shaderKind: 2, defaultDuration: 0.8 },
	{ type: "flash", name: "Destello", group: "Básicas", shaderKind: 15, defaultDuration: 0.4 },
	{ type: "blur", name: "Desenfoque", group: "Básicas", shaderKind: 12, defaultDuration: 0.6 },
	{ type: "noise-dissolve", name: "Disolver ruido", group: "Básicas", shaderKind: 31, defaultDuration: 0.6 },
	{ type: "film-burn", name: "Quemado de película", group: "Básicas", shaderKind: 43, defaultDuration: 0.8 },
	// Barridos
	{ type: "wipe-left", name: "Barrido izquierda", group: "Barridos", shaderKind: 3, defaultDuration: 0.6 },
	{ type: "wipe-right", name: "Barrido derecha", group: "Barridos", shaderKind: 4, defaultDuration: 0.6 },
	{ type: "wipe-up", name: "Barrido arriba", group: "Barridos", shaderKind: 5, defaultDuration: 0.6 },
	{ type: "wipe-down", name: "Barrido abajo", group: "Barridos", shaderKind: 6, defaultDuration: 0.6 },
	{ type: "diagonal", name: "Diagonal", group: "Barridos", shaderKind: 17, defaultDuration: 0.6 },
	{ type: "wave-wipe", name: "Barrido ondulado", group: "Barridos", shaderKind: 33, defaultDuration: 0.7 },
	{ type: "clock", name: "Reloj", group: "Barridos", shaderKind: 27, defaultDuration: 0.8 },
	{ type: "split-vertical", name: "Abrir vertical", group: "Barridos", shaderKind: 29, defaultDuration: 0.6 },
	{ type: "split-horizontal", name: "Abrir horizontal", group: "Barridos", shaderKind: 30, defaultDuration: 0.6 },
	{ type: "doors", name: "Puertas", group: "Barridos", shaderKind: 18, defaultDuration: 0.8 },
	{ type: "blinds-h", name: "Persianas", group: "Barridos", shaderKind: 24, defaultDuration: 0.7 },
	{ type: "blinds-v", name: "Persianas verticales", group: "Barridos", shaderKind: 25, defaultDuration: 0.7 },
	{ type: "stripes", name: "Rayas diagonales", group: "Barridos", shaderKind: 36, defaultDuration: 0.7 },
	{ type: "radial-blinds", name: "Abanico", group: "Barridos", shaderKind: 51, defaultDuration: 0.7 },
	// Formas
	{ type: "circle", name: "Círculo", group: "Formas", shaderKind: 11, defaultDuration: 0.7 },
	{ type: "heart", name: "Corazón", group: "Formas", shaderKind: 22, defaultDuration: 0.8 },
	{ type: "star", name: "Estrella", group: "Formas", shaderKind: 50, defaultDuration: 0.8 },
	{ type: "diamond", name: "Rombo", group: "Formas", shaderKind: 23, defaultDuration: 0.7 },
	{ type: "iris-box", name: "Cuadrado", group: "Formas", shaderKind: 28, defaultDuration: 0.7 },
	{ type: "checkerboard", name: "Tablero", group: "Formas", shaderKind: 26, defaultDuration: 0.8 },
	{ type: "squares", name: "Cuadros aleatorios", group: "Formas", shaderKind: 32, defaultDuration: 0.7 },
	{ type: "spiral", name: "Espiral", group: "Formas", shaderKind: 35, defaultDuration: 0.9 },
	{ type: "ink", name: "Tinta", group: "Formas", shaderKind: 34, defaultDuration: 0.9 },
	// Deslizar
	{ type: "push-left", name: "Empujar izquierda", group: "Deslizar", shaderKind: 7, defaultDuration: 0.5 },
	{ type: "push-right", name: "Empujar derecha", group: "Deslizar", shaderKind: 8, defaultDuration: 0.5 },
	{ type: "push-up", name: "Empujar arriba", group: "Deslizar", shaderKind: 20, defaultDuration: 0.5 },
	{ type: "push-down", name: "Empujar abajo", group: "Deslizar", shaderKind: 21, defaultDuration: 0.5 },
	{ type: "whip-left", name: "Barrido rápido izq.", group: "Deslizar", shaderKind: 37, defaultDuration: 0.4 },
	{ type: "whip-right", name: "Barrido rápido der.", group: "Deslizar", shaderKind: 38, defaultDuration: 0.4 },
	{ type: "drop-bounce", name: "Caída con rebote", group: "Deslizar", shaderKind: 46, defaultDuration: 0.9 },
	{ type: "cube", name: "Cubo", group: "Deslizar", shaderKind: 44, defaultDuration: 0.7 },
	{ type: "flip", name: "Voltear", group: "Deslizar", shaderKind: 45, defaultDuration: 0.6 },
	// Cámara
	{ type: "zoom-in", name: "Acercar", group: "Cámara", shaderKind: 9, defaultDuration: 0.6 },
	{ type: "zoom-out", name: "Alejar", group: "Cámara", shaderKind: 10, defaultDuration: 0.6 },
	{ type: "zoom-blur", name: "Zoom desenfocado", group: "Cámara", shaderKind: 49, defaultDuration: 0.5 },
	{ type: "zoom-spin", name: "Zoom giratorio", group: "Cámara", shaderKind: 41, defaultDuration: 0.6 },
	{ type: "spin", name: "Girar", group: "Cámara", shaderKind: 13, defaultDuration: 0.7 },
	{ type: "swirl", name: "Remolino", group: "Cámara", shaderKind: 19, defaultDuration: 0.8 },
	{ type: "shake", name: "Sacudida", group: "Cámara", shaderKind: 47, defaultDuration: 0.5 },
	{ type: "stretch", name: "Estirar", group: "Cámara", shaderKind: 42, defaultDuration: 0.5 },
	// Efectos
	{ type: "glitch", name: "Glitch", group: "Efectos", shaderKind: 14, defaultDuration: 0.5 },
	{ type: "glitch-blocks", name: "Bloques glitch", group: "Efectos", shaderKind: 48, defaultDuration: 0.6 },
	{ type: "rgb-split", name: "Separar RGB", group: "Efectos", shaderKind: 40, defaultDuration: 0.5 },
	{ type: "pixelate", name: "Pixelar", group: "Efectos", shaderKind: 16, defaultDuration: 0.6 },
	{ type: "ripple", name: "Onda de agua", group: "Efectos", shaderKind: 39, defaultDuration: 0.8 },
];

export const transitionsRegistry = new DefinitionRegistry<string, TransitionDefinition>(
	"transition",
);

let registered = false;
export function registerDefaultMotion(): void {
	if (registered) return;
	registered = true;
	for (const definition of [...inOutAnimations, ...loopAnimations]) {
		clipAnimationsRegistry.register({ key: definition.type, definition });
	}
	for (const definition of transitions) {
		transitionsRegistry.register({ key: definition.type, definition });
	}
}
registerDefaultMotion();
