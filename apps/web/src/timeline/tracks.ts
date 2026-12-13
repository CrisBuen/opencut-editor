import type { TrackType } from "@/timeline";

export const DEFAULT_TRACK_NAMES: Record<TrackType, string> = {
	video: "Pista de video",
	text: "Pista de texto",
	audio: "Pista de audio",
	graphic: "Pista de gráficos",
	effect: "Pista de efectos",
} as const;
