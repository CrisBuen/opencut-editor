"use client";

import { type Tab, useAssetsPanelStore } from "@/components/editor/panels/assets/assets-panel-store";
import { TabBar } from "./tabbar";
import { Captions } from "@/subtitles/components/assets-view";
import { MediaView } from "./views/assets";
import { SettingsView } from "./views/settings";
import { SoundsView } from "@/sounds/components/assets-view";
import { StickersView } from "@/stickers/components/assets-view";
import { TextView } from "@/text/components/assets-view";
import { AdjustView, EffectsView, FiltersView } from "@/effects/components/assets-view";
import { TransitionsView } from "@/motion/components/transitions-view";
import { AnimationsView } from "@/motion/components/animations-view";
import { PluginsView } from "@/plugins/components/plugins-view";

export function AssetsPanel() {
	const { activeTab } = useAssetsPanelStore();

	const viewMap: Record<Tab, React.ReactNode> = {
		media: <MediaView />,
		sounds: <SoundsView />,
		text: <TextView />,
		stickers: <StickersView />,
		effects: <EffectsView />,
		transitions: <TransitionsView />,
		filters: <FiltersView />,
		adjustment: <AdjustView />,
		animation: <AnimationsView />,
		captions: <Captions />,
		plugins: <PluginsView />,
		settings: <SettingsView />,
	};

	return (
		<div className="panel bg-background flex h-full flex-col rounded-sm border overflow-hidden">
			<TabBar />
			<div className="min-h-0 flex-1 overflow-hidden">{viewMap[activeTab]}</div>
		</div>
	);
}
