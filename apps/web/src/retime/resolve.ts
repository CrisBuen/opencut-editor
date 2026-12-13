import type { RetimeConfig, RetimeCurve, RetimeCurvePoint } from "@/timeline";
import { clampRetimeRate } from "@/retime/rate";
// Mirrors TICKS_PER_SECOND from the wasm core; kept local so this module
// stays importable without initializing wasm (tests, workers).
const TICKS_PER_SECOND = 120_000;

/**
 * Curves store their span in timeline ticks. Callers working in seconds
 * (audio, waveforms) pass `inSeconds: true`; constant rates are unit-free.
 */
function unitScale(inSeconds?: boolean): number {
	return inSeconds ? TICKS_PER_SECOND : 1;
}

export const MIN_CURVE_SPEED = 0.1;
export const MAX_CURVE_SPEED = 10;

function getSafeRate({ rate }: { rate: number }): number {
	return clampRetimeRate({ rate });
}

function clampCurveSpeed(y: number): number {
	if (!Number.isFinite(y)) return 1;
	return Math.min(MAX_CURVE_SPEED, Math.max(MIN_CURVE_SPEED, y));
}

/** Sorted points covering x = 0 and x = 1. */
export function normalizeCurvePoints({
	points,
}: {
	points: RetimeCurvePoint[];
}): RetimeCurvePoint[] {
	const sorted = points
		.map((p) => ({ x: Math.min(1, Math.max(0, p.x)), y: clampCurveSpeed(p.y) }))
		.sort((a, b) => a.x - b.x);
	if (sorted.length === 0) return [{ x: 0, y: 1 }, { x: 1, y: 1 }];
	if (sorted[0].x > 0) sorted.unshift({ x: 0, y: sorted[0].y });
	const last = sorted[sorted.length - 1];
	if (last.x < 1) sorted.push({ x: 1, y: last.y });
	return sorted;
}

interface CurveModel {
	points: RetimeCurvePoint[];
	/** ∫0^x y for each point. */
	integrals: number[];
	total: number;
	/** Clip seconds of the whole curve. */
	clipSpan: number;
	/** Source seconds per unit of the y-integral. */
	scale: number;
}

const modelCache = new WeakMap<RetimeCurve, Map<number, CurveModel>>();

function getCurveModel({
	curve,
	rate,
}: {
	curve: RetimeCurve;
	rate: number;
}): CurveModel {
	let byRate = modelCache.get(curve);
	if (!byRate) {
		byRate = new Map();
		modelCache.set(curve, byRate);
	}
	const cached = byRate.get(rate);
	if (cached) return cached;

	const points = normalizeCurvePoints({ points: curve.points });
	const integrals = [0];
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1];
		const b = points[i];
		integrals.push(integrals[i - 1] + ((a.y + b.y) / 2) * (b.x - a.x));
	}
	const total = Math.max(1e-6, integrals[integrals.length - 1]);
	const span = Math.max(1e-6, curve.span);
	// source(u) = scale * I(u), with source(1) = span.
	const scale = span / total;
	const clipSpan = span / (rate * total);
	const model = { points, integrals, total, clipSpan, scale };
	byRate.set(rate, model);
	return model;
}

function curveSpeedAt({ model, u }: { model: CurveModel; u: number }): number {
	const { points } = model;
	if (u <= 0) return points[0].y;
	if (u >= 1) return points[points.length - 1].y;
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1];
		const b = points[i];
		if (u <= b.x) {
			const span = b.x - a.x;
			return span <= 0 ? b.y : a.y + ((b.y - a.y) * (u - a.x)) / span;
		}
	}
	return points[points.length - 1].y;
}

function curveIntegralAt({ model, u }: { model: CurveModel; u: number }): number {
	const { points, integrals, total } = model;
	if (u <= 0) return u * points[0].y;
	if (u >= 1) return total + (u - 1) * points[points.length - 1].y;
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1];
		const b = points[i];
		if (u <= b.x) {
			const yu = curveSpeedAt({ model, u });
			return integrals[i - 1] + ((a.y + yu) / 2) * (u - a.x);
		}
	}
	return total;
}

function curveInverseIntegral({
	model,
	value,
}: {
	model: CurveModel;
	value: number;
}): number {
	const { points, integrals, total } = model;
	if (value <= 0) return value / points[0].y;
	if (value >= total) return 1 + (value - total) / points[points.length - 1].y;
	for (let i = 1; i < points.length; i++) {
		if (value <= integrals[i]) {
			const a = points[i - 1];
			const b = points[i];
			const dx = b.x - a.x;
			if (dx <= 0) return a.x;
			const k = (b.y - a.y) / dx;
			const rest = value - integrals[i - 1];
			// rest = y0 d + k d² / 2
			if (Math.abs(k) < 1e-9) return a.x + rest / a.y;
			const d = (-a.y + Math.sqrt(a.y * a.y + 2 * k * rest)) / k;
			return a.x + Math.min(dx, Math.max(0, d));
		}
	}
	return 1;
}

export function getSourceTimeAtClipTime({
	clipTime,
	retime,
	inSeconds,
}: {
	clipTime: number;
	retime?: RetimeConfig;
	inSeconds?: boolean;
}): number {
	const rate = getSafeRate({ rate: retime?.rate ?? 1 });
	if (retime?.curve) {
		const k = unitScale(inSeconds);
		const model = getCurveModel({ curve: retime.curve, rate });
		return (
			(model.scale * curveIntegralAt({ model, u: (clipTime * k) / model.clipSpan })) / k
		);
	}
	return clipTime * rate;
}

export function getClipTimeAtSourceTime({
	sourceTime,
	retime,
	inSeconds,
}: {
	sourceTime: number;
	retime?: RetimeConfig;
	inSeconds?: boolean;
}): number {
	const rate = getSafeRate({ rate: retime?.rate ?? 1 });
	if (retime?.curve) {
		const k = unitScale(inSeconds);
		const model = getCurveModel({ curve: retime.curve, rate });
		return (
			(model.clipSpan *
				curveInverseIntegral({ model, value: (sourceTime * k) / model.scale })) /
			k
		);
	}
	return sourceTime / rate;
}

export function getEffectiveRateAt({
	clipTime = 0,
	retime,
	inSeconds,
}: {
	clipTime?: number;
	retime?: RetimeConfig;
	inSeconds?: boolean;
}): number {
	const rate = getSafeRate({ rate: retime?.rate ?? 1 });
	if (retime?.curve) {
		const model = getCurveModel({ curve: retime.curve, rate });
		return (
			rate *
			curveSpeedAt({ model, u: (clipTime * unitScale(inSeconds)) / model.clipSpan })
		);
	}
	return rate;
}

export function getTimelineDurationForSourceSpan({
	sourceSpan,
	retime,
}: {
	sourceSpan: number;
	retime?: RetimeConfig;
}): number {
	if (sourceSpan <= 0) {
		return 0;
	}
	if (retime?.curve) {
		return getClipTimeAtSourceTime({ sourceTime: sourceSpan, retime });
	}
	return sourceSpan / getSafeRate({ rate: retime?.rate ?? 1 });
}
