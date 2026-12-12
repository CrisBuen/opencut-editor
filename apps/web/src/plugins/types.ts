import type { ParamDefinition } from "@/params";
import type { GenericSlot } from "@/effects/generic";
import type { EffectCategory } from "@/effects/types";
import type { ClipAnimationKind } from "@/motion/types";

/**
 * A plugin is a declarative JSON package. It can add effects, filters,
 * adjustments, transitions and clip animations. Shaders are WGSL bodies that
 * define `fn effect(uv: vec2f) -> vec4f` and are validated before use;
 * no plugin JavaScript is ever executed.
 */
export interface PluginManifest {
	/** Reverse-domain style id, e.g. "com.example.neon-pack". */
	id: string;
	name: string;
	version: string;
	author?: string;
	description?: string;
	effects?: PluginEffect[];
	transitions?: PluginTransition[];
	animations?: PluginAnimation[];
}

export interface PluginEffect {
	type: string;
	name: string;
	category?: EffectCategory;
	group?: string;
	keywords?: string[];
	animated?: boolean;
	params: ParamDefinition[];
	/** How params map to `param(0..15)` in the shader. */
	slots: GenericSlot[];
	shader: string;
}

export interface PluginTransition {
	type: string;
	name: string;
	group?: string;
	/** Seconds. */
	duration?: number;
	/**
	 * WGSL body. `param(0u)` is progress 0..1 and `param(1u)` is the role:
	 * 0 = outgoing clip (drawn below), 1 = incoming clip (drawn on top).
	 */
	shader: string;
}

export interface PluginAnimationKeyframe {
	/** 0..1 */
	at: number;
	dx?: number;
	dy?: number;
	scale?: number;
	rotate?: number;
	opacity?: number;
}

export interface PluginAnimation {
	type: string;
	name: string;
	kinds: ClipAnimationKind[];
	easing?: "linear" | "outCubic" | "inOutCubic" | "outBack" | "outElastic" | "outBounce";
	keyframes: PluginAnimationKeyframe[];
}

export interface InstalledPlugin {
	manifest: PluginManifest;
	enabled: boolean;
	installedAt: number;
}

export interface PluginLoadResult {
	id: string;
	loaded: number;
	errors: string[];
}
