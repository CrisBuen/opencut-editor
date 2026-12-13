"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCodexConnection } from "../use-codex-connection";

/** Shown when the installed Codex CLI is older than the one on npm. */
export function CodexUpdateBanner() {
	const { updateAvailable, latest, status, busy, update } = useCodexConnection();
	if (!updateAvailable && busy !== "updating") return null;
	const current = status?.version?.match(/\d+\.\d+\.\d+/)?.[0];
	return (
		<div className="flex items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-2">
			<p className="flex-1 text-[11px] leading-snug">
				Hay una versión nueva de Codex ({current} → {latest}) con más modelos.
			</p>
			<Button size="sm" onClick={update} disabled={busy !== null}>
				{busy === "updating" ? <Spinner className="size-3.5" /> : null}
				{busy === "updating" ? "Actualizando…" : "Actualizar Codex"}
			</Button>
		</div>
	);
}
