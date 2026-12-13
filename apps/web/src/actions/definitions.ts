import type { ShortcutKey } from "@/actions/keybinding";
import type { TActionWithOptionalArgs } from "./types";

export type TActionCategory =
	| "playback"
	| "navigation"
	| "editing"
	| "selection"
	| "history"
	| "timeline"
	| "controls"
	| "assets";

export interface TActionBaseDefinition {
	description: string;
	category: TActionCategory;
	args?: Record<string, unknown>;
}

export interface TActionDefinition extends TActionBaseDefinition {
	defaultShortcuts?: readonly ShortcutKey[];
}

export const ACTIONS = {
	"toggle-play": {
		description: "Reproducir/Pausar",
		category: "playback",
	},
	"stop-playback": {
		description: "Detener reproducción",
		category: "playback",
	},
	"seek-forward": {
		description: "Avanzar 1 segundo",
		category: "playback",
		args: { seconds: "number" },
	},
	"seek-backward": {
		description: "Retroceder 1 segundo",
		category: "playback",
		args: { seconds: "number" },
	},
	"frame-step-forward": {
		description: "Fotograma siguiente",
		category: "navigation",
	},
	"frame-step-backward": {
		description: "Fotograma anterior",
		category: "navigation",
	},
	"jump-forward": {
		description: "Saltar 5 segundos adelante",
		category: "navigation",
		args: { seconds: "number" },
	},
	"jump-backward": {
		description: "Saltar 5 segundos atrás",
		category: "navigation",
		args: { seconds: "number" },
	},
	"goto-start": {
		description: "Ir al inicio",
		category: "navigation",
	},
	"goto-end": {
		description: "Ir al final",
		category: "navigation",
	},
	split: {
		description: "Dividir en el cabezal",
		category: "editing",
	},
	"split-left": {
		description: "Dividir y quitar la izquierda",
		category: "editing",
	},
	"split-right": {
		description: "Dividir y quitar la derecha",
		category: "editing",
	},
	"delete-selected": {
		description: "Eliminar selección",
		category: "editing",
	},
	"copy-selected": {
		description: "Copiar elementos",
		category: "editing",
	},
	"paste-copied": {
		description: "Pegar en el cabezal",
		category: "editing",
	},
	"toggle-snapping": {
		description: "Activar/desactivar ajuste",
		category: "editing",
	},
	"toggle-ripple-editing": {
		description: "Activar/desactivar edición en cadena",
		category: "editing",
	},
	"toggle-source-audio": {
		description: "Extraer o recuperar el audio original",
		category: "editing",
	},
	"select-all": {
		description: "Seleccionar todos los elementos",
		category: "selection",
	},
	"cancel-interaction": {
		description: "Cancelar acción actual",
		category: "controls",
	},
	"deselect-all": {
		description: "Deseleccionar todo",
		category: "selection",
	},
	"duplicate-selected": {
		description: "Duplicar elemento seleccionado",
		category: "selection",
	},
	"toggle-elements-muted-selected": {
		description: "Silenciar/activar sonido de la selección",
		category: "selection",
	},
	"toggle-elements-visibility-selected": {
		description: "Mostrar/ocultar selección",
		category: "selection",
	},
	"toggle-bookmark": {
		description: "Marcador en el cabezal",
		category: "timeline",
	},
	undo: {
		description: "Deshacer",
		category: "history",
	},
	redo: {
		description: "Rehacer",
		category: "history",
	},
	"remove-media-asset": {
		description: "Quitar medio",
		category: "assets",
		args: { projectId: "string", assetId: "string" },
	},
	"remove-media-assets": {
		description: "Quitar medios",
		category: "assets",
		args: { projectId: "string", assetIds: "string[]" },
	},
} as const satisfies Record<string, TActionBaseDefinition>;

export type TAction = keyof typeof ACTIONS;

/** Actions that can't be bound to a shortcut because they need arguments. */
const ACTIONS_WITH_REQUIRED_ARGS: ReadonlySet<string> = new Set([
	"remove-media-asset",
	"remove-media-assets",
]);

export function isActionWithOptionalArgs(
	value: string,
): value is TActionWithOptionalArgs {
	return (
		Object.prototype.hasOwnProperty.call(ACTIONS, value) &&
		!ACTIONS_WITH_REQUIRED_ARGS.has(value)
	);
}

const ACTION_DEFAULT_SHORTCUTS = [
	["toggle-play", ["space", "k"]],
	["seek-forward", ["l"]],
	["seek-backward", ["j"]],
	["frame-step-forward", ["right"]],
	["frame-step-backward", ["left"]],
	["jump-forward", ["shift+right"]],
	["jump-backward", ["shift+left"]],
	["goto-start", ["home", "enter"]],
	["goto-end", ["end"]],
	["split", ["s"]],
	["split-left", ["q"]],
	["split-right", ["w"]],
	["delete-selected", ["backspace", "delete"]],
	["copy-selected", ["ctrl+c"]],
	["paste-copied", ["ctrl+v"]],
	["toggle-snapping", ["n"]],
	["select-all", ["ctrl+a"]],
	["cancel-interaction", ["escape"]],
	["duplicate-selected", ["ctrl+d"]],
	["undo", ["ctrl+z"]],
	["redo", ["ctrl+shift+z", "ctrl+y"]],
] as const satisfies ReadonlyArray<
	readonly [TActionWithOptionalArgs, readonly ShortcutKey[]]
>;

const ACTION_DEFAULT_SHORTCUTS_BY_ACTION = new Map<
	TAction,
	readonly ShortcutKey[]
>(ACTION_DEFAULT_SHORTCUTS);

export function getActionDefinition({
	action,
}: {
	action: TAction;
}): TActionDefinition {
	return {
		...ACTIONS[action],
		defaultShortcuts: ACTION_DEFAULT_SHORTCUTS_BY_ACTION.get(action),
	};
}

export function getDefaultShortcuts(): Map<
	ShortcutKey,
	TActionWithOptionalArgs
> {
	const shortcuts = new Map<ShortcutKey, TActionWithOptionalArgs>();

	for (const [action, defaultShortcuts] of ACTION_DEFAULT_SHORTCUTS) {
		for (const shortcut of defaultShortcuts) {
			shortcuts.set(shortcut, action);
		}
	}

	return shortcuts;
}
