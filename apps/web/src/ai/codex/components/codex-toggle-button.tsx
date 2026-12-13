"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { AiBrain01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/ui";
import { useCodexChat } from "../store";

export function CodexToggleButton() {
	const open = useCodexChat((state) => state.open);
	const toggle = useCodexChat((state) => state.toggle);
	const running = useCodexChat((state) => state.runId !== null);
	return (
		<Button
			variant={open ? "secondary" : "ghost"}
			size="sm"
			onClick={toggle}
			title="Asistente de IA (Codex)"
			className={cn("relative h-8 gap-1.5 px-2.5", open && "border")}
		>
			<HugeiconsIcon icon={AiBrain01Icon} className="size-4" />
			<span className="text-xs font-medium">IA</span>
			{running && <span className="bg-primary absolute top-1 right-1 size-1.5 animate-pulse rounded-full" />}
		</Button>
	);
}
