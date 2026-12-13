"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import {
	CatalogCard,
	CatalogGrid,
	EmptyHint,
	useRegistryVersion,
	useSelectedClip,
} from "@/components/editor/panels/assets/views/catalog";
import { Slider } from "@/components/ui/slider";
import { useEditor } from "@/editor/use-editor";
import { cn } from "@/utils/ui";
import type { TimelineElement } from "@/timeline";
import { clipAnimationsRegistry } from "../definitions";
import type {
	ClipAnimationDefinition,
	ClipAnimationKind,
	ClipAnimations,
} from "../types";

const KIND_LABELS: Record<ClipAnimationKind, string> = {
	in: "Entrada",
	out: "Salida",
	loop: "Combo / Bucle",
};

const DEFAULT_DURATION: Record<ClipAnimationKind, number> = {
	in: 0.5,
	out: 0.5,
	loop: 1.2,
};

const ANIMATABLE_TYPES = new Set(["video", "image", "text", "sticker", "graphic"]);

function readAnimations(element: TimelineElement): ClipAnimations {
	return ("clipAnimations" in element ? element.clipAnimations : undefined) ?? {};
}

export function AnimationsView() {
	useRegistryVersion(clipAnimationsRegistry);
	const editor = useEditor();
	const selected = useSelectedClip();
	const [kind, setKind] = useState<ClipAnimationKind>("in");

	const canAnimate = selected && ANIMATABLE_TYPES.has(selected.element.type);
	const animations = selected ? readAnimations(selected.element) : {};
	const current = animations[kind];
	const definitions = clipAnimationsRegistry
		.getAll()
		.filter((definition) => definition.kinds.includes(kind));

	const update = (next: ClipAnimations) => {
		if (!selected) return;
		editor.timeline.updateElements({
			updates: [
				{
					trackId: selected.track.id,
					elementId: selected.element.id,
					patch: { clipAnimations: next } as Partial<TimelineElement>,
				},
			],
		});
	};

	const setSlot = (value: ClipAnimations[ClipAnimationKind]) => {
		const next = { ...animations, [kind]: value };
		if (!value) delete next[kind];
		update(next);
	};

	return (
		<PanelView title="Animación">
			<div className="bg-accent/60 mb-3 grid grid-cols-3 gap-1 rounded-md p-1">
				{(Object.keys(KIND_LABELS) as ClipAnimationKind[]).map((key) => (
					<button
						key={key}
						type="button"
						onClick={() => setKind(key)}
						className={cn(
							"rounded px-2 py-1 text-[11px] font-medium transition-colors",
							kind === key
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						{KIND_LABELS[key]}
						{animations[key] && <span className="text-primary ml-1">●</span>}
					</button>
				))}
			</div>

			{!canAnimate ? (
				<EmptyHint
					title="Selecciona un clip"
					description="Selecciona un video, imagen, texto, sticker o forma en la línea de tiempo para animarlo."
				/>
			) : (
				<>
					{current && (
						<div className="bg-accent/40 mb-3 flex flex-col gap-2 rounded-md p-2.5">
							<div className="flex items-center justify-between text-[11px]">
								<span>{clipAnimationsRegistry.tryGet(current.type)?.name ?? current.type}</span>
								<span className="text-muted-foreground tabular-nums">
									{kind === "loop" ? "Ciclo " : ""}
									{current.duration.toFixed(1)}s
								</span>
							</div>
							<Slider
								min={0.1}
								max={kind === "loop" ? 6 : 5}
								step={0.1}
								value={[current.duration]}
								onValueChange={([duration]) => setSlot({ ...current, duration })}
							/>
						</div>
					)}
					<CatalogGrid min={72}>
						<CatalogCard
							name="Ninguna"
							active={!current}
							onClick={() => setSlot(undefined)}
							preview={
								<div className="text-muted-foreground flex size-full items-center justify-center">
									<HugeiconsIcon icon={Cancel01Icon} className="size-5" />
								</div>
							}
						/>
						{definitions.map((definition) => (
							<AnimationCard
								key={definition.type}
								definition={definition}
								kind={kind}
								active={current?.type === definition.type}
								onApply={() =>
									setSlot({
										type: definition.type,
										duration: current?.duration ?? DEFAULT_DURATION[kind],
									})
								}
							/>
						))}
					</CatalogGrid>
				</>
			)}
		</PanelView>
	);
}

/** Thumbnail that plays the animation on a small card while hovered. */
function AnimationCard({
	definition,
	kind,
	active,
	onApply,
}: {
	definition: ClipAnimationDefinition;
	kind: ClipAnimationKind;
	active: boolean;
	onApply: () => void;
}) {
	const boxRef = useRef<HTMLDivElement>(null);
	const [hovered, setHovered] = useState(false);

	useEffect(() => {
		const box = boxRef.current;
		if (!box) return;
		const paint = (progress: number) => {
			const sample = definition.sample(progress);
			const scale = sample.scale ?? 1;
			let opacity = sample.opacity ?? 1;
			let clip = "none";
			if (sample.shader) {
				const p = sample.shader.progress;
				const kindId = sample.shader.kind;
				if (kindId === 2) clip = `inset(0 ${100 - p * 100}% 0 0)`;
				else if (kindId === 3) clip = `inset(0 0 0 ${100 - p * 100}%)`;
				else if (kindId === 4) clip = `inset(${100 - p * 100}% 0 0 0)`;
				else if (kindId === 5) clip = `inset(0 0 ${100 - p * 100}% 0)`;
				else opacity *= p;
			}
			box.style.transform = `translate(${(sample.dx ?? 0) * 100}%, ${(sample.dy ?? 0) * 100}%) rotate(${sample.rotate ?? 0}deg) scale(${scale})`;
			box.style.opacity = String(Math.max(0, Math.min(1, opacity)));
			box.style.clipPath = clip;
		};
		paint(kind === "loop" ? 0 : 1);
		if (!hovered) return;
		let frame = 0;
		let start = 0;
		const cycle = kind === "loop" ? 1600 : 1300;
		const loop = (now: number) => {
			if (!start) start = now;
			const t = ((now - start) % cycle) / cycle;
			// in: play reveal then hold, out: hold then hide, loop: phase
			let progress = t;
			if (kind === "in") progress = Math.min(1, t / 0.7);
			if (kind === "out") progress = Math.min(1, (1 - t) / 0.7);
			paint(progress);
			frame = requestAnimationFrame(loop);
		};
		frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(frame);
	}, [definition, kind, hovered]);

	return (
		<CatalogCard
			name={definition.name}
			active={active}
			badge={definition.pluginId ? "Plugin" : undefined}
			onClick={onApply}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
			preview={
				<div className="flex size-full items-center justify-center overflow-hidden">
					<div
						ref={boxRef}
						className="from-primary/90 size-1/2 rounded-md bg-gradient-to-br to-fuchsia-500/80 shadow-lg"
					/>
				</div>
			}
		/>
	);
}
