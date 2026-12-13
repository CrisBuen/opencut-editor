"use client";

import { useCallback, useEffect, useState } from "react";
import { codexApi, isDesktopApp, type CodexModel, type CodexStatus } from "./bridge";
import { useCodexChat } from "./store";

let cachedStatus: CodexStatus | null = null;
let cachedModels: CodexModel[] | null = null;

/** Codex install / sign-in state and the models the account can use. */
export function useCodexConnection() {
	const desktop = isDesktopApp();
	const [status, setStatus] = useState<CodexStatus | null>(cachedStatus);
	const [models, setModels] = useState<CodexModel[]>(cachedModels ?? []);
	const [busy, setBusy] = useState<null | "checking" | "installing" | "login" | "logout">(null);
	const [error, setError] = useState<string | null>(null);

	const refresh = useCallback(async () => {
		if (!desktop) return;
		setBusy("checking");
		setError(null);
		try {
			const next = await codexApi.status();
			cachedStatus = next;
			setStatus(next);
			if (next.installed && next.loggedIn) {
				const list = await codexApi.models().catch(() => []);
				cachedModels = list;
				setModels(list);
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
		if (!cachedStatus) void refresh();
	}, [refresh]);

	const run = async (kind: "installing" | "login" | "logout", action: () => Promise<unknown>) => {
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

	return {
		desktop,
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
