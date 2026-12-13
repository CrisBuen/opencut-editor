/** A preset animation applied to a clip. Durations are in seconds. */
export interface ClipAnimation {
	type: string;
	duration: number;
}

/** In / Out / Loop animation slots, like the "Animación" panel of mobile editors. */
export interface ClipAnimations {
	in?: ClipAnimation;
	out?: ClipAnimation;
	/** Runs for the whole clip; `duration` is the period of one cycle. */
	loop?: ClipAnimation;
}

/** Transition from the previous clip on the same track into this one. */
export interface ClipTransition {
	type: string;
	duration: number;
}

export type ClipAnimationKind = "in" | "out" | "loop";

/** What an animation contributes at a given moment. */
export interface MotionSample {
	/** Offset in canvas fractions (1 = full canvas width/height). */
	dx?: number;
	dy?: number;
	/** Multiplies the clip scale. */
	scale?: number;
	/** Degrees added to the rotation. */
	rotate?: number;
	/** Multiplies the opacity. */
	opacity?: number;
	/** Optional texture-space effect, see clip_animation.wgsl. */
	shader?: { kind: number; progress: number };
}

export interface ClipAnimationDefinition {
	type: string;
	name: string;
	kinds: ClipAnimationKind[];
	/**
	 * `progress` goes 0 → 1: for "in" it is the reveal (0 hidden, 1 settled),
	 * for "out" it is reversed by the caller so the same curve hides the clip,
	 * for "loop" it is the phase of the current cycle.
	 */
	sample: (progress: number) => MotionSample;
	pluginId?: string;
}

export interface TransitionDefinition {
	type: string;
	name: string;
	group: string;
	/** Index of the transition in transition.wgsl. */
	shaderKind: number;
	defaultDuration: number;
	/** Custom shader id (plugins). Receives params [progress, role]. */
	shader?: string;
	pluginId?: string;
}
