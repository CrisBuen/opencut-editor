import { useRef, useState } from "react";
import type { RetimeCurvePoint } from "@/timeline";
import {
	MAX_CURVE_SPEED,
	MIN_CURVE_SPEED,
	normalizeCurvePoints,
} from "@/retime/resolve";
import { cn } from "@/utils/ui";

const WIDTH = 320;
const HEIGHT = 150;
const PAD = 10;

function toPixel(point: RetimeCurvePoint) {
	const innerH = HEIGHT - PAD * 2;
	const t = Math.log10(point.y) / Math.log10(MAX_CURVE_SPEED); // -1..1
	return {
		px: PAD + point.x * (WIDTH - PAD * 2),
		py: PAD + innerH / 2 - (t * innerH) / 2,
	};
}

function fromPixel(px: number, py: number): RetimeCurvePoint {
	const innerH = HEIGHT - PAD * 2;
	const x = (px - PAD) / (WIDTH - PAD * 2);
	const t = ((PAD + innerH / 2 - py) * 2) / innerH;
	const y = 10 ** (t * Math.log10(MAX_CURVE_SPEED));
	return {
		x: Math.min(1, Math.max(0, x)),
		y: Math.min(MAX_CURVE_SPEED, Math.max(MIN_CURVE_SPEED, y)),
	};
}

export function SpeedCurveEditor({
	points,
	onPreview,
	onCommit,
}: {
	points: RetimeCurvePoint[];
	onPreview: (points: RetimeCurvePoint[]) => void;
	onCommit: (points: RetimeCurvePoint[]) => void;
}) {
	const svgRef = useRef<SVGSVGElement>(null);
	const [draft, setDraft] = useState<RetimeCurvePoint[] | null>(null);
	const [selected, setSelected] = useState<number | null>(null);
	const dragIndex = useRef<number | null>(null);
	const current = draft ?? normalizeCurvePoints({ points });

	const eventToSvg = (event: { clientX: number; clientY: number }) => {
		const rect = svgRef.current?.getBoundingClientRect();
		if (!rect) return { px: 0, py: 0 };
		return {
			px: ((event.clientX - rect.left) / rect.width) * WIDTH,
			py: ((event.clientY - rect.top) / rect.height) * HEIGHT,
		};
	};

	const movePoint = (index: number, px: number, py: number) => {
		const next = current.map((p) => ({ ...p }));
		const moved = fromPixel(px, py);
		const isEdge = index === 0 || index === next.length - 1;
		const minX = isEdge ? next[index].x : next[index - 1].x + 0.02;
		const maxX = isEdge ? next[index].x : next[index + 1].x - 0.02;
		next[index] = { x: Math.min(maxX, Math.max(minX, moved.x)), y: moved.y };
		setDraft(next);
		onPreview(next);
	};

	const path = current
		.map((p, i) => {
			const { px, py } = toPixel(p);
			return `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)}`;
		})
		.join(" ");

	const gridLines = [10, 1, 0.1].map((y) => ({ y, ...toPixel({ x: 0, y }) }));

	return (
		<div className="flex flex-col gap-2">
			<svg
				ref={svgRef}
				viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
				className="bg-muted/40 w-full touch-none select-none rounded-md"
				onPointerMove={(event) => {
					if (dragIndex.current === null) return;
					const { px, py } = eventToSvg(event);
					movePoint(dragIndex.current, px, py);
				}}
				onPointerUp={() => {
					if (dragIndex.current !== null && draft) onCommit(draft);
					dragIndex.current = null;
					setDraft(null);
				}}
				onDoubleClick={(event) => {
					const { px, py } = eventToSvg(event);
					const point = fromPixel(px, py);
					if (point.x <= 0.01 || point.x >= 0.99) return;
					const next = normalizeCurvePoints({ points: [...current, point] });
					setSelected(next.findIndex((p) => p.x === point.x));
					onCommit(next);
				}}
			>
				{gridLines.map((line) => (
					<g key={line.y}>
						<line
							x1={PAD}
							x2={WIDTH - PAD}
							y1={line.py}
							y2={line.py}
							className="stroke-border"
							strokeDasharray={line.y === 1 ? undefined : "3 3"}
						/>
						<text x={PAD + 2} y={line.py - 3} className="fill-muted-foreground text-[8px]">
							{line.y}x
						</text>
					</g>
				))}
				<path d={path} fill="none" className="stroke-primary" strokeWidth={2} />
				{current.map((p, i) => {
					const { px, py } = toPixel(p);
					return (
						<circle
							// biome-ignore lint/suspicious/noArrayIndexKey: points are positional
							key={i}
							cx={px}
							cy={py}
							r={selected === i ? 6 : 5}
							className={cn(
								"cursor-grab stroke-2",
								selected === i ? "fill-primary stroke-white" : "fill-background stroke-primary",
							)}
							onPointerDown={(event) => {
								event.stopPropagation();
								(event.currentTarget.ownerSVGElement ?? event.currentTarget).setPointerCapture?.(
									event.pointerId,
								);
								dragIndex.current = i;
								setSelected(i);
							}}
						/>
					);
				})}
			</svg>
			<div className="text-muted-foreground flex items-center justify-between text-xs">
				<span>
					{selected !== null && current[selected]
						? `Punto: ${current[selected].y.toFixed(2)}x`
						: "Doble clic para añadir un punto"}
				</span>
				<button
					type="button"
					className="hover:text-foreground disabled:opacity-40"
					disabled={
						selected === null || selected === 0 || selected === current.length - 1
					}
					onClick={() => {
						if (selected === null) return;
						onCommit(current.filter((_, i) => i !== selected));
						setSelected(null);
					}}
				>
					Eliminar punto
				</button>
			</div>
		</div>
	);
}
