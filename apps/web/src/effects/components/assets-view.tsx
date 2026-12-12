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
import {
	effectsRegistry,
	EFFECT_TARGET_ELEMENT_TYPES,
	getEffectsByCategory,
} from "@/effects";
import { effectPreviewService } from "@/services/renderer/effect-preview";
import { useEditor } from "@/editor/use-editor";
import { buildEffectElement, isVisualElement } from "@/timeline/element-utils";
import type { EffectCategory, EffectDefinition } from "@/effects/types";

const EFFECT_GROUP_ORDER = [
	"Dynamic",
	"Retro",
	"Light",
	"Lens",
	"Distortion",
	"Stylize",
	"Keying",
	"Plugins",
];
const FILTER_GROUP_ORDER = ["Life", "Movies", "Retro", "Mood", "B&W", "Food", "Nature", "Plugins"];

const TITLES: Record<EffectCategory, string> = {
	effect: "Effects",
	filter: "Filters",
	adjust: "Adjust",
};

const HINTS: Record<EffectCategory, string> = {
	effect: "Click to apply to the selected clip, or to add an effect layer at the playhead. Drag onto a clip or the timeline.",
	filter: "Click to apply to the selected clip, or to add a filter layer that affects everything below it.",
	adjust: "Add manual color controls. Edit the sliders in the properties panel.",
};

export function EffectsView() {
	return <EffectCatalogView category="effect" />;
}

export function FiltersView() {
	return <EffectCatalogView category="filter" />;
}

export function AdjustView() {
	return <EffectCatalogView category="adjust" />;
}

function EffectCatalogView({ category }: { category: EffectCategory }) {
	useRegistryVersion(effectsRegistry);
	const definitions = getEffectsByCategory(category).map((definition) => ({
		...definition,
		group: definition.pluginId ? "Plugins" : definition.group,
	}));
	const { query, setQuery, groups, activeGroup, setActiveGroup, filtered } = useCatalogFilter(
		definitions,
		category === "filter" ? FILTER_GROUP_ORDER : EFFECT_GROUP_ORDER,
	);
	const selected = useSelectedClip();
	const editor = useEditor();

	const appliedTypes = new Set(
		selected && isVisualElement(selected.element)
			? (selected.element.effects ?? []).map((effect) => effect.type)
			: [],
	);

	const apply = (definition: EffectDefinition) => {
		if (selected && isVisualElement(selected.element)) {
			editor.timeline.addClipEffect({
				trackId: selected.track.id,
				elementId: selected.element.id,
				effectType: definition.type,
			});
			toast.success(`${definition.name} applied to clip`);
			return;
		}
		const element = buildEffectElement({
			effectType: definition.type,
			startTime: editor.playback.getCurrentTime(),
		});
		editor.timeline.insertElement({
			placement: { mode: "auto", trackType: "effect" },
			element,
		});
		toast.success(`${definition.name} layer added`);
	};

	return (
		<PanelView title={TITLES[category]}>
			<CatalogToolbar
				query={query}
				onQueryChange={setQuery}
				groups={groups}
				activeGroup={activeGroup}
				onGroupChange={setActiveGroup}
				placeholder={`Search ${TITLES[category].toLowerCase()}`}
			/>
			<p className="text-muted-foreground pb-2 text-[11px] leading-snug">
				{selected && isVisualElement(selected.element)
					? `Applying to: ${selected.element.name}`
					: HINTS[category]}
			</p>
			{filtered.length === 0 ? (
				<EmptyHint title="Nothing found" description="Try another search or category." />
			) : (
				<CatalogGrid>
					{filtered.map((definition) => (
						<EffectCard
							key={definition.type}
							definition={definition}
							active={appliedTypes.has(definition.type)}
							onApply={() => apply(definition)}
						/>
					))}
				</CatalogGrid>
			)}
		</PanelView>
	);
}

function EffectPreviewCanvas({
	effectType,
	animate,
}: {
	effectType: string;
	animate: boolean;
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		let frame = 0;
		let start = 0;
		const render = (time = 0.6) => {
			if (canvasRef.current) {
				effectPreviewService.renderPreview({
					effectType,
					params: {},
					targetCanvas: canvasRef.current,
					time,
				});
			}
		};
		render();
		const unsubscribe = effectPreviewService.onPreviewImageReady({ callback: () => render() });
		if (animate) {
			const loop = (now: number) => {
				if (!start) start = now;
				render((now - start) / 1000);
				frame = requestAnimationFrame(loop);
			};
			frame = requestAnimationFrame(loop);
		}
		return () => {
			cancelAnimationFrame(frame);
			unsubscribe();
		};
	}, [effectType, animate]);

	return <canvas ref={canvasRef} className="size-full" />;
}

function EffectCard({
	definition,
	active,
	onApply,
}: {
	definition: EffectDefinition;
	active: boolean;
	onApply: () => void;
}) {
	const editor = useEditor();
	const [hovered, setHovered] = useState(false);

	return (
		<CatalogCard
			name={definition.name}
			active={active}
			badge={definition.pluginId ? "Plugin" : undefined}
			onClick={onApply}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
			preview={
				<EffectPreviewCanvas
					effectType={definition.type}
					animate={hovered && Boolean(definition.animated)}
				/>
			}
			draggableProps={{
				draggable: true,
				onDragStart: (event) => {
					editor.timeline.dragSource.begin({
						dataTransfer: event.dataTransfer,
						dragData: {
							id: definition.type,
							name: definition.name,
							type: "effect",
							effectType: definition.type,
							targetElementTypes: EFFECT_TARGET_ELEMENT_TYPES,
						},
					});
				},
				onDragEnd: () => editor.timeline.dragSource.end(),
			}}
		/>
	);
}
