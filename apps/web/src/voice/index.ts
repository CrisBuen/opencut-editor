import type { VoiceEffectConfig } from "@/timeline";

export * from "./definitions";
export * from "./process";

export function getVoiceEffectConfig(
	element: unknown,
): VoiceEffectConfig | undefined {
	const effect = (element as { voiceEffect?: VoiceEffectConfig } | undefined)
		?.voiceEffect;
	return effect && effect.strength > 0 ? effect : undefined;
}
