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
	{ type: "fade", name: "Fade", kinds: [...IN_OUT], sample: (p) => ({ opacity: p }) },
	{
		type: "zoom-in",
		name: "Zoom In",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: 0.4 + 0.6 * ease.outCubic(p) }),
	},
	{
		type: "zoom-out",
		name: "Zoom Out",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: 1.8 - 0.8 * ease.outCubic(p) }),
	},
	{
		type: "slide-left",
		name: "Slide Left",
		kinds: [...IN_OUT],
		sample: (p) => ({ dx: (1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-right",
		name: "Slide Right",
		kinds: [...IN_OUT],
		sample: (p) => ({ dx: -(1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-up",
		name: "Slide Up",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: (1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "slide-down",
		name: "Slide Down",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: -(1 - ease.outCubic(p)) * 1.0 }),
	},
	{
		type: "pop",
		name: "Pop",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: Math.max(0.01, ease.outBack(p)) }),
	},
	{
		type: "bounce",
		name: "Bounce",
		kinds: [...IN_OUT],
		sample: (p) => ({ dy: -(1 - ease.outBounce(p)) * 0.6, opacity: Math.min(1, p * 4) }),
	},
	{
		type: "elastic",
		name: "Elastic",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { scale: Math.max(0.01, ease.outElastic(p)) }),
	},
	{
		type: "spin",
		name: "Spin",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outCubic(p)) * -360, scale: 0.3 + 0.7 * ease.outCubic(p) }),
	},
	{
		type: "rotate",
		name: "Rotate",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outCubic(p)) * 90 }),
	},
	{
		type: "swing",
		name: "Swing",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { rotate: (1 - ease.outElastic(p)) * 25 }),
	},
	{
		type: "drop",
		name: "Drop",
		kinds: [...IN_OUT],
		sample: (p) => fadeWith(p, { dy: -(1 - ease.outBack(p)) * 0.4, scale: 1.2 - 0.2 * p }),
	},
	{
		type: "blur",
		name: "Blur",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 1, progress: p } }),
	},
	{
		type: "wipe-right",
		name: "Wipe Right",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 2, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-left",
		name: "Wipe Left",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 3, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-up",
		name: "Wipe Up",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 4, progress: ease.inOutCubic(p) } }),
	},
	{
		type: "wipe-down",
		name: "Wipe Down",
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
		name: "Flicker",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 7, progress: p } }),
	},
	{
		type: "pixelate",
		name: "Pixelate",
		kinds: [...IN_OUT],
		sample: (p) => ({ shader: { kind: 8, progress: p } }),
	},
];

// ── Loop (combo) animations ─────────────────────────────────────────────
const TAU = Math.PI * 2;
const loopAnimations: ClipAnimationDefinition[] = [
	{ type: "pulse", name: "Pulse", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.06 * Math.sin(p * TAU) }) },
	{ type: "heartbeat", name: "Heartbeat", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.1 * Math.max(0, Math.sin(p * TAU * 2)) ** 8 }) },
	{ type: "float", name: "Float", kinds: ["loop"], sample: (p) => ({ dy: 0.02 * Math.sin(p * TAU) }) },
	{ type: "sway", name: "Sway", kinds: ["loop"], sample: (p) => ({ rotate: 6 * Math.sin(p * TAU) }) },
	{ type: "wiggle", name: "Wiggle", kinds: ["loop"], sample: (p) => ({ rotate: 4 * Math.sin(p * TAU * 4), dx: 0.005 * Math.sin(p * TAU * 3) }) },
	{ type: "spin-loop", name: "Spin", kinds: ["loop"], sample: (p) => ({ rotate: p * 360 }) },
	{ type: "jelly", name: "Jelly", kinds: ["loop"], sample: (p) => ({ scale: 1 + 0.05 * Math.sin(p * TAU * 2) }) },
	{ type: "ken-burns", name: "Ken Burns", kinds: ["loop"], sample: (p) => ({ scale: 1.0 + 0.15 * p, dx: 0.03 * p }) },
	{ type: "blink", name: "Blink", kinds: ["loop"], sample: (p) => ({ opacity: p < 0.5 ? 1 : 0.15 }) },
];

export const clipAnimationsRegistry = new DefinitionRegistry<string, ClipAnimationDefinition>(
	"clip animation",
);

// ── Transitions ─────────────────────────────────────────────────────────
const transitions: TransitionDefinition[] = [
	{ type: "dissolve", name: "Dissolve", group: "Basic", shaderKind: 0, defaultDuration: 0.5 },
	{ type: "fade-black", name: "Fade to Black", group: "Basic", shaderKind: 1, defaultDuration: 0.8 },
	{ type: "fade-white", name: "Fade to White", group: "Basic", shaderKind: 2, defaultDuration: 0.8 },
	{ type: "flash", name: "Flash", group: "Basic", shaderKind: 15, defaultDuration: 0.4 },
	{ type: "blur", name: "Blur", group: "Basic", shaderKind: 12, defaultDuration: 0.6 },
	{ type: "wipe-left", name: "Wipe Left", group: "Wipe", shaderKind: 3, defaultDuration: 0.6 },
	{ type: "wipe-right", name: "Wipe Right", group: "Wipe", shaderKind: 4, defaultDuration: 0.6 },
	{ type: "wipe-up", name: "Wipe Up", group: "Wipe", shaderKind: 5, defaultDuration: 0.6 },
	{ type: "wipe-down", name: "Wipe Down", group: "Wipe", shaderKind: 6, defaultDuration: 0.6 },
	{ type: "diagonal", name: "Diagonal", group: "Wipe", shaderKind: 17, defaultDuration: 0.6 },
	{ type: "circle", name: "Circle", group: "Wipe", shaderKind: 11, defaultDuration: 0.7 },
	{ type: "doors", name: "Doors Open", group: "Wipe", shaderKind: 18, defaultDuration: 0.8 },
	{ type: "push-left", name: "Push Left", group: "Slide", shaderKind: 7, defaultDuration: 0.5 },
	{ type: "push-right", name: "Push Right", group: "Slide", shaderKind: 8, defaultDuration: 0.5 },
	{ type: "push-up", name: "Push Up", group: "Slide", shaderKind: 20, defaultDuration: 0.5 },
	{ type: "push-down", name: "Push Down", group: "Slide", shaderKind: 21, defaultDuration: 0.5 },
	{ type: "zoom-in", name: "Zoom In", group: "Camera", shaderKind: 9, defaultDuration: 0.6 },
	{ type: "zoom-out", name: "Zoom Out", group: "Camera", shaderKind: 10, defaultDuration: 0.6 },
	{ type: "spin", name: "Spin", group: "Camera", shaderKind: 13, defaultDuration: 0.7 },
	{ type: "swirl", name: "Swirl", group: "Camera", shaderKind: 19, defaultDuration: 0.8 },
	{ type: "glitch", name: "Glitch", group: "Effects", shaderKind: 14, defaultDuration: 0.5 },
	{ type: "pixelate", name: "Pixelate", group: "Effects", shaderKind: 16, defaultDuration: 0.6 },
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
