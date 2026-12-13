"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/utils/ui";
import { useEditor } from "@/editor/use-editor";
import type { TimelineElement, TimelineTrack } from "@/timeline";

/** Search box + category chips shared by the catalog tabs (effects, filters...). */
export function CatalogToolbar({
	query,
	onQueryChange,
	groups,
	activeGroup,
	onGroupChange,
	placeholder = "Buscar",
}: {
	query: string;
	onQueryChange: (value: string) => void;
	groups: string[];
	activeGroup: string;
	onGroupChange: (group: string) => void;
	placeholder?: string;
}) {
	return (
		<div className="flex flex-col gap-2 pb-2">
			<label className="bg-accent/60 focus-within:ring-primary/60 flex h-8 items-center gap-2 rounded-md px-2.5 focus-within:ring-1">
				<HugeiconsIcon icon={Search01Icon} className="text-muted-foreground size-3.5" />
				<input
					value={query}
					onChange={(event) => onQueryChange(event.target.value)}
					placeholder={placeholder}
					className="placeholder:text-muted-foreground w-full bg-transparent text-xs outline-none"
				/>
			</label>
			{groups.length > 1 && (
				<div className="scrollbar-hidden flex gap-1.5 overflow-x-auto">
					{groups.map((group) => (
						<button
							key={group}
							type="button"
							onClick={() => onGroupChange(group)}
							className={cn(
								"shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
								activeGroup === group
									? "bg-primary text-primary-foreground"
									: "bg-accent/60 text-muted-foreground hover:text-foreground",
							)}
						>
							{group}
						</button>
					))}
				</div>
			)}
		</div>
	);
}

export function CatalogGrid({ children, min = 84 }: { children: ReactNode; min?: number }) {
	return (
		<div
			className="grid gap-2 pb-4"
			style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}
		>
			{children}
		</div>
	);
}

/** A clickable thumbnail card with a label, CapCut-style. */
export function CatalogCard({
	name,
	preview,
	active,
	badge,
	onClick,
	onMouseEnter,
	onMouseLeave,
	draggableProps,
}: {
	name: string;
	preview: ReactNode;
	active?: boolean;
	badge?: string;
	onClick?: () => void;
	onMouseEnter?: () => void;
	onMouseLeave?: () => void;
	draggableProps?: React.HTMLAttributes<HTMLButtonElement> & { draggable?: boolean };
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			onMouseEnter={onMouseEnter}
			onMouseLeave={onMouseLeave}
			className="group flex min-w-0 flex-col gap-1 text-left"
			{...draggableProps}
		>
			<div
				className={cn(
					"bg-accent relative aspect-square w-full overflow-hidden rounded-md ring-2 ring-transparent transition-all",
					"group-hover:ring-primary/50",
					active && "ring-primary",
				)}
			>
				{preview}
				{active && (
					<div className="bg-primary text-primary-foreground absolute top-1 right-1 flex size-4 items-center justify-center rounded-full">
						<HugeiconsIcon icon={Tick02Icon} className="size-3" />
					</div>
				)}
				{badge && (
					<div className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] font-medium text-white">
						{badge}
					</div>
				)}
			</div>
			<span
				className={cn(
					"truncate text-[11px]",
					active ? "text-primary" : "text-muted-foreground group-hover:text-foreground",
				)}
			>
				{name}
			</span>
		</button>
	);
}

export function EmptyHint({ title, description }: { title: string; description?: string }) {
	return (
		<div className="text-muted-foreground flex flex-col items-center gap-1 px-4 py-10 text-center">
			<span className="text-foreground text-sm font-medium">{title}</span>
			{description && <span className="text-xs">{description}</span>}
		</div>
	);
}

/** Filters a list by search text and active group ("Todo" shows everything). */
export function useCatalogFilter<T extends { name: string; group?: string; keywords?: string[] }>(
	items: T[],
	groupOrder: string[] = [],
) {
	const [query, setQuery] = useState("");
	const [activeGroup, setActiveGroup] = useState("Todo");

	const groups = useMemo(() => {
		const present = new Set(items.map((item) => item.group ?? "Otros"));
		const ordered = groupOrder.filter((group) => present.has(group));
		const rest = [...present].filter((group) => !groupOrder.includes(group)).sort();
		return ["Todo", ...ordered, ...rest];
	}, [items, groupOrder]);

	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		return items.filter((item) => {
			if (activeGroup !== "Todo" && (item.group ?? "Otros") !== activeGroup) return false;
			if (!needle) return true;
			return (
				item.name.toLowerCase().includes(needle) ||
				(item.keywords ?? []).some((keyword) => keyword.toLowerCase().includes(needle))
			);
		});
	}, [items, query, activeGroup]);

	return { query, setQuery, activeGroup, setActiveGroup, groups, filtered };
}

/** Re-renders when a definition registry changes (plugins loading/unloading). */
export function useRegistryVersion(registry: {
	subscribe: (listener: () => void) => () => void;
	getVersion: () => number;
}): number {
	return useSyncExternalStore(registry.subscribe.bind(registry), registry.getVersion.bind(registry), () => 0);
}

export interface SelectedClip {
	track: TimelineTrack;
	element: TimelineElement;
}

/** The single selected timeline element, if exactly one is selected. */
export function useSelectedClip(): SelectedClip | null {
	const editor = useEditor();
	const selected = useEditor((e) => e.selection.getSelectedElements());
	// Re-evaluate when the timeline changes so the panel shows fresh values.
	useEditor((e) => e.scenes.getActiveSceneOrNull()?.tracks);
	if (selected.length !== 1) return null;
	const [entry] = editor.timeline.getElementsWithTracks({ elements: selected });
	return entry ?? null;
}
