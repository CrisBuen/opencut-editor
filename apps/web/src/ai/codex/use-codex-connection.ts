"use client";

import { useCallback, useEffect, useState } from "react";
import { create } from "zustand";
import { codexApi, isDesktopApp, type CodexModel, type CodexStatus } from "./bridge";
import { useCodexChat } from "./store";

let refreshing = false;

/** Shared by every component that shows Codex state. */
const useConnectionStore = create<{
	status: CodexStatus | null;
	models: CodexModel[];
	latest: string | null;
	loaded: boolean;
}>(() => ({ status: null, models: [], latest: null, loaded: false }));

function parseVersion(text: string | undefined): number[] | null {
	const match = text?.match(/(\d+)\.(\d+)\.(\d+)/);
	return match ? match.slice(1).map(Number) : null;
}

function isOlder(current: number[], latest: number[]): boolean {
	for (let i = 0; i < 3; i++) {
		if (current[i] !== latest[i]) return current[i] < latest[i];
	}
	return false;
}

/** Codex install / sign-in state and the models the account can use. */
export function useCodexConnection() {
	const desktop = isDesktopApp();
	const { status, models, latest, loaded } = useConnectionStore();
	const [busy, setBusy] = useState<null | "checking" | "installing" | "updating" | "login" | "logout">(null);
	const [error, setError] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		if (!desktop) return;
		setBusy("checking");
		setError(null);
		try {
			const next = await codexApi.status();
			useConnectionStore.setState({ status: next, loaded: true });
			if (next.installed) {
				codexApi
					.latestVersion()
					.then((version) => useConnectionStore.setState({ latest: version }))
					.catch(() => undefined);
			}
			if (next.installed && next.loggedIn) {
				const list = await codexApi.models().catch(() => []);
				useConnectionStore.setState({ models: list });
				const chat = useCodexChat.getState();
				const current = list.find((model) => model.slug === chat.model);
				if (!current && list[0]) {
					chat.setModel(list[0].slug);
					chat.setEffort(list[0].default_reasoning_level ?? "medium");
				}
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(null);
		}
	}, [desktop]);

	useEffect(() => {
		if (!loaded && !refreshing) {
			refreshing = true;
			void refresh().finally(() => {
				refreshing = false;
			});
		}
	}, [loaded, refresh]);

	const run = async (kind: "installing" | "updating" | "login" | "logout", action: () => Promise<unknown>) => {
		setBusy(kind);
		setError(null);
		try {
			await action();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(null);
			await refresh();
		}
	};

	const current = parseVersion(status?.version);
	const newest = parseVersion(latest ?? undefined);
	const updateAvailable = Boolean(status?.installed && current && newest && isOlder(current, newest));

	return {
		desktop,
		latest,
		updateAvailable,
		// run() refreshes status and models in the shared store afterwards.
		update: () => run("updating", codexApi.install),
		status,
		models,
		busy,
		error,
		refresh,
		install: () => run("installing", codexApi.install),
		login: () => run("login", codexApi.login),
		logout: () => run("logout", codexApi.logout),
	};
}

export const EFFORT_LABELS: Record<string, string> = {
	minimal: "Mínimo",
	low: "Bajo",
	medium: "Medio",
	high: "Alto",
	xhigh: "Muy alto",
	max: "Máximo",
	ultra: "Ultra",
};
