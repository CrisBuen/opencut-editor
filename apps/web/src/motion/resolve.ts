import type { EffectPass } from "@/effects/types";
import type { Transform } from "@/rendering";
import { GENERIC_PARAM_COUNT } from "@/effects/generic";
import { clipAnimationsRegistry, transitionsRegistry } from "./definitions";
import type { ClipAnimations, MotionSample } from "./types";

/** Transition state attached to a render node by the scene builder. */
export interface NodeTransition {
	type: string;
	role: "in" | "out";
	/** Timeline time (ticks) of the cut between the two clips. */
	cutTime: number;
	/** Full transition length in ticks, centered on the cut. */
	duration: number;
}

function pad(values: number[]): number[] {
	const out = values.slice(0, GENERIC_PARAM_COUNT);
	while (out.length < GENERIC_PARAM_COUNT) out.push(0);
	return out;
}

function combine(target: Required<Omit<MotionSample, "shader">>, sample: MotionSample) {
	target.dx += sample.dx ?? 0;
	target.dy += sample.dy ?? 0;
	target.scale *= sample.scale ?? 1;
	target.rotate += sample.rotate ?? 0;
	target.opacity *= sample.opacity ?? 1;
}

export interface ResolvedMotion {
	transform: Transform;
	opacity: number;
	passes: EffectPass[][];
}

/**
 * Applies In / Out / Loop presets on top of the keyframed transform.
 * `clipTime` and `clipDuration` are in seconds.
 */
export function applyClipAnimations({
	animations,
	clipTime,
	clipDuration,
	transform,
	opacity,
	canvasWidth,
	canvasHeight,
}: {
	animations: ClipAnimations | undefined;
	clipTime: number;
	clipDuration: number;
	transform: Transform;
	opacity: number;
	canvasWidth: number;
	canvasHeight: number;
}): ResolvedMotion {
	if (!animations || (!animations.in && !animations.out && !animations.loop)) {
		return { transform, opacity, passes: [] };
	}

	const acc = { dx: 0, dy: 0, scale: 1, rotate: 0, opacity: 1 };
	const passes: EffectPass[][] = [];
	const pushShader = (sample: MotionSample) => {
		if (!sample.shader) return;
		passes.push([
			{
				shader: "clip-animation",
				uniforms: {
					u_params: pad([sample.shader.kind, sample.shader.progress]),
					u_time: clipTime,
				},
			},
		]);
	};

	// Keep in + out from overlapping on very short clips.
	const inDuration = Math.min(animations.in?.duration ?? 0, clipDuration / (animations.out ? 2 : 1));
	const outDuration = Math.min(animations.out?.duration ?? 0, clipDuration / (animations.in ? 2 : 1));

	if (animations.loop) {
		const definition = clipAnimationsRegistry.tryGet(animations.loop.type);
		const period = Math.max(0.1, animations.loop.duration);
		if (definition) {
			const sample = definition.sample((clipTime % period) / period);
			combine(acc, sample);
			pushShader(sample);
		}
	}
	if (animations.in && inDuration > 0 && clipTime < inDuration) {
		const definition = clipAnimationsRegistry.tryGet(animations.in.type);
		if (definition) {
			const sample = definition.sample(Math.max(0, clipTime / inDuration));
			combine(acc, sample);
			pushShader(sample);
		}
	}
	const outStart = clipDuration - outDuration;
	if (animations.out && outDuration > 0 && clipTime > outStart) {
		const definition = clipAnimationsRegistry.tryGet(animations.out.type);
		if (definition) {
			const sample = definition.sample(Math.max(0, (clipDuration - clipTime) / outDuration));
			combine(acc, sample);
			pushShader(sample);
		}
	}

	return {
		transform: {
			...transform,
			position: {
				x: transform.position.x + acc.dx * canvasWidth,
				y: transform.position.y + acc.dy * canvasHeight,
			},
			scaleX: transform.scaleX * acc.scale,
			scaleY: transform.scaleY * acc.scale,
			rotate: transform.rotate + acc.rotate,
		},
		opacity: opacity * Math.max(0, Math.min(1, acc.opacity)),
		passes,
	};
}

/** Builds the shader pass for one side of a transition at timeline time `time` (ticks). */
export function resolveTransitionPass({
	transition,
	time,
}: {
	transition: NodeTransition | undefined;
	time: number;
}): EffectPass[] | null {
	if (!transition) return null;
	const start = transition.cutTime - transition.duration / 2;
	const progress = (time - start) / transition.duration;
	if (progress < 0 || progress > 1) return null;
	const definition = transitionsRegistry.tryGet(transition.type);
	if (!definition) return null;
	const role = transition.role === "in" ? 1 : 0;
	if (definition.shader) {
		return [
			{
				shader: definition.shader,
				uniforms: { u_params: pad([progress, role]), u_time: progress },
			},
		];
	}
	return [
		{
			shader: "transition",
			uniforms: {
				u_params: pad([definition.shaderKind, progress, role]),
				u_time: progress,
			},
		},
	];
}
