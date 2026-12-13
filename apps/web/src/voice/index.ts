import type { VoiceEffectConfig } from "@/timeline";
import { denoiseBuffer } from "./denoise";
import { applyVoiceEffect } from "./process";

export * from "./definitions";
export * from "./process";
export * from "./denoise";

export function getVoiceEffectConfig(
	element: unknown,
): VoiceEffectConfig | undefined {
	const effect = (element as { voiceEffect?: VoiceEffectConfig } | undefined)
		?.voiceEffect;
	return effect && effect.strength > 0 ? effect : undefined;
}

export function hasAudioEnhancements(element: unknown): boolean {
	return (
		Boolean(getVoiceEffectConfig(element)) ||
		(element as { denoise?: boolean } | undefined)?.denoise === true
	);
}

/** Noise reduction first, then the voice effect. */
export async function applyAudioEnhancements({
	buffer,
	element,
}: {
	buffer: AudioBuffer;
	element: unknown;
}): Promise<AudioBuffer> {
	let out = buffer;
	if ((element as { denoise?: boolean } | undefined)?.denoise === true) {
		try {
			out = await denoiseBuffer(out);
		} catch (error) {
			console.warn("Noise reduction failed:", error);
		}
	}
	return applyVoiceEffect({ buffer: out, effect: getVoiceEffectConfig(element) });
}
