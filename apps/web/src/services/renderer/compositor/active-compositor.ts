import { isGpuAvailable } from "../gpu-renderer";
import { Canvas2DCompositor } from "./canvas2d-compositor";
import type { FrameDescriptor, TextureUploadDescriptor } from "./types";
import { wasmCompositor } from "./wasm-compositor";

/**
 * Picks the GPU compositor, or the Canvas 2D fallback when the GPU can't be
 * used: the user turned on "Modo compatible", the GPU failed to start, or
 * it threw while drawing (then the choice is remembered and the page reloads
 * so the preview mounts the new canvas).
 */
const COMPAT_KEY = "opencut-compat-render";

interface Compositor {
	ensureInitialized(size: { width: number; height: number }): void;
	getCanvas(): HTMLCanvasElement;
	syncTextures(textures: TextureUploadDescriptor[]): void;
	render(frame: FrameDescriptor): void;
}

const fallback = new Canvas2DCompositor();
let chosen: Compositor | null = null;

export function isCompatRenderEnabled(): boolean {
	return typeof localStorage !== "undefined" && localStorage.getItem(COMPAT_KEY) !== null;
}

export function setCompatRenderEnabled(enabled: boolean) {
	if (enabled) localStorage.setItem(COMPAT_KEY, "manual");
	else localStorage.removeItem(COMPAT_KEY);
	window.location.reload();
}

export function isUsingCompatRender(): boolean {
	return pick() === fallback;
}

function pick(): Compositor {
	if (!chosen) {
		chosen = isCompatRenderEnabled() || !isGpuAvailable() ? fallback : wasmCompositor;
	}
	return chosen;
}

function guarded<T>(run: (compositor: Compositor) => T): T {
	const compositor = pick();
	try {
		return run(compositor);
	} catch (error) {
		if (compositor === fallback) throw error;
		console.error("GPU compositor failed, switching to compatible mode:", error);
		localStorage.setItem(COMPAT_KEY, "auto");
		window.location.reload();
		throw error;
	}
}

export const activeCompositor: Compositor = {
	ensureInitialized: (size) => guarded((c) => c.ensureInitialized(size)),
	getCanvas: () => guarded((c) => c.getCanvas()),
	syncTextures: (textures) => guarded((c) => c.syncTextures(textures)),
	render: (frame) => guarded((c) => c.render(frame)),
};
