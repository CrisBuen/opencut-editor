/**
 * Person/background separation with MODNet (Apache-2.0) through
 * transformers.js. The model downloads once (~25 MB) and then runs locally
 * on WebGPU when available, otherwise on WASM.
 */
import type {
	PreTrainedModel,
	Processor,
} from "@huggingface/transformers";

const MODEL_ID = "Xenova/modnet";
const CACHE_LIMIT = 24;

interface Segmenter {
	model: PreTrainedModel;
	processor: Processor;
	RawImage: typeof import("@huggingface/transformers").RawImage;
}

let segmenterPromise: Promise<Segmenter> | null = null;
const listeners = new Set<(state: BackgroundRemovalState) => void>();
let state: BackgroundRemovalState = { status: "idle" };

export type BackgroundRemovalState =
	| { status: "idle" }
	| { status: "loading"; progress: number }
	| { status: "ready" }
	| { status: "error"; message: string };

function setState(next: BackgroundRemovalState) {
	state = next;
	for (const listener of listeners) listener(next);
}

export function getBackgroundRemovalState() {
	return state;
}

export function subscribeBackgroundRemoval(
	listener: (state: BackgroundRemovalState) => void,
) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

async function loadSegmenter(): Promise<Segmenter> {
	if (!segmenterPromise) {
		segmenterPromise = (async () => {
			setState({ status: "loading", progress: 0 });
			const transformers = await import("@huggingface/transformers");
			const progress_callback = (info: { status?: string; progress?: number }) => {
				if (info.status === "progress" && typeof info.progress === "number") {
					setState({ status: "loading", progress: info.progress });
				}
			};
			const hasWebGpu = typeof navigator !== "undefined" && "gpu" in navigator;
			let model: PreTrainedModel;
			try {
				model = await transformers.AutoModel.from_pretrained(MODEL_ID, {
					device: hasWebGpu ? "webgpu" : "wasm",
					dtype: "fp32",
					progress_callback,
				});
			} catch {
				model = await transformers.AutoModel.from_pretrained(MODEL_ID, {
					device: "wasm",
					dtype: "fp32",
					progress_callback,
				});
			}
			const processor = await transformers.AutoProcessor.from_pretrained(MODEL_ID, {});
			setState({ status: "ready" });
			return { model, processor, RawImage: transformers.RawImage };
		})().catch((error) => {
			segmenterPromise = null;
			setState({ status: "error", message: String(error) });
			throw error;
		});
	}
	return segmenterPromise;
}

export function preloadBackgroundRemoval() {
	return loadSegmenter().then(() => undefined);
}

type Source = HTMLCanvasElement | OffscreenCanvas | ImageBitmap | HTMLImageElement;

function toCanvas(source: Source, width: number, height: number) {
	const canvas = new OffscreenCanvas(width, height);
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("2D canvas unavailable");
	ctx.drawImage(source as CanvasImageSource, 0, 0, width, height);
	return { canvas, ctx };
}

async function segment(source: Source, width: number, height: number) {
	const { model, processor, RawImage } = await loadSegmenter();
	const { canvas, ctx } = toCanvas(source, width, height);
	const pixels = ctx.getImageData(0, 0, width, height);
	const image = new RawImage(pixels.data, width, height, 4).rgb();
	const { pixel_values } = await processor(image);
	const { output } = (await model({ input: pixel_values })) as {
		output: { 0: import("@huggingface/transformers").Tensor };
	};
	const matte = await RawImage.fromTensor(output[0].mul(255).to("uint8")).resize(
		width,
		height,
	);
	for (let i = 0; i < width * height; i++) {
		pixels.data[i * 4 + 3] = Math.round((pixels.data[i * 4 + 3] * matte.data[i]) / 255);
	}
	ctx.putImageData(pixels, 0, 0);
	return canvas;
}

const cache = new Map<string, Promise<OffscreenCanvas | null>>();

/**
 * Returns a copy of `source` with a transparent background, or null while
 * the model is unavailable (callers then draw the original frame).
 */
export function removeBackground({
	key,
	source,
	width,
	height,
}: {
	key: string;
	source: Source;
	width: number;
	height: number;
}): Promise<OffscreenCanvas | null> {
	const existing = cache.get(key);
	if (existing) {
		cache.delete(key);
		cache.set(key, existing);
		return existing;
	}
	const job = segment(source, width, height).catch((error) => {
		console.warn("Background removal failed:", error);
		cache.delete(key);
		return null;
	});
	cache.set(key, job);
	while (cache.size > CACHE_LIMIT) {
		const oldest = cache.keys().next().value;
		if (oldest === undefined) break;
		cache.delete(oldest);
	}
	return job;
}
