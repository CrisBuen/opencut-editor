import { useEffect, useState } from "react";
import { useEditor } from "@/editor/use-editor";
import { Switch } from "@/components/ui/switch";
import type { ImageElement, VideoElement } from "@/timeline";
import {
	getBackgroundRemovalState,
	preloadBackgroundRemoval,
	subscribeBackgroundRemoval,
	type BackgroundRemovalState,
} from "@/ai/background-removal";

export function CutoutTab({
	element,
	trackId,
}: {
	element: VideoElement | ImageElement;
	trackId: string;
}) {
	const editor = useEditor();
	const [state, setState] = useState<BackgroundRemovalState>(getBackgroundRemovalState());
	useEffect(() => {
		const unsubscribe = subscribeBackgroundRemoval(setState);
		return () => {
			unsubscribe();
		};
	}, []);

	const enabled = element.removeBackground === true;
	const toggle = (checked: boolean) => {
		if (checked) void preloadBackgroundRemoval().catch(() => undefined);
		editor.timeline.updateElements({
			updates: [
				{
					trackId,
					elementId: element.id,
					patch: { removeBackground: checked || undefined },
				},
			],
		});
	};

	return (
		<div className="flex flex-col gap-3 p-3">
			<div className="bg-muted/40 flex items-center justify-between rounded-md px-3 py-2">
				<div className="flex flex-col">
					<span className="text-sm">Quitar fondo</span>
					<span className="text-muted-foreground text-[11px]">
						Detecta a la persona y deja el fondo transparente
					</span>
				</div>
				<Switch checked={enabled} onCheckedChange={toggle} />
			</div>
			{state.status === "loading" && (
				<div className="flex flex-col gap-1">
					<span className="text-muted-foreground text-xs">
						Descargando el modelo de IA ({Math.round(state.progress)}%)…
					</span>
					<div className="bg-muted h-1.5 overflow-hidden rounded">
						<div className="bg-primary h-full" style={{ width: `${state.progress}%` }} />
					</div>
				</div>
			)}
			{state.status === "error" && (
				<p className="text-destructive text-xs">
					No se pudo cargar el modelo. Revisa tu conexión a internet e inténtalo de nuevo.
				</p>
			)}
			<p className="text-muted-foreground text-xs leading-relaxed">
				Funciona mejor con personas. La primera vez descarga el modelo (unos 25 MB);
				después funciona sin conexión. Pon otro clip o un color en la pista de abajo
				para usarlo como fondo nuevo.
			</p>
		</div>
	);
}
