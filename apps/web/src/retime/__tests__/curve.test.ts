import { describe, expect, test } from "bun:test";
import {
	SPEED_CURVE_PRESETS,
	getClipTimeAtSourceTime,
	getSourceTimeAtClipTime,
	getTimelineDurationForSourceSpan,
} from "@/retime";
import type { RetimeConfig } from "@/timeline";

describe("speed curve", () => {
	test("flat curve behaves like 1x", () => {
		const retime: RetimeConfig = {
			rate: 1,
			curve: { points: [{ x: 0, y: 1 }, { x: 1, y: 1 }], span: 10 },
		};
		expect(getTimelineDurationForSourceSpan({ sourceSpan: 10, retime })).toBeCloseTo(10);
		expect(getSourceTimeAtClipTime({ clipTime: 4, retime })).toBeCloseTo(4);
	});

	test("2x curve halves duration", () => {
		const retime: RetimeConfig = {
			rate: 1,
			curve: { points: [{ x: 0, y: 2 }, { x: 1, y: 2 }], span: 10 },
		};
		expect(getTimelineDurationForSourceSpan({ sourceSpan: 10, retime })).toBeCloseTo(5);
	});

	test("every preset maps the whole span and round-trips", () => {
		for (const preset of SPEED_CURVE_PRESETS) {
			const retime: RetimeConfig = {
				rate: 1,
				curve: { points: preset.points, span: 8 },
			};
			const duration = getTimelineDurationForSourceSpan({ sourceSpan: 8, retime });
			expect(getSourceTimeAtClipTime({ clipTime: duration, retime })).toBeCloseTo(8, 4);
			for (const t of [0.1, 0.33, 0.5, 0.9]) {
				const clipTime = duration * t;
				const source = getSourceTimeAtClipTime({ clipTime, retime });
				expect(getClipTimeAtSourceTime({ sourceTime: source, retime })).toBeCloseTo(clipTime, 4);
			}
		}
	});
});

describe("speed curve units", () => {
	test("seconds and ticks agree", () => {
		const retime: RetimeConfig = {
			rate: 1,
			curve: { points: SPEED_CURVE_PRESETS[2].points, span: 8 * 120_000 },
		};
		const ticks = getSourceTimeAtClipTime({ clipTime: 2 * 120_000, retime });
		const seconds = getSourceTimeAtClipTime({ clipTime: 2, retime, inSeconds: true });
		expect(seconds).toBeCloseTo(ticks / 120_000, 6);
	});
});
