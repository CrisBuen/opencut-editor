const RNNOISE_RATE = 48_000;

type Rnnoise = import("@shiguredo/rnnoise-wasm").Rnnoise;
let rnnoisePromise: Promise<Rnnoise> | null = null;

function loadRnnoise() {
	if (!rnnoisePromise) {
		rnnoisePromise = import("@shiguredo/rnnoise-wasm").then(({ Rnnoise }) =>
			Rnnoise.load(),
		);
	}
	return rnnoisePromise;
}

async function resample(buffer: AudioBuffer, rate: number): Promise<AudioBuffer> {
	if (buffer.sampleRate === rate) return buffer;
	const length = Math.max(1, Math.ceil((buffer.length * rate) / buffer.sampleRate));
	const ctx = new OfflineAudioContext(buffer.numberOfChannels, length, rate);
	const source = ctx.createBufferSource();
	source.buffer = buffer;
	source.connect(ctx.destination);
	source.start();
	return ctx.startRendering();
}

/** Removes steady background noise (hum, fans, street) with RNNoise. */
export async function denoiseBuffer(buffer: AudioBuffer): Promise<AudioBuffer> {
	const rnnoise = await loadRnnoise();
	const input = await resample(buffer, RNNOISE_RATE);
	const frameSize = rnnoise.frameSize;
	const output = new AudioBuffer({
		numberOfChannels: input.numberOfChannels,
		length: input.length,
		sampleRate: RNNOISE_RATE,
	});
	const frame = new Float32Array(frameSize);
	for (let ch = 0; ch < input.numberOfChannels; ch++) {
		const state = rnnoise.createDenoiseState();
		const src = input.getChannelData(ch);
		const dst = output.getChannelData(ch);
		try {
			for (let start = 0; start < src.length; start += frameSize) {
				frame.fill(0);
				const end = Math.min(src.length, start + frameSize);
				for (let i = start; i < end; i++) frame[i - start] = src[i] * 32768;
				state.processFrame(frame);
				for (let i = start; i < end; i++) dst[i] = frame[i - start] / 32768;
			}
		} finally {
			state.destroy();
		}
	}
	return resample(output, buffer.sampleRate);
}
