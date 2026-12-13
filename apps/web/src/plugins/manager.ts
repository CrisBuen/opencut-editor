import { registerEffectShader } from "opencut-wasm";
import { effectsRegistry, registerDefaultEffects } from "@/effects";
import { defineGenericEffect, GENERIC_PARAM_COUNT } from "@/effects/generic";
import {
	clipAnimationsRegistry,
	ease,
	registerDefaultMotion,
	transitionsRegistry,
} from "@/motion/definitions";
import type { MotionSample } from "@/motion/types";
import type {
	InstalledPlugin,
	PluginAnimation,
	PluginLoadResult,
	PluginManifest,
} from "./types";

const STORAGE_KEY = "opencut:plugins:v1";
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/i;
const TYPE_PATTERN = /^[a-z0-9][a-z0-9_-]{0,47}$/i;

type Listener = () => void;

function namespaced(pluginId: string, type: string): string {
	return `plugin:${pluginId}:${type}`;
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

/** Checks the shape of a manifest. Throws with a readable message. */
export function validateManifest(value: unknown): PluginManifest {
	if (!value || typeof value !== "object") throw new Error("Plugin file must be a JSON object.");
	const manifest = value as PluginManifest;
	if (typeof manifest.id !== "string" || !ID_PATTERN.test(manifest.id)) {
		throw new Error("Plugin needs an `id` like \"com.example.my-pack\" (letters, numbers, . _ -).");
	}
	if (typeof manifest.name !== "string" || !manifest.name.trim()) {
		throw new Error("Plugin needs a `name`.");
	}
	if (typeof manifest.version !== "string") throw new Error("Plugin needs a `version`.");
	for (const list of ["effects", "transitions", "animations"] as const) {
		const entries = manifest[list];
		if (entries === undefined) continue;
		if (!Array.isArray(entries)) throw new Error(`\`${list}\` must be an array.`);
		for (const entry of entries as Array<{ type?: unknown; name?: unknown }>) {
			if (typeof entry.type !== "string" || !TYPE_PATTERN.test(entry.type)) {
				throw new Error(`Every item in \`${list}\` needs a simple \`type\` id.`);
			}
			if (typeof entry.name !== "string") {
				throw new Error(`\`${list}\` item "${entry.type}" needs a \`name\`.`);
			}
		}
	}
	return manifest;
}

function sampleKeyframes(animation: PluginAnimation, progress: number): MotionSample {
	const frames = [...animation.keyframes].sort((a, b) => a.at - b.at);
	if (frames.length === 0) return {};
	const easing = ease[animation.easing as keyof typeof ease] ?? ((t: number) => t);
	const p = Math.max(0, Math.min(1, progress));
	let index = frames.findIndex((frame) => frame.at >= p);
	if (index === -1) index = frames.length - 1;
	const to = frames[index];
	const from = frames[Math.max(0, index - 1)];
	const span = to.at - from.at;
	const t = span > 0 ? easing((p - from.at) / span) : 1;
	const lerp = (a: number | undefined, b: number | undefined, fallback: number) =>
		(a ?? fallback) + ((b ?? fallback) - (a ?? fallback)) * t;
	return {
		dx: lerp(from.dx, to.dx, 0),
		dy: lerp(from.dy, to.dy, 0),
		scale: lerp(from.scale, to.scale, 1),
		rotate: lerp(from.rotate, to.rotate, 0),
		opacity: lerp(from.opacity, to.opacity, 1),
	};
}

class PluginManager {
	private plugins: InstalledPlugin[] = [];
	private registeredKeys = new Map<string, { effects: string[]; transitions: string[]; animations: string[] }>();
	private lastResults = new Map<string, PluginLoadResult>();
	private listeners = new Set<Listener>();
	private initialized = false;
	private version = 0;

	init(): void {
		if (this.initialized || typeof window === "undefined") return;
		this.initialized = true;
		registerDefaultEffects();
		registerDefaultMotion();
		this.plugins = this.readStorage();
		for (const plugin of this.plugins) {
			if (plugin.enabled) this.activate(plugin.manifest);
		}
		this.emit();
	}

	subscribe = (listener: Listener): (() => void) => {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	};

	getVersion = (): number => this.version;

	list(): InstalledPlugin[] {
		return this.plugins;
	}

	getResult(id: string): PluginLoadResult | undefined {
		return this.lastResults.get(id);
	}

	/** Installs (or upgrades) a plugin from parsed JSON. */
	install(raw: unknown): PluginLoadResult {
		const manifest = validateManifest(raw);
		this.deactivate(manifest.id);
		const existing = this.plugins.find((plugin) => plugin.manifest.id === manifest.id);
		const entry: InstalledPlugin = {
			manifest,
			enabled: true,
			installedAt: existing?.installedAt ?? Date.now(),
		};
		this.plugins = existing
			? this.plugins.map((plugin) => (plugin.manifest.id === manifest.id ? entry : plugin))
			: [...this.plugins, entry];
		const result = this.activate(manifest);
		this.writeStorage();
		this.emit();
		return result;
	}

	setEnabled(id: string, enabled: boolean): void {
		const plugin = this.plugins.find((candidate) => candidate.manifest.id === id);
		if (!plugin || plugin.enabled === enabled) return;
		plugin.enabled = enabled;
		if (enabled) this.activate(plugin.manifest);
		else this.deactivate(id);
		this.plugins = [...this.plugins];
		this.writeStorage();
		this.emit();
	}

	uninstall(id: string): void {
		this.deactivate(id);
		this.plugins = this.plugins.filter((plugin) => plugin.manifest.id !== id);
		this.lastResults.delete(id);
		this.writeStorage();
		this.emit();
	}

	private activate(manifest: PluginManifest): PluginLoadResult {
		const result: PluginLoadResult = { id: manifest.id, loaded: 0, errors: [] };
		const keys = { effects: [] as string[], transitions: [] as string[], animations: [] as string[] };

		for (const effect of manifest.effects ?? []) {
			const type = namespaced(manifest.id, effect.type);
			try {
				registerEffectShader(type, effect.shader);
				const definition = defineGenericEffect({
					type,
					name: effect.name,
					shader: type,
					category: effect.category ?? "effect",
					group: effect.group,
					keywords: [...(effect.keywords ?? []), manifest.name.toLowerCase()],
					params: effect.params ?? [],
					slots: effect.slots ?? [],
					animated: effect.animated,
					pluginId: manifest.id,
				});
				// Fail early on slot overflow instead of at render time.
				definition.renderer.passes[0].uniforms({
					effectParams: Object.fromEntries((effect.params ?? []).map((p) => [p.key, p.default])),
					width: 16,
					height: 16,
					time: 0,
				});
				effectsRegistry.register({ key: type, definition });
				keys.effects.push(type);
				result.loaded++;
			} catch (error) {
				result.errors.push(`Effect "${effect.name}": ${errorMessage(error)}`);
			}
		}

		for (const transition of manifest.transitions ?? []) {
			const type = namespaced(manifest.id, transition.type);
			try {
				registerEffectShader(type, transition.shader);
				transitionsRegistry.register({
					key: type,
					definition: {
						type,
						name: transition.name,
						group: transition.group ?? "Plugins",
						shaderKind: 0,
						shader: type,
						defaultDuration: transition.duration ?? 0.6,
						pluginId: manifest.id,
					},
				});
				keys.transitions.push(type);
				result.loaded++;
			} catch (error) {
				result.errors.push(`Transition "${transition.name}": ${errorMessage(error)}`);
			}
		}

		for (const animation of manifest.animations ?? []) {
			const type = namespaced(manifest.id, animation.type);
			if (!Array.isArray(animation.keyframes) || animation.keyframes.length === 0) {
				result.errors.push(`Animation "${animation.name}": needs at least one keyframe.`);
				continue;
			}
			clipAnimationsRegistry.register({
				key: type,
				definition: {
					type,
					name: animation.name,
					kinds: animation.kinds?.length ? animation.kinds : ["in", "out"],
					sample: (progress) => sampleKeyframes(animation, progress),
					pluginId: manifest.id,
				},
			});
			keys.animations.push(type);
			result.loaded++;
		}

		this.registeredKeys.set(manifest.id, keys);
		this.lastResults.set(manifest.id, result);
		return result;
	}

	private deactivate(id: string): void {
		const keys = this.registeredKeys.get(id);
		if (!keys) return;
		for (const key of keys.effects) effectsRegistry.unregister(key);
		for (const key of keys.transitions) transitionsRegistry.unregister(key);
		for (const key of keys.animations) clipAnimationsRegistry.unregister(key);
		this.registeredKeys.delete(id);
	}

	private readStorage(): InstalledPlugin[] {
		try {
			const raw = window.localStorage.getItem(STORAGE_KEY);
			if (!raw) return [];
			const parsed = JSON.parse(raw) as InstalledPlugin[];
			return Array.isArray(parsed)
				? parsed.filter((entry) => {
						try {
							validateManifest(entry.manifest);
							return true;
						} catch {
							return false;
						}
					})
				: [];
		} catch {
			return [];
		}
	}

	private writeStorage(): void {
		try {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.plugins));
		} catch (error) {
			console.warn("No se pudieron guardar los plugins", error);
		}
	}

	private emit(): void {
		this.version++;
		for (const listener of this.listeners) listener();
	}
}

export const pluginManager = new PluginManager();
export { GENERIC_PARAM_COUNT };
