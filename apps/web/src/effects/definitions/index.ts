import { effectsRegistry } from "../registry";
import { blurEffectDefinition } from "./blur";
import { visualEffectDefinitions } from "./visual-effects";
import { moreEffectDefinitions } from "./more-effects";
import { adjustDefinitions, filterDefinitions } from "./filters";

const defaultEffects = [
	{ ...blurEffectDefinition, category: "effect" as const, group: "Lente" },
	...visualEffectDefinitions,
	...moreEffectDefinitions,
	...filterDefinitions,
	...adjustDefinitions,
];

export function registerDefaultEffects(): void {
	for (const definition of defaultEffects) {
		if (effectsRegistry.has(definition.type)) {
			continue;
		}
		effectsRegistry.register({
			key: definition.type,
			definition,
		});
	}
}
