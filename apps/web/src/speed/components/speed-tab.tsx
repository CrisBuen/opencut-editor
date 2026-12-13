import { TICKS_PER_SECOND } from "@/wasm/media-time";
import { useRef, useState } from "react";
import { SpeedCurveEditor } from "./speed-curve-editor";
import {
	SPEED_CURVE_PRESETS,
	getSourceTimeAtClipTime,
	getTimelineDurationForSourceSpan,
} from "@/retime";
import type { RetimeConfig, RetimeCurvePoint } from "@/timeline";
import { cn } from "@/utils/ui";
import { useEditor } from "@/editor/use-editor";
import { NumberField } from "@/components/ui/number-field";
import { Switch } from "@/components/ui/switch";
import { HugeiconsIcon } from "@hugeicons/react";
import { DashboardSpeed02Icon } from "@hugeicons/core-free-icons";
import { buildConstantRetime } from "@/retime";
import {
	DEFAULT_RETIME_RATE,
	MIN_RETIME_RATE,
	MAX_RETIME_RATE,
	clampRetimeRate,
	canMaintainPitch,
} from "@/retime/rate";
import type { AudioElement, VideoElement } from "@/timeline";
import {
	Section,
	SectionContent,
	SectionField,
	SectionFields,
	SectionHeader,
	SectionTitle,
} from "@/components/section";
import { usePropertyDraft } from "@/components/editor/panels/properties/hooks/use-property-draft";
import {
	formatNumberForDisplay,
	getFractionDigitsForStep,
	snapToStep,
} from "@/utils/math";

const SPEED_STEP = 0.01;
const SPEED_FRACTION_DIGITS = getFractionDigitsForStep({ step: SPEED_STEP });

function rateToDisplay({ rate }: { rate: number }): string {
	return formatNumberForDisplay({
		value: rate,
		fractionDigits: SPEED_FRACTION_DIGITS,
	});
}

function parseSpeedInput({ input }: { input: string }): number | null {
	const parsed = parseFloat(input);
	if (Number.isNaN(parsed)) return null;
	return clampRetimeRate({
		rate: snapToStep({ value: parsed, step: SPEED_STEP }),
	});
}

function buildRetime({
	rate,
	maintainPitch,
}: {
	rate: number;
	maintainPitch: boolean;
}) {
	if (rate === DEFAULT_RETIME_RATE && !maintainPitch) return undefined;
	return buildConstantRetime({ rate, maintainPitch });
}

export function SpeedTab({
	element,
	trackId,
}: {
	element: AudioElement | VideoElement;
	trackId: string;
}) {
	const editor = useEditor();
	const rate = clampRetimeRate({
		rate: element.retime?.rate ?? DEFAULT_RETIME_RATE,
	});
	const isPitchPreserveAvailable = canMaintainPitch({ rate });
	const maintainPitch = element.retime?.maintainPitch ?? false;
	const pendingRateRef = useRef(rate);
	const [, forceRender] = useState(0);

	const commitRetime = ({
		rate: nextRate,
		maintainPitch: nextMaintainPitch,
	}: {
		rate: number;
		maintainPitch: boolean;
	}) => {
		editor.timeline.updateElementRetime({
			trackId,
			elementId: element.id,
			retime: buildRetime({ rate: nextRate, maintainPitch: nextMaintainPitch }),
		});
	};

	const speedDraft = usePropertyDraft({
		displayValue: rateToDisplay({ rate }),
		parse: (input) => parseSpeedInput({ input }),
		onPreview: (nextRate) => {
			pendingRateRef.current = nextRate;
			editor.timeline.previewElements({
				updates: [
					{
						trackId,
						elementId: element.id,
						updates: {
							retime: buildRetime({ rate: nextRate, maintainPitch }),
						},
					},
				],
			});
		},
		onCommit: () => {
			commitRetime({ rate: pendingRateRef.current, maintainPitch });
		},
	});

	const curve = element.retime?.curve;
	const sourceSpan = getSourceTimeAtClipTime({
		clipTime: element.duration,
		retime: element.retime,
	});
	const buildCurveRetime = ({
		points,
		preset,
	}: {
		points: RetimeCurvePoint[];
		preset: string;
	}): RetimeConfig => ({
		rate: 1,
		curve: { points, span: sourceSpan, preset },
	});
	const applyCurve = (points: RetimeCurvePoint[] | null, preset: string) => {
		editor.timeline.updateElementRetime({
			trackId,
			elementId: element.id,
			retime: points ? buildCurveRetime({ points, preset }) : undefined,
		});
	};
	const previewCurve = (points: RetimeCurvePoint[]) => {
		editor.timeline.previewElements({
			updates: [
				{
					trackId,
					elementId: element.id,
					updates: {
						retime: buildCurveRetime({ points, preset: "custom" }),
					},
				},
			],
		});
	};
	const curveDuration = curve
		? element.duration
		: getTimelineDurationForSourceSpan({ sourceSpan, retime: undefined });
	const modeRef = useRef<"normal" | "curve">(curve ? "curve" : "normal");
	if (curve) modeRef.current = "curve";
	const mode = modeRef.current;
	const setMode = (next: "normal" | "curve") => {
		modeRef.current = next;
		if (next === "normal" && curve) {
			applyCurve(null, "");
		} else {
			editor.timeline.previewElements({ updates: [] });
			forceRender((n) => n + 1);
		}
	};

	return (
		<Section collapsible sectionKey={`${element.id}:speed`}>
			<SectionHeader>
				<SectionTitle>Velocidad</SectionTitle>
			</SectionHeader>
			<SectionContent>
				<div className="bg-muted/50 mb-3 grid grid-cols-2 gap-1 rounded-md p-1">
					{(["normal", "curve"] as const).map((m) => (
						<button
							key={m}
							type="button"
							onClick={() => setMode(m)}
							className={cn(
								"rounded px-2 py-1 text-xs",
								mode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
							)}
						>
							{m === "normal" ? "Estándar" : "Curva"}
						</button>
					))}
				</div>
				{mode === "normal" ? (
				<SectionFields>
					<SectionField label="Velocidad">
						<NumberField
							icon={<HugeiconsIcon icon={DashboardSpeed02Icon} />}
							value={speedDraft.displayValue}
							suffix="x"
							scrubRanges={[
								{ from: 0.01, to: 1, pixelsPerUnit: 160 },
								{ from: 1, to: 5, pixelsPerUnit: 48 },
							]}
							scrubClamp={{ min: MIN_RETIME_RATE, max: MAX_RETIME_RATE }}
							onFocus={() => {
								pendingRateRef.current = rate;
								speedDraft.onFocus();
							}}
							onChange={speedDraft.onChange}
							onBlur={speedDraft.onBlur}
							onScrub={speedDraft.scrubTo}
							onScrubEnd={speedDraft.commitScrub}
							onReset={() =>
								commitRetime({ rate: DEFAULT_RETIME_RATE, maintainPitch })
							}
							isDefault={rate === DEFAULT_RETIME_RATE}
						/>
					</SectionField>
					<div className="flex items-center justify-between">
						<span className="text-sm">Cambiar tono</span>
						<Switch
							checked={!maintainPitch}
							disabled={!isPitchPreserveAvailable}
							onCheckedChange={(checked) =>
								commitRetime({ rate, maintainPitch: !checked })
							}
						/>
					</div>
				</SectionFields>
				) : (
					<div className="flex flex-col gap-3">
						<div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
							<button
								type="button"
								onClick={() => applyCurve(null, "")}
								className={cn(
									"rounded-md border px-1 py-2 text-[11px]",
									!curve ? "border-primary text-primary" : "border-border",
								)}
							>
								Ninguno
							</button>
							{SPEED_CURVE_PRESETS.map((preset) => (
								<button
									key={preset.id}
									type="button"
									onClick={() => applyCurve(preset.points, preset.id)}
									className={cn(
										"flex flex-col items-center gap-1 rounded-md border px-1 py-1.5 text-[11px]",
										curve?.preset === preset.id ? "border-primary text-primary" : "border-border",
									)}
								>
									<CurveThumb points={preset.points} />
									<span className="line-clamp-2 leading-tight">{preset.name}</span>
								</button>
							))}
						</div>
						{curve ? (
							<>
								<div className="text-muted-foreground flex justify-between text-xs">
									<span>Duración</span>
									<span>
										{(sourceSpan / TICKS_PER_SECOND).toFixed(1)}s →{" "}
										{(curveDuration / TICKS_PER_SECOND).toFixed(1)}s
									</span>
								</div>
								<SpeedCurveEditor
									points={curve.points}
									onPreview={previewCurve}
									onCommit={(points) => applyCurve(points, "custom")}
								/>
								<button
									type="button"
									className="text-muted-foreground hover:text-foreground self-end text-xs"
									onClick={() =>
										applyCurve(
											SPEED_CURVE_PRESETS.find((p) => p.id === curve.preset)?.points ??
												SPEED_CURVE_PRESETS[0].points,
											curve.preset ?? "custom",
										)
									}
								>
									Restablecer
								</button>
							</>
						) : (
							<p className="text-muted-foreground text-xs">
								Elige una curva para cambiar la velocidad a lo largo del clip.
							</p>
						)}
					</div>
				)}
			</SectionContent>
		</Section>
	);
}

function CurveThumb({ points }: { points: RetimeCurvePoint[] }) {
	const d = points
		.map((p, i) => {
			const x = 2 + p.x * 36;
			const y = 12 - (Math.log10(p.y) * 10);
			return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
		})
		.join(" ");
	return (
		<svg viewBox="0 0 40 24" className="h-5 w-9">
			<path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} />
		</svg>
	);
}
