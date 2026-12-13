import type {
	TranscriptionModel,
	TranscriptionModelId,
} from "./types";

export const TRANSCRIPTION_MODELS: TranscriptionModel[] = [
	{
		id: "whisper-tiny",
		name: "Diminuto",
		huggingFaceId: "onnx-community/whisper-tiny",
		description: "Más rápido, menos preciso",
	},
	{
		id: "whisper-small",
		name: "Pequeño",
		huggingFaceId: "onnx-community/whisper-small",
		description: "Buen equilibrio entre velocidad y precisión",
	},
	{
		id: "whisper-medium",
		name: "Medio",
		huggingFaceId: "onnx-community/whisper-medium",
		description: "Más preciso, más lento",
	},
	{
		id: "whisper-large-v3-turbo",
		name: "Large v3 Turbo",
		huggingFaceId: "onnx-community/whisper-large-v3-turbo",
		description: "Máxima precisión, requiere WebGPU para ir fluido",
	},
];

export const DEFAULT_TRANSCRIPTION_MODEL: TranscriptionModelId =
	"whisper-small";
