import { useMemo, useState } from "react";
import type { Run } from "../../../packages/core/src";
import {
	failed,
	cacheAction,
	type Span,
} from "../../../packages/core/src/playback";
import { fmt } from "./panels";

export function Waterfall({
	run,
	axis,
	t,
	selected,
	pick,
}: {
	run: Run;
	axis: number;
	t: number;
	selected: string;
	pick: (op: Span) => void;
}) {
	const [size, setSize] = useState(
			innerHeight < 610 || innerWidth < 620 ? 0 : 1,
		),
		[zoom, setZoom] = useState(1),
		[hidden, fold] = useState<string[]>([]);
	const { rows, parents, min, max } = useMemo(() => {
		const parents = new Set(run.ops.map((o) => o.parentId));
		const links = new Map(run.ops.map((o) => [o.spanId, o.parentId]));
		const exclude = new Set(hidden);
		const rows = run.ops.filter((o) => {
			if (!hidden.length) return true;
			let id = o.parentId;
			for (let i = 0; id && i < run.ops.length; i++) {
				if (exclude.has(id)) return false;
				id = links.get(id);
			}
			return true;
		});
		return {
			rows,
			parents,
			min: Math.min(0, ...run.ops.map((o) => o.a)),
			max: Math.max(axis, ...run.ops.map((o) => o.b)),
		};
	}, [run, axis, hidden]);
	const width = max - min || 1;
	const pct = (value: number) => (100 * (value - min)) / width + "%";
	return (
		<div className={"water size" + size}>
			<div className="row instruments">
				<button aria-expanded={!!size} onClick={() => setSize(size ? 0 : 1)}>
					{size ? "−" : "+"} Waterfall · {run.ops.length}
				</button>
				{size > 0 && (
					<>
						<button onClick={() => setSize(size === 2 ? 1 : 2)}>
							{size === 2 ? "Compact" : "Expand"}
						</button>
						<select
							aria-label="Timeline zoom"
							value={zoom}
							onChange={(e) => setZoom(+e.target.value)}
						>
							{[1, 2, 4, 8, 16].map((x) => (
								<option key={x} value={x}>
									{x}×
								</option>
							))}
						</select>
						<small>Measured intervals · ms</small>
					</>
				)}
			</div>
			{!!size && (
				<div
					className="ops"
					onKeyDown={(e) => {
						if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
						e.preventDefault();
						const buttons = Array.from(
							e.currentTarget.querySelectorAll<HTMLButtonElement>(".operation"),
						);
						buttons[
							buttons.indexOf(e.target as HTMLButtonElement) +
								(e.key === "ArrowUp" ? -1 : 1)
						]?.focus();
					}}
				>
					<div style={{ width: zoom * 100 + "%" }}>
						<div className="ticks">
							<small>Operation</small>
							<code>
								{[0, 0.25, 0.5, 0.75, 1].map((n) => (
									<span key={n}>{+(min + n * width).toFixed(2)}</span>
								))}
							</code>
							<small>Elapsed</small>
						</div>
						{rows.map((o) => {
							const active = o.a <= t && t < o.b;
							return (
								<div key={o.spanId} className="interval">
									<button
										className={
											"operation " +
											(active ? "active " : "") +
											(failed(o) ? "fault" : "")
										}
										aria-pressed={selected === o.spanId}
										title={
											o.service +
											" · " +
											o.label +
											" · " +
											fmt(o.a) +
											" – " +
											fmt(o.b) +
											" · " +
											o.status
										}
										onClick={() => pick(o)}
									>
										<span style={{ paddingLeft: Math.min(5, o.depth) * 9 }}>
											{o.missing ? "┄ " : o.depth ? "↳ " : ""}
											{failed(o) ? "⚠ " : ""}
											<b>{o.label}</b>{" "}
											{o.role === "cache" ? cacheAction(o) : ""}
										</span>
										<span className="rail">
											<span
												style={{
													left: pct(o.a),
													width: (100 * (o.b - o.a)) / width + "%",
												}}
											/>
											<em style={{ left: pct(t) }} />
										</span>
										<code>{fmt(o.b - o.a)}</code>
									</button>
									{parents.has(o.spanId) && (
										<button
											className="fold"
											aria-label={"Group " + o.label}
											aria-expanded={!hidden.includes(o.spanId)}
											onClick={() =>
												fold(
													hidden.includes(o.spanId)
														? hidden.filter((id) => id !== o.spanId)
														: [...hidden, o.spanId],
												)
											}
										>
											{hidden.includes(o.spanId) ? "▸" : "▾"}
										</button>
									)}
								</div>
							);
						})}
					</div>
				</div>
			)}
		</div>
	);
}
