import { converter, parse } from "culori";
import type { ParamDefinition, ParamValues } from "@/params";
import type {
	EffectCategory,
	EffectDefinition,
	EffectUniformValue,
} from "@/effects/types";

/**
 * Generic effects run a WGSL shader that reads up to 16 floats through
 * `param(i)` (see rust/crates/effects/src/registry.rs). A slot list maps the
 * user-facing params onto those floats, in order.
 */
export const GENERIC_PARAM_COUNT = 16;

export type GenericSlot =
	/** A number param, optionally remapped as value * scale + offset. */
	| { param: string; scale?: number; offset?: number }
	/** A color param, expanded to 3 floats (sRGB 0..1). */
	| { color: string }
	/** A select param whose option values are numbers. */
	| { select: string }
	/** A boolean param (0 or 1). */
	| { bool: string }
	/** A fixed value. */
	| { constant: number };

const toRgb = converter("rgb");

function readNumber(params: ParamValues, key: string): number {
	const raw = params[key];
	if (typeof raw === "number") return raw;
	if (typeof raw === "boolean") return raw ? 1 : 0;
	const parsed = Number.parseFloat(String(raw ?? 0));
	return Number.isFinite(parsed) ? parsed : 0;
}

export function colorToRgb(value: unknown): [number, number, number] {
	const parsed = typeof value === "string" ? parse(value) : undefined;
	const rgb = parsed ? toRgb(parsed) : undefined;
	if (!rgb) return [0, 0, 0];
	return [rgb.r ?? 0, rgb.g ?? 0, rgb.b ?? 0];
}

export function packGenericParams({
	slots,
	params,
}: {
	slots: GenericSlot[];
	params: ParamValues;
}): number[] {
	const out: number[] = [];
	for (const slot of slots) {
		if ("constant" in slot) out.push(slot.constant);
		else if ("color" in slot) out.push(...colorToRgb(params[slot.color]));
		else if ("select" in slot) out.push(readNumber(params, slot.select));
		else if ("bool" in slot) out.push(params[slot.bool] ? 1 : 0);
		else out.push(readNumber(params, slot.param) * (slot.scale ?? 1) + (slot.offset ?? 0));
	}
	if (out.length > GENERIC_PARAM_COUNT) {
		throw new Error(
			`Generic effects support at most ${GENERIC_PARAM_COUNT} floats (got ${out.length})`,
		);
	}
	while (out.length < GENERIC_PARAM_COUNT) out.push(0);
	return out;
}

export function buildGenericUniforms({
	slots,
	params,
	time,
}: {
	slots: GenericSlot[];
	params: ParamValues;
	time: number;
}): Record<string, EffectUniformValue> {
	return {
		u_params: packGenericParams({ slots, params }),
		u_time: time,
	};
}

/** Shorthand for a 0..100 percentage slider stored as 0..100, sent as 0..1. */
export function percent(
	key: string,
	label: string,
	defaultValue: number,
	{ min = 0, max = 100 }: { min?: number; max?: number } = {},
): ParamDefinition {
	return { key, label, type: "number", default: defaultValue, min, max, step: 1 };
}

export function defineGenericEffect({
	type,
	name,
	shader,
	category = "effect",
	group,
	keywords = [],
	params,
	slots,
	animated = false,
	pluginId,
}: {
	type: string;
	name: string;
	shader: string;
	category?: EffectCategory;
	group?: string;
	keywords?: string[];
	params: ParamDefinition[];
	slots: GenericSlot[];
	animated?: boolean;
	pluginId?: string;
}): EffectDefinition {
	return {
		type,
		name,
		category,
		group,
		animated,
		pluginId,
		keywords: [name.toLowerCase(), ...keywords],
		params,
		renderer: {
			passes: [
				{
					shader,
					uniforms: ({ effectParams, time }) =>
						buildGenericUniforms({ slots, params: effectParams, time }),
				},
			],
		},
	};
}
