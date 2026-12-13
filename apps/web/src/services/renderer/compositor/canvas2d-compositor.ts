import type { BlendMode } from "@/rendering";
import type {
	FrameDescriptor,
	LayerMaskDescriptor,
	QuadTransformDescriptor,
	TextureUploadDescriptor,
} from "./types";

/**
 * Canvas 2D fallback for the GPU compositor, for machines where WebGPU and
 * WebGL don't work (old drivers, blocked GPU, remote desktop…). It draws the
 * same frame descriptors; GPU effect passes are skipped.
 */
type StoredTexture = { source: CanvasImageSource; contentHash?: string };

const BLEND_TO_COMPOSITE: Record<BlendMode, GlobalCompositeOperation> = {
	normal: "source-over",
	darken: "darken",
	multiply: "multiply",
	"color-burn": "color-burn",
	lighten: "lighten",
	screen: "screen",
	"plus-lighter": "lighter",
	"color-dodge": "color-dodge",
	overlay: "overlay",
	"soft-light": "soft-light",
	"hard-light": "hard-light",
	difference: "difference",
	exclusion: "exclusion",
	hue: "hue",
	saturation: "saturation",
	color: "color",
	luminosity: "luminosity",
};

export class Canvas2DCompositor {
	private canvas: HTMLCanvasElement | null = null;
	private ctx: CanvasRenderingContext2D | null = null;
	private scratch: OffscreenCanvas | null = null;
	private textures = new Map<string, StoredTexture>();

	ensureInitialized({ width, height }: { width: number; height: number }) {
		if (!this.canvas) {
			this.canvas = document.createElement("canvas");
			this.ctx = this.canvas.getContext("2d");
		}
		if (this.canvas.width !== width) this.canvas.width = width;
		if (this.canvas.height !== height) this.canvas.height = height;
	}

	getCanvas(): HTMLCanvasElement {
		if (!this.canvas) throw new Error("Compositor is not initialized");
		return this.canvas;
	}

	syncTextures(textures: TextureUploadDescriptor[]) {
		const nextIds = new Set(textures.map((texture) => texture.id));
		for (const id of this.textures.keys()) {
			if (!nextIds.has(id)) this.textures.delete(id);
		}
		for (const texture of textures) {
			if (texture.kind === "external") {
				this.textures.set(texture.id, { source: texture.source });
				continue;
			}
			const previous = this.textures.get(texture.id);
			if (
				previous?.contentHash === texture.contentHash &&
				previous.source instanceof OffscreenCanvas &&
				previous.source.width === texture.width &&
				previous.source.height === texture.height
			) {
				continue;
			}
			const canvas =
				previous?.source instanceof OffscreenCanvas &&
				previous.source.width === texture.width &&
				previous.source.height === texture.height
					? previous.source
					: new OffscreenCanvas(texture.width, texture.height);
			const ctx = canvas.getContext("2d");
			if (!ctx) continue;
			ctx.clearRect(0, 0, texture.width, texture.height);
			texture.draw(ctx);
			this.textures.set(texture.id, { source: canvas, contentHash: texture.contentHash });
		}
	}

	render(frame: FrameDescriptor) {
		this.ensureInitialized({ width: frame.width, height: frame.height });
		const ctx = this.ctx;
		if (!ctx) return;
		const [r, g, b, a] = frame.clear.color;
		ctx.save();
		ctx.globalCompositeOperation = "copy";
		ctx.fillStyle = `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
		ctx.fillRect(0, 0, frame.width, frame.height);
		ctx.restore();

		for (const item of frame.items) {
			if (item.type !== "layer") continue;
			const texture = this.textures.get(item.textureId);
			if (!texture) continue;
			const source = item.mask
				? this.applyMask(texture.source, item.transform, item.mask, frame)
				: null;
			ctx.save();
			ctx.globalAlpha = Math.max(0, Math.min(1, item.opacity));
			ctx.globalCompositeOperation = BLEND_TO_COMPOSITE[item.blendMode] ?? "source-over";
			if (source) {
				ctx.drawImage(source, 0, 0);
			} else {
				drawTransformed(ctx, texture.source, item.transform);
			}
			ctx.restore();
		}
	}

	/** Draws the layer full-frame into a scratch canvas and cuts it with its mask. */
	private applyMask(
		source: CanvasImageSource,
		transform: QuadTransformDescriptor,
		mask: LayerMaskDescriptor,
		frame: FrameDescriptor,
	): OffscreenCanvas | null {
		const maskTexture = this.textures.get(mask.textureId);
		if (!maskTexture) return null;
		if (!this.scratch || this.scratch.width !== frame.width || this.scratch.height !== frame.height) {
			this.scratch = new OffscreenCanvas(frame.width, frame.height);
		}
		const ctx = this.scratch.getContext("2d");
		if (!ctx) return null;
		ctx.save();
		ctx.globalCompositeOperation = "copy";
		drawTransformed(ctx, source, transform);
		ctx.globalCompositeOperation = mask.inverted ? "destination-out" : "destination-in";
		if (mask.feather > 0) ctx.filter = `blur(${mask.feather}px)`;
		ctx.drawImage(maskTexture.source, 0, 0, frame.width, frame.height);
		ctx.restore();
		return this.scratch;
	}
}

function drawTransformed(
	ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
	source: CanvasImageSource,
	transform: QuadTransformDescriptor,
) {
	ctx.save();
	ctx.translate(transform.centerX, transform.centerY);
	ctx.rotate((transform.rotationDegrees * Math.PI) / 180);
	ctx.scale(transform.flipX ? -1 : 1, transform.flipY ? -1 : 1);
	ctx.drawImage(
		source,
		-Math.abs(transform.width) / 2,
		-Math.abs(transform.height) / 2,
		Math.abs(transform.width),
		Math.abs(transform.height),
	);
	ctx.restore();
}
