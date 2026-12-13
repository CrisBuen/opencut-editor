import { useState } from "react";
import { toast } from "sonner";
import { useEditor } from "@/editor/use-editor";
import type { TextElement } from "@/timeline";
import { TTS_VOICES, synthesizeSpeech } from "@/ai/text-to-speech";
import { importFilesToTimeline } from "@/media/import-to-timeline";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/ui";

export function TextToSpeechTab({ element }: { element: TextElement }) {
	const editor = useEditor();
	const [voiceId, setVoiceId] = useState(TTS_VOICES[0].id);
	const [busy, setBusy] = useState(false);
	const [progress, setProgress] = useState<number | null>(null);
	const text = String(element.params.content ?? "").trim();

	const generate = async () => {
		if (!text) return;
		setBusy(true);
		setProgress(null);
		try {
			const blob = await synthesizeSpeech({ text, voiceId, onProgress: setProgress });
			const file = new File([blob], `Voz - ${text.slice(0, 24)}.wav`, {
				type: "audio/wav",
			});
			await importFilesToTimeline({ editor, files: [file], startTime: element.startTime });
			toast.success("Voz añadida a la línea de tiempo");
		} catch (error) {
			console.error(error);
			toast.error("No se pudo generar la voz. Revisa tu conexión la primera vez.");
		} finally {
			setBusy(false);
			setProgress(null);
		}
	};

	const languages = [...new Set(TTS_VOICES.map((v) => v.language))];

	return (
		<div className="flex flex-col gap-3 p-3">
			<p className="text-muted-foreground text-xs leading-relaxed">
				Convierte este texto en voz y la añade como audio donde empieza el texto.
				Cada voz se descarga una vez y luego funciona sin conexión.
			</p>
			{languages.map((language) => (
				<div key={language} className="flex flex-col gap-1.5">
					<span className="text-muted-foreground text-[11px] uppercase">{language}</span>
					<div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-1.5">
						{TTS_VOICES.filter((v) => v.language === language).map((voice) => (
							<button
								key={voice.id}
								type="button"
								onClick={() => setVoiceId(voice.id)}
								className={cn(
									"bg-muted/50 rounded-md border px-2 py-1.5 text-left text-xs",
									voiceId === voice.id ? "border-primary text-primary" : "border-transparent",
								)}
							>
								{voice.name}
							</button>
						))}
					</div>
				</div>
			))}
			<Button onClick={generate} disabled={busy || !text}>
				{busy
					? progress !== null && progress < 100
						? `Descargando voz… ${progress}%`
						: "Generando…"
					: "Generar voz"}
			</Button>
		</div>
	);
}
