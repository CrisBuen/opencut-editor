import type { ParamDefinition, ParamValues } from "@/params";

export interface Effect {
	id: string;
	type: string;
	params: ParamValues;
	enabled: boolean;
}

export type EffectUniformValue = number | number[];

export interface EffectPass {
	shader: string;
	uniforms: Record<string, EffectUniformValue>;
}

export interface EffectResolveArgs {
	effectParams: ParamValues;
	width: number;
	height: number;
	/** Seconds since the start of the clip / effect layer. Drives animated effects. */
	time: number;
}

export interface EffectPassTemplate {
	shader: string;
	uniforms(params: EffectResolveArgs): Record<string, EffectUniformValue>;
}

export interface EffectRendererConfig {
	passes: EffectPassTemplate[];
	buildPasses?: (params: EffectResolveArgs) => EffectPass[];
}

/**
 * Where an effect shows up in the UI.
 * - effect: Effects tab (visual effects)
 * - filter: Filters tab (color presets)
 * - adjust: Adjust tab (manual color controls)
 */
export type EffectCategory = "effect" | "filter" | "adjust";

export interface EffectDefinition {
	type: string;
	name: string;
	keywords: string[];
	params: ParamDefinition[];
	renderer: EffectRendererConfig;
	category?: EffectCategory;
	/** Sub-group inside its tab, e.g. "Retro" or "Distortion". */
	group?: string;
	/** Set for effects that change over time, so previews can animate. */
	animated?: boolean;
	/** Id of the plugin that registered the effect, if any. */
	pluginId?: string;
}
