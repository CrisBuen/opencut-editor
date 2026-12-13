import type { RetimeCurvePoint } from "@/timeline";

export interface SpeedCurvePreset {
	id: string;
	name: string;
	points: RetimeCurvePoint[];
}

/** Speed ramps: y is the speed multiplier along the clip (x 0..1). */
export const SPEED_CURVE_PRESETS: SpeedCurvePreset[] = [
	{
		id: "custom",
		name: "Personalizado",
		points: [
			{ x: 0, y: 1 },
			{ x: 0.25, y: 1 },
			{ x: 0.5, y: 1 },
			{ x: 0.75, y: 1 },
			{ x: 1, y: 1 },
		],
	},
	{
		id: "montage",
		name: "Montaje",
		points: [
			{ x: 0, y: 1 },
			{ x: 0.2, y: 3 },
			{ x: 0.42, y: 0.5 },
			{ x: 0.6, y: 0.5 },
			{ x: 0.8, y: 3 },
			{ x: 1, y: 1 },
		],
	},
	{
		id: "hero",
		name: "Héroe",
		points: [
			{ x: 0, y: 3 },
			{ x: 0.3, y: 3 },
			{ x: 0.42, y: 0.3 },
			{ x: 0.58, y: 0.3 },
			{ x: 0.7, y: 3 },
			{ x: 1, y: 3 },
		],
	},
	{
		id: "bullet",
		name: "Bala",
		points: [
			{ x: 0, y: 4 },
			{ x: 0.35, y: 4 },
			{ x: 0.5, y: 0.2 },
			{ x: 0.65, y: 4 },
			{ x: 1, y: 4 },
		],
	},
	{
		id: "jump-cut",
		name: "Salto",
		points: [
			{ x: 0, y: 1 },
			{ x: 0.4, y: 1 },
			{ x: 0.5, y: 8 },
			{ x: 0.6, y: 1 },
			{ x: 1, y: 1 },
		],
	},
	{
		id: "flash-in",
		name: "Flash de entrada",
		points: [
			{ x: 0, y: 6 },
			{ x: 0.3, y: 6 },
			{ x: 0.5, y: 1 },
			{ x: 1, y: 1 },
		],
	},
	{
		id: "flash-out",
		name: "Flash de salida",
		points: [
			{ x: 0, y: 1 },
			{ x: 0.5, y: 1 },
			{ x: 0.7, y: 6 },
			{ x: 1, y: 6 },
		],
	},
	{
		id: "slow-mo-mid",
		name: "Cámara lenta",
		points: [
			{ x: 0, y: 1 },
			{ x: 0.35, y: 0.35 },
			{ x: 0.65, y: 0.35 },
			{ x: 1, y: 1 },
		],
	},
	{
		id: "ramp-up",
		name: "Acelerar",
		points: [
			{ x: 0, y: 0.5 },
			{ x: 1, y: 4 },
		],
	},
	{
		id: "ramp-down",
		name: "Frenar",
		points: [
			{ x: 0, y: 4 },
			{ x: 1, y: 0.5 },
		],
	},
];
