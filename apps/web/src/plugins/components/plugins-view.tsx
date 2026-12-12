"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { PanelView } from "@/components/editor/panels/assets/views/base-panel";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { pluginManager } from "../manager";
import type { PluginLoadResult } from "../types";

const EXAMPLES = [
	{ file: "neon-pack.json", name: "Neon Pack", description: "Animated neon edges + Thermal filter" },
	{ file: "shape-transitions.json", name: "Shape Transitions", description: "Heart, Blinds and Clock wipes" },
	{ file: "bouncy-animations.json", name: "Bouncy Animations", description: "Squash, Jump and Tilt" },
];

function usePlugins() {
	useSyncExternalStore(pluginManager.subscribe, pluginManager.getVersion, () => 0);
	return pluginManager.list();
}

function report(result: PluginLoadResult, name: string) {
	if (result.errors.length > 0) {
		toast.warning(`${name}: ${result.loaded} item(s) loaded, ${result.errors.length} failed`, {
			description: result.errors.slice(0, 3).join("\n"),
		});
	} else {
		toast.success(`${name} installed (${result.loaded} item${result.loaded === 1 ? "" : "s"})`);
	}
}

export function PluginsView() {
	const plugins = usePlugins();
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [busy, setBusy] = useState(false);

	const installJson = (json: unknown, fallbackName: string) => {
		try {
			const result = pluginManager.install(json);
			const name =
				(json as { name?: string } | null)?.name ?? fallbackName;
			report(result, name);
		} catch (error) {
			toast.error("Could not install plugin", {
				description: error instanceof Error ? error.message : String(error),
			});
		}
	};

	const handleFiles = async (files: FileList | null) => {
		if (!files) return;
		for (const file of Array.from(files)) {
			try {
				installJson(JSON.parse(await file.text()), file.name);
			} catch {
				toast.error(`${file.name} is not valid JSON`);
			}
		}
	};

	const installExample = async (file: string, name: string) => {
		setBusy(true);
		try {
			const response = await fetch(`/plugins/${file}`);
			installJson(await response.json(), name);
		} catch (error) {
			toast.error(`Could not load ${name}`, {
				description: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setBusy(false);
		}
	};

	const installedIds = new Set(plugins.map((plugin) => plugin.manifest.id));

	return (
		<PanelView
			title="Plugins"
			actions={
				<Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
					Install from file
				</Button>
			}
		>
			<input
				ref={fileInputRef}
				type="file"
				accept="application/json,.json"
				multiple
				className="hidden"
				onChange={(event) => {
					void handleFiles(event.target.files);
					event.target.value = "";
				}}
			/>

			<div className="flex flex-col gap-4 pb-6">
				<section className="flex flex-col gap-2">
					<h3 className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
						Installed
					</h3>
					{plugins.length === 0 && (
						<p className="text-muted-foreground text-xs">
							No plugins yet. Install a .json plugin or try an example below.
						</p>
					)}
					{plugins.map((plugin) => {
						const { manifest } = plugin;
						const result = pluginManager.getResult(manifest.id);
						const counts = [
							manifest.effects?.length ? `${manifest.effects.length} effects` : null,
							manifest.transitions?.length ? `${manifest.transitions.length} transitions` : null,
							manifest.animations?.length ? `${manifest.animations.length} animations` : null,
						].filter(Boolean);
						return (
							<div key={manifest.id} className="bg-accent/40 flex flex-col gap-1.5 rounded-md p-2.5">
								<div className="flex items-center justify-between gap-2">
									<div className="min-w-0">
										<div className="truncate text-sm font-medium">{manifest.name}</div>
										<div className="text-muted-foreground truncate text-[11px]">
											v{manifest.version}
											{manifest.author ? ` · ${manifest.author}` : ""}
										</div>
									</div>
									<Switch
										checked={plugin.enabled}
										onCheckedChange={(checked) => pluginManager.setEnabled(manifest.id, checked)}
										aria-label={`Enable ${manifest.name}`}
									/>
								</div>
								{manifest.description && (
									<p className="text-muted-foreground text-[11px] leading-snug">{manifest.description}</p>
								)}
								<div className="flex items-center justify-between">
									<span className="text-muted-foreground text-[11px]">{counts.join(" · ")}</span>
									<Button
										size="sm"
										variant="ghost"
										className="h-6 px-2 text-[11px]"
										onClick={() => {
											pluginManager.uninstall(manifest.id);
											toast(`${manifest.name} removed`);
										}}
									>
										Remove
									</Button>
								</div>
								{result && result.errors.length > 0 && plugin.enabled && (
									<pre className="text-destructive max-h-24 overflow-auto text-[10px] whitespace-pre-wrap">
										{result.errors.join("\n")}
									</pre>
								)}
							</div>
						);
					})}
				</section>

				<section className="flex flex-col gap-2">
					<h3 className="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
						Example plugins
					</h3>
					{EXAMPLES.map((example) => {
						const installed = installedIds.has(`opencut.examples.${example.file.replace(".json", "")}`);
						return (
							<div key={example.file} className="flex items-center justify-between gap-2">
								<div className="min-w-0">
									<div className="truncate text-xs font-medium">{example.name}</div>
									<div className="text-muted-foreground truncate text-[11px]">{example.description}</div>
								</div>
								<div className="flex shrink-0 gap-1">
									<Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" asChild>
										<a href={`/plugins/${example.file}`} download>
											JSON
										</a>
									</Button>
									<Button
										size="sm"
										variant={installed ? "secondary" : "default"}
										className="h-7 px-2 text-[11px]"
										disabled={busy}
										onClick={() => void installExample(example.file, example.name)}
									>
										{installed ? "Reinstall" : "Install"}
									</Button>
								</div>
							</div>
						);
					})}
				</section>

				<section className="text-muted-foreground flex flex-col gap-1 text-[11px] leading-snug">
					<h3 className="text-[11px] font-semibold tracking-wide uppercase">Make your own</h3>
					<p>
						A plugin is a JSON file with effects, filters, transitions and animations. Shaders are
						WGSL functions <code className="text-foreground">fn effect(uv: vec2f) -&gt; vec4f</code>{" "}
						and are checked before they run. Download an example as a template; the full guide is in{" "}
						<code className="text-foreground">docs/plugins.md</code>.
					</p>
				</section>
			</div>
		</PanelView>
	);
}
