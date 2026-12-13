import { useEffect, useState, type CSSProperties } from "react";
import { DraggableItem } from "@/components/editor/panels/assets/draggable-item";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { useEditor } from "@/editor/use-editor";
import { DEFAULTS } from "@/timeline/defaults";
import { buildTextElement } from "@/timeline/element-utils";
import { loadFonts, loadFullFont } from "@/fonts/google-fonts";
import { SYSTEM_FONTS } from "@/fonts/system-fonts";
import { cn } from "@/utils/ui";
import type { MediaTime } from "@/wasm";
import {
	TEXT_STYLE_GROUPS,
	TEXT_STYLE_PRESETS,
	type TextStylePreset,
} from "@/text/presets";

function previewStyle(preset: TextStylePreset): CSSProperties {
	const p = preset.params as Record<string, string | number | boolean>;
	const css: CSSProperties = {
		fontFamily: `"${p.fontFamily ?? "Arial"}"`,
		fontWeight: p.fontWeight === "bold" ? 700 : 400,
		fontStyle: p.fontStyle === "italic" ? "italic" : "normal",
		color: String(p.color ?? "#ffffff"),
		letterSpacing: p.letterSpacing ? `${Number(p.letterSpacing) / 4}px` : undefined,
	};
	if (Number(p["stroke.width"] ?? 0) > 0) {
		css.WebkitTextStroke = `${Math.max(1, Number(p["stroke.width"]) / 3)}px ${p["stroke.color"]}`;
		css.paintOrder = "stroke fill";
	}
	if (p["shadow.enabled"]) {
		css.textShadow = `${Number(p["shadow.offsetX"]) / 3}px ${Number(p["shadow.offsetY"]) / 3}px ${Number(p["shadow.blur"]) / 3}px ${p["shadow.color"]}`;
	}
	if (p["gradient.enabled"]) {
		css.backgroundImage = `linear-gradient(${p.color}, ${p["gradient.color"]})`;
		css.WebkitBackgroundClip = "text";
		css.backgroundClip = "text";
		css.color = "transparent";
	}
	if (p["background.enabled"]) {
		css.background = String(p["background.color"]);
		css.padding = "1px 6px";
		css.borderRadius = 4;
	}
	return css;
}

export function TextView() {
	const editor = useEditor();
	const [group, setGroup] = useState<(typeof TEXT_STYLE_GROUPS)[number] | "Todo">("Todo");

	useEffect(() => {
		const families = [
			...new Set(TEXT_STYLE_PRESETS.map((p) => String(p.params.fontFamily))),
		];
		void loadFonts({ families }).catch(() => undefined);
	}, []);

	const insert = async ({
		currentTime,
		preset,
	}: {
		currentTime: MediaTime;
		preset?: TextStylePreset;
	}) => {
		const activeScene = editor.scenes.getActiveScene();
		if (!activeScene) return;
		const family = String(preset?.params.fontFamily ?? "");
		if (family && !SYSTEM_FONTS.has(family)) {
			await loadFullFont({ family }).catch(() => undefined);
		}
		const element = buildTextElement({
			raw: preset
				? {
						...DEFAULTS.text.element,
						name: preset.name,
						params: {
							...DEFAULTS.text.element.params,
							...preset.params,
							content: preset.sample,
						},
					}
				: DEFAULTS.text.element,
			startTime: currentTime,
		});
		editor.timeline.insertElement({ element, placement: { mode: "auto" } });
	};

	const presets =
		group === "Todo"
			? TEXT_STYLE_PRESETS
			: TEXT_STYLE_PRESETS.filter((p) => p.group === group);

	return (
		<PanelView title="Texto">
			<div className="flex flex-col gap-3">
				<DraggableItem
					name="Texto predeterminado"
					preview={
						<div className="bg-accent flex size-full items-center justify-center rounded">
							<span className="text-xs select-none">Añadir texto</span>
						</div>
					}
					dragData={{
						id: "temp-text-id",
						type: DEFAULTS.text.element.type,
						name: DEFAULTS.text.element.name,
						content: "Texto predeterminado",
					}}
					aspectRatio={3}
					onAddToTimeline={({ currentTime }) => void insert({ currentTime })}
					shouldShowLabel={false}
				/>
				<div className="flex flex-wrap gap-1.5">
					{(["Todo", ...TEXT_STYLE_GROUPS] as const).map((g) => (
						<button
							key={g}
							type="button"
							onClick={() => setGroup(g)}
							className={cn(
								"rounded-full px-2.5 py-1 text-xs",
								group === g ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
							)}
						>
							{g}
						</button>
					))}
				</div>
				<p className="text-muted-foreground text-xs">
					Haz clic en un estilo para añadirlo en el cabezal. Luego cambia el texto,
					el contorno, la sombra o el degradado en Propiedades.
				</p>
				<div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
					{presets.map((preset) => (
						<button
							key={preset.id}
							type="button"
							title={preset.name}
							onClick={() =>
								void insert({
									currentTime: editor.playback.getCurrentTime(),
									preset,
								})
							}
							className="hover:ring-primary flex aspect-video flex-col items-center justify-center gap-1 overflow-hidden rounded-md bg-[#2a2c33] p-1 hover:ring-2"
						>
							<span className="max-w-full truncate text-lg leading-none" style={previewStyle(preset)}>
								{preset.sample}
							</span>
							<span className="text-muted-foreground text-[10px]">{preset.name}</span>
						</button>
					))}
				</div>
			</div>
		</PanelView>
	);
}
