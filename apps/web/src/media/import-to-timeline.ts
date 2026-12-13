import type { EditorCore } from "@/core";
import { processMediaAssets } from "@/media/processing";
import { buildElementFromMedia } from "@/timeline/element-utils";
import { AddMediaAssetCommand } from "@/commands/media";
import { InsertElementCommand } from "@/commands/timeline";
import { BatchCommand } from "@/commands";
import { DEFAULT_NEW_ELEMENT_DURATION } from "@/timeline/creation";
import { mediaTimeFromSeconds, type MediaTime } from "@/wasm";

export interface ImportedMedia {
	mediaId: string;
	name: string;
	type: string;
	durationSeconds: number | null;
}

/**
 * Adds files to the project's media and (optionally) places each one on the
 * timeline at `startTime`, as a single undoable step per file.
 */
export async function importFilesToTimeline({
	editor,
	files,
	startTime,
	addToTimeline = true,
}: {
	editor: EditorCore;
	files: File[];
	startTime?: MediaTime;
	addToTimeline?: boolean;
}): Promise<ImportedMedia[]> {
	const activeProject = editor.project.getActive();
	if (!activeProject) throw new Error("No hay proyecto activo");
	const processedAssets = await processMediaAssets({ files });
	const at = startTime ?? editor.playback.getCurrentTime();
	const imported: ImportedMedia[] = [];

	for (const asset of processedAssets) {
		const addMediaCmd = new AddMediaAssetCommand({
			projectId: activeProject.metadata.id,
			asset,
		});
		const mediaId = addMediaCmd.getAssetId();
		imported.push({
			mediaId,
			name: asset.name,
			type: asset.type,
			durationSeconds: asset.duration ?? null,
		});
		if (!addToTimeline) {
			editor.command.execute({ command: addMediaCmd });
			continue;
		}
		const duration =
			asset.duration != null
				? mediaTimeFromSeconds({ seconds: asset.duration })
				: DEFAULT_NEW_ELEMENT_DURATION;
		const element = buildElementFromMedia({
			mediaId,
			mediaType: asset.type,
			name: asset.name,
			duration,
			startTime: at,
			buffer:
				asset.type === "audio"
					? new AudioBuffer({ length: 1, sampleRate: 44100 })
					: undefined,
		});
		const insertCmd = new InsertElementCommand({
			element,
			placement: {
				mode: "auto",
				trackType: asset.type === "audio" ? "audio" : "video",
			},
		});
		editor.command.execute({ command: new BatchCommand([addMediaCmd, insertCmd]) });
	}
	return imported;
}
