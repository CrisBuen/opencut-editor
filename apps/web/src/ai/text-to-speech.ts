/**
 * Offline neural text-to-speech with Piper (MIT). Each voice downloads once
 * (20–60 MB) and is cached in the browser's private storage.
 */
const ONNX_WASM_BASE =
	"https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0-dev.20250409-89f8206ba4/dist/";

export interface TtsVoice {
	id: string;
	name: string;
	language: string;
}

export const TTS_VOICES: TtsVoice[] = [
	{ id: "es_MX-claude-high", name: "Claudia (México)", language: "Español" },
	{ id: "es_MX-ald-medium", name: "Aldo (México)", language: "Español" },
	{ id: "es_ES-davefx-medium", name: "David (España)", language: "Español" },
	{ id: "es_ES-sharvard-medium", name: "Sara y Hugo (España)", language: "Español" },
	{ id: "es_ES-carlfm-x_low", name: "Carlos (España, ligera)", language: "Español" },
	{ id: "en_US-amy-medium", name: "Amy (EE. UU.)", language: "Inglés" },
	{ id: "en_US-ryan-high", name: "Ryan (EE. UU.)", language: "Inglés" },
	{ id: "en_US-lessac-high", name: "Lessac (EE. UU.)", language: "Inglés" },
	{ id: "en_GB-alba-medium", name: "Alba (Reino Unido)", language: "Inglés" },
	{ id: "pt_BR-faber-medium", name: "Faber (Brasil)", language: "Portugués" },
	{ id: "fr_FR-siwis-medium", name: "Siwis (Francia)", language: "Francés" },
	{ id: "it_IT-riccardo-x_low", name: "Riccardo (Italia)", language: "Italiano" },
	{ id: "de_DE-thorsten-medium", name: "Thorsten (Alemania)", language: "Alemán" },
];

export async function synthesizeSpeech({
	text,
	voiceId,
	onProgress,
}: {
	text: string;
	voiceId: string;
	onProgress?: (percent: number) => void;
}): Promise<Blob> {
	const tts = await import("@mintplex-labs/piper-tts-web");
	// The library loads ONNX Runtime's wasm from a CDN pinned to 1.18, but the
	// bundled runtime is newer; point it at the matching files.
	tts.TtsSession.WASM_LOCATIONS.onnxWasm = ONNX_WASM_BASE;
	return tts.predict({ text, voiceId }, (progress) => {
		if (progress.total > 0) {
			onProgress?.(Math.round((progress.loaded / progress.total) * 100));
		}
	});
}
