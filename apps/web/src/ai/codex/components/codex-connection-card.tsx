"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { HugeiconsIcon } from "@hugeicons/react";
import { AiBrain01Icon, CheckmarkCircle02Icon, Folder01Icon } from "@hugeicons/core-free-icons";
import { codexApi } from "../bridge";
import { useCodexConnection } from "../use-codex-connection";
import { CodexUpdateBanner } from "./codex-update-banner";

export function CodexConnectionCard() {
	const { desktop, status, busy, error, install, login, logout, refresh } = useCodexConnection();

	return (
		<div className="bg-accent/40 flex flex-col gap-3 rounded-lg border p-3">
			<div className="flex items-center gap-2.5">
				<div className="bg-foreground text-background flex size-9 items-center justify-center rounded-lg">
					<HugeiconsIcon icon={AiBrain01Icon} className="size-5" />
				</div>
				<div className="min-w-0 flex-1">
					<div className="text-sm font-semibold">Codex</div>
					<div className="text-muted-foreground text-[11px] leading-tight">
						Asistente de IA con tu cuenta de ChatGPT (Plus, Pro o Business)
					</div>
				</div>
				{status?.loggedIn && (
					<span className="flex items-center gap-1 text-[11px] font-medium text-emerald-500">
						<HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5" />
						Conectado
					</span>
				)}
			</div>

			{!desktop ? (
				<p className="text-muted-foreground text-xs">
					La conexión con Codex está disponible en la app de escritorio de OpenCut Editor.
				</p>
			) : busy === "checking" && !status ? (
				<div className="text-muted-foreground flex items-center gap-2 text-xs">
					<Spinner className="size-3.5" /> Comprobando…
				</div>
			) : !status?.installed ? (
				<div className="flex flex-col gap-2">
					<p className="text-muted-foreground text-xs">
						Codex CLI no está instalado. Se instala con npm (necesitas Node.js).
					</p>
					<Button size="sm" onClick={install} disabled={busy !== null}>
						{busy === "installing" ? <Spinner className="size-3.5" /> : null}
						Instalar Codex
					</Button>
				</div>
			) : !status.loggedIn ? (
				<div className="flex flex-col gap-2">
					<p className="text-muted-foreground text-xs">
						Se abrirá tu navegador para iniciar sesión con tu cuenta de ChatGPT.
					</p>
					<Button size="sm" onClick={login} disabled={busy !== null}>
						{busy === "login" ? <Spinner className="size-3.5" /> : null}
						{busy === "login" ? "Esperando al navegador…" : "Iniciar sesión con ChatGPT"}
					</Button>
				</div>
			) : (
				<div className="flex flex-col gap-2">
					<p className="text-muted-foreground text-[11px]">
						{status.detail} · {status.version}
					</p>
					<div className="flex gap-2">
						<Button size="sm" variant="secondary" onClick={() => codexApi.openWorkspace()}>
							<HugeiconsIcon icon={Folder01Icon} className="size-3.5" />
							Carpeta de trabajo
						</Button>
						<Button size="sm" variant="outline" onClick={logout} disabled={busy !== null}>
							Cerrar sesión
						</Button>
					</div>
				</div>
			)}

			{desktop && <CodexUpdateBanner />}
			{error && <p className="text-destructive text-[11px] whitespace-pre-wrap">{error.slice(-400)}</p>}
			{desktop && status && (
				<button
					type="button"
					onClick={refresh}
					className="text-muted-foreground hover:text-foreground self-start text-[11px] underline-offset-2 hover:underline"
				>
					Volver a comprobar
				</button>
			)}
		</div>
	);
}
