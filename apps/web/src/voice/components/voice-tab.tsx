import { useMemo, useState } from "react";
import { useEditor } from "@/editor/use-editor";
import type { AudioElement, VideoElement, VoiceEffectConfig } from "@/timeline";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/utils/ui";
import { VOICE_CATEGORIES, VOICE_EFFECTS, type VoiceCategory } from "../definitions";

export function VoiceTab({
	element,
	trackId,
}: {
	element: AudioElement | VideoElement;
	trackId: string;
}) {
	const editor = useEditor();
	const [category, setCategory] = useState<VoiceCategory>("filtros");
	const [query, setQuery] = useState("");
	const current = element.voiceEffect;
	const [strength, setStrength] = useState(current?.strength ?? 100);

	const apply = (voiceEffect: VoiceEffectConfig | undefined) => {
		editor.timeline.updateElements({
			updates: [{ trackId, elementId: element.id, patch: { voiceEffect } }],
		});
	};

	const effects = useMemo(() => {
		const q = query.trim().toLowerCase();
		return VOICE_EFFECTS.filter((effect) =>
			q ? effect.name.toLowerCase().includes(q) : effect.category === category,
		);
	}, [category, query]);

	return (
		<div className="flex flex-col gap-3 p-3">
			<div className="bg-muted/40 flex items-center justify-between rounded-md px-3 py-2">
				<div className="flex flex-col">
					<span className="text-sm">Reducir ruido</span>
					<span className="text-muted-foreground text-[11px]">
						Quita el ruido de fondo y deja la voz limpia
					</span>
				</div>
				<Switch
					checked={element.denoise === true}
					onCheckedChange={(checked) =>
						editor.timeline.updateElements({
							updates: [
								{
									trackId,
									elementId: element.id,
									patch: { denoise: checked || undefined },
								},
							],
						})
					}
				/>
			</div>
			<div className="bg-muted/50 grid grid-cols-2 gap-1 rounded-md p-1">
				{VOICE_CATEGORIES.map((c) => (
					<button
						key={c.id}
						type="button"
						onClick={() => {
							setCategory(c.id);
							setQuery("");
						}}
						className={cn(
							"rounded px-2 py-1 text-xs",
							category === c.id && !query
								? "bg-background text-foreground shadow-sm"
								: "text-muted-foreground",
						)}
					>
						{c.name}
					</button>
				))}
			</div>
			<input
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				placeholder="Buscar voces"
				className="bg-muted/40 border-border rounded-md border px-2 py-1.5 text-xs outline-none"
			/>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
				{!query && (
					<VoiceButton
						name="Original"
						active={!current}
						onClick={() => apply(undefined)}
					/>
				)}
				{effects.map((effect) => (
					<VoiceButton
						key={effect.id}
						name={effect.name}
						active={current?.id === effect.id}
						onClick={() => apply({ id: effect.id, strength })}
					/>
				))}
			</div>
			<div className="flex flex-col gap-2 pt-1">
				<div className="flex justify-between text-xs">
					<span>Fuerza</span>
					<span className="text-muted-foreground">{strength}</span>
				</div>
				<Slider
					value={[strength]}
					min={0}
					max={100}
					step={1}
					disabled={!current}
					onValueChange={([value]) => setStrength(value)}
					onValueCommit={([value]) => {
						if (current) apply({ ...current, strength: value });
					}}
				/>
			</div>
		</div>
	);
}

function VoiceButton({
	name,
	active,
	onClick,
}: {
	name: string;
	active: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className={cn(
				"bg-muted/50 hover:bg-muted flex aspect-square items-center justify-center rounded-md border p-1 text-center text-[11px] leading-tight",
				active ? "border-primary text-primary" : "border-transparent",
			)}
		>
			{name}
		</button>
	);
}
