"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/ui";
import {
	TAB_KEYS,
	tabs,
	useAssetsPanelStore,
} from "@/components/editor/panels/assets/assets-panel-store";

/** Horizontal icon + label toolbar across the top of the assets panel. */
export function TabBar() {
	const { activeTab, setActiveTab } = useAssetsPanelStore();
	const [showLeftFade, setShowLeftFade] = useState(false);
	const [showRightFade, setShowRightFade] = useState(false);
	const scrollRef = useRef<HTMLDivElement>(null);

	const checkScrollPosition = useCallback(() => {
		const element = scrollRef.current;
		if (!element) return;
		const { scrollLeft, scrollWidth, clientWidth } = element;
		setShowLeftFade(scrollLeft > 0);
		setShowRightFade(scrollLeft < scrollWidth - clientWidth - 1);
	}, []);

	useEffect(() => {
		const element = scrollRef.current;
		if (!element) return;
		checkScrollPosition();
		element.addEventListener("scroll", checkScrollPosition);
		const onWheel = (event: WheelEvent) => {
			if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
				element.scrollLeft += event.deltaY;
				event.preventDefault();
			}
		};
		element.addEventListener("wheel", onWheel, { passive: false });
		const resizeObserver = new ResizeObserver(checkScrollPosition);
		resizeObserver.observe(element);
		return () => {
			element.removeEventListener("scroll", checkScrollPosition);
			element.removeEventListener("wheel", onWheel);
			resizeObserver.disconnect();
		};
	}, [checkScrollPosition]);

	return (
		<div className="relative border-b">
			<div
				ref={scrollRef}
				className="scrollbar-hidden flex items-stretch gap-0.5 overflow-x-auto px-1 py-1"
			>
				{TAB_KEYS.map((tabKey) => {
					const tab = tabs[tabKey];
					const active = activeTab === tabKey;
					return (
						<button
							key={tabKey}
							type="button"
							aria-label={tab.label}
							aria-pressed={active}
							onClick={() => setActiveTab(tabKey)}
							className={cn(
								"flex min-w-[52px] shrink-0 flex-col items-center gap-0.5 rounded-md px-1.5 py-1 transition-colors",
								"[&_svg]:size-[18px]",
								active
									? "text-primary bg-primary/10"
									: "text-muted-foreground hover:text-foreground hover:bg-accent/60",
							)}
						>
							<tab.icon />
							<span className="text-[10px] leading-tight font-medium whitespace-nowrap">
								{tab.label}
							</span>
						</button>
					);
				})}
			</div>
			<FadeOverlay side="left" show={showLeftFade} />
			<FadeOverlay side="right" show={showRightFade} />
		</div>
	);
}

function FadeOverlay({ side, show }: { side: "left" | "right"; show: boolean }) {
	if (!show) return null;
	return (
		<div
			className={cn(
				"from-background pointer-events-none absolute top-0 bottom-0 w-6 to-transparent",
				side === "left" ? "left-0 bg-linear-to-r" : "right-0 bg-linear-to-l",
			)}
		/>
	);
}
