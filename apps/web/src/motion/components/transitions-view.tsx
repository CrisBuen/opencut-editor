"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import {
	CatalogCard,
	CatalogGrid,
	CatalogToolbar,
	EmptyHint,
	useCatalogFilter,
	useRegistryVersion,
	useSelectedClip,
} from "@/components/editor/panels/assets/views/catalog";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/editor/use-editor";
import { effectPreviewService } from "@/services/renderer/effect-preview";
import { GENERIC_PARAM_COUNT } from "@/effects/generic";
import { TICKS_PER_SECOND } from "@/wasm/media-time";
import type { ImageElement, TimelineTrack, VideoElement } from "@/timeline";
import { transitionsRegistry } from "../definitions";
import type { TransitionDefinition } from "../types";

const GROUP_ORDER = ["Básicas", "Barridos", "Formas", "Deslizar", "Cámara", "Efectos", "Plugins"];
const CUT_TOLERANCE = TICKS_PER_SECOND / 60;

type CutTarget = {
	track: TimelineTrack;
	element: VideoElement | ImageElement;
	previousName: string;
};

function isMediaClip(element: { type: string }): element is VideoElement | ImageElement {
	return element.type === "video" || element.type === "image";
}

/** The clip right after a cut: the selected clip, or the cut nearest to the playhead on the main track. */
function useCutTarget(): CutTarget | null {
	const selected = useSelectedClip();
	const playhead = useEditor((e) => e.playback.getCurrentTime());
	const tracks = useEditor((e) => e.scenes.getActiveSceneOrNull()?.tracks);

	const findPrevious = (track: TimelineTrack, element: VideoElement | ImageElement) =>
		track.elements.find(
			(candidate) =>
				candidate.id !== element.id &&
				isMediaClip(candidate) &&
				Math.abs(candidate.startTime + candidate.duration - element.startTime) <= CUT_TOLERANCE,
		);

	if (selected && isMediaClip(selected.element)) {
		const previous = findPrevious(selected.track, selected.element);
		if (previous) {
			return { track: selected.track, element: selected.element, previousName: previous.name };
		}
	}

	const main = tracks?.main;
	if (!main) return null;
	let best: CutTarget | null = null;
	let bestDistance = Number.POSITIVE_INFINITY;
	for (const element of main.elements) {
		if (!isMediaClip(element)) continue;
		const previous = findPrevious(main as TimelineTrack, element);
		if (!previous) continue;
		const distance = Math.abs(element.startTime - playhead);
		if (distance < bestDistance) {
			bestDistance = distance;
			best = { track: main as TimelineTrack, element, previousName: previous.name };
		}
	}
	return best;
}

export function TransitionsView() {
	useRegistryVersion(transitionsRegistry);
	const editor = useEditor();
	const target = useCutTarget();
	const definitions = transitionsRegistry.getAll().map((definition) => ({
		...definition,
		group: definition.pluginId ? "Plugins" : definition.group,
		keywords: [definition.type],
	}));
	const { query, setQuery, groups, activeGroup, setActiveGroup, filtered } = useCatalogFilter(
		definitions,
		GROUP_ORDER,
	);
	const current = target?.element.transitionIn;

	const setTransition = (transitionIn: VideoElement["transitionIn"] | undefined) => {
		if (!target) return;
		editor.timeline.updateElements({
			updates: [
				{
					trackId: target.track.id,
					elementId: target.element.id,
					patch: { transitionIn },
				},
			],
		});
	};

	const apply = (definition: TransitionDefinition) => {
		if (!target) {
			toast.error("Coloca dos clips seguidos en una pista para añadir una transición.");
			return;
		}
		setTransition({
			type: definition.type,
			duration: current?.duration ?? definition.defaultDuration,
		});
		toast.success(`${definition.name} added between “${target.previousName}” and “${target.element.name}”`);
	};

	return (
		<PanelView title="Transiciones">
			<CatalogToolbar
				query={query}
				onQueryChange={setQuery}
				groups={groups}
				activeGroup={activeGroup}
				onGroupChange={setActiveGroup}
				placeholder="Buscar transiciones"
			/>
			{target ? (
				<div className="bg-accent/40 mb-3 flex flex-col gap-2 rounded-md p-2.5">
					<span className="text-muted-foreground text-[11px] leading-snug">
						Cut: <span className="text-foreground">{target.previousName}</span> →{" "}
						<span className="text-foreground">{target.element.name}</span>
					</span>
					{current && (
						<>
							<div className="flex items-center justify-between text-[11px]">
								<span>
									{transitionsRegistry.tryGet(current.type)?.name ?? current.type}
								</span>
								<span className="text-muted-foreground tabular-nums">
									{current.duration.toFixed(1)}s
								</span>
							</div>
							<Slider
								min={0.1}
								max={3}
								step={0.1}
								value={[current.duration]}
								onValueChange={([value]) =>
									setTransition({ ...current, duration: value })
								}
							/>
							<Button variant="secondary" size="sm" onClick={() => setTransition(undefined)}>
								Quitar transición
							</Button>
						</>
					)}
				</div>
			) : (
				<p className="text-muted-foreground pb-2 text-[11px] leading-snug">
					Pon dos clips seguidos en la misma pista y haz clic en una transición. Se añade en el
					clip seleccionado o en el corte más cercano al cabezal.
				</p>
			)}
			{filtered.length === 0 ? (
				<EmptyHint title="No se encontró nada" />
			) : (
				<CatalogGrid>
					{filtered.map((definition) => (
						<TransitionCard
							key={definition.type}
							definition={definition}
							active={current?.type === definition.type}
							onApply={() => apply(definition)}
						/>
					))}
				</CatalogGrid>
			)}
		</PanelView>
	);
}

function transitionPasses(definition: TransitionDefinition, progress: number, role: number) {
	const params = definition.shader ? [progress, role] : [definition.shaderKind, progress, role];
	while (params.length < GENERIC_PARAM_COUNT) params.push(0);
	return [
		{
			shader: definition.shader ?? "transition",
			uniforms: { u_params: params, u_time: progress },
		},
	];
}

function TransitionCard({
	definition,
	active,
	onApply,
}: {
	definition: TransitionDefinition;
	active: boolean;
	onApply: () => void;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [hovered, setHovered] = useState(false);

	useEffect(() => {
		let frame = 0;
		let start = 0;
		const render = (progress: number) => {
			if (!canvasRef.current) return;
			effectPreviewService.renderPasses({
				passes: transitionPasses(definition, progress, 1),
				targetCanvas: canvasRef.current,
			});
		};
		render(0.55);
		const unsubscribe = effectPreviewService.onPreviewImageReady({ callback: () => render(0.55) });
		if (hovered) {
			const loop = (now: number) => {
				if (!start) start = now;
				render(((now - start) / 1200) % 1);
				frame = requestAnimationFrame(loop);
			};
			frame = requestAnimationFrame(loop);
		}
		return () => {
			cancelAnimationFrame(frame);
			unsubscribe();
		};
	}, [definition, hovered]);

	return (
		<CatalogCard
			name={definition.name}
			active={active}
			badge={definition.pluginId ? "Plugin" : undefined}
			onClick={onApply}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
			preview={<canvas ref={canvasRef} className="size-full" />}
		/>
	);
}
