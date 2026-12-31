import { failed, cacheAction } from "../../../packages/core/src/playback";
import { useState } from "react";
import type { Run } from "../../../packages/core/src";
export const fmt = (n: number) => n.toFixed(Math.abs(n) < 1 ? 3 : 2) + " ms";
export function HistoryList({
	runs,
	pick,
	clear,
	active,
	more,
}: {
	runs: Run[];
	pick: (r?: Run) => void;
	clear: () => void;
	active?: string;
	more?: () => void;
}) {
	const [filter, change] = useState(["", "", "", ""]);
	const [kind, refine] = useState("");
	const matches = runs.filter(
		(r) =>
			r.root.label.toLowerCase().includes(filter[0].toLowerCase()) &&
			r.ops.some((o) =>
				o.service.toLowerCase().includes(filter[1].toLowerCase()),
			) &&
			(r.root.status + " " + (r.root.httpStatus ?? ""))
				.toLowerCase()
				.includes(filter[2].toLowerCase()) &&
			r.duration >= Number(filter[3]) &&
			(!kind ||
				(kind === "errors"
					? r.ops.some(failed)
					: kind === "database"
						? r.calls > 0
						: r.ops.some((o) => o.cacheOutcome === kind))),
	);
	return (
		<aside>
			<h3>Requests</h3>
			<button onClick={() => pick()}>Follow newest</button>
			<button onClick={clear}>Clear session</button>
			{["Route", "Service", "Status", "Minimum ms"].map((text, i) => (
				<input
					key={text}
					placeholder={text}
					aria-label={text}
					value={filter[i]}
					onChange={(e) =>
						change(filter.map((v, j) => (i === j ? e.target.value : v)))
					}
				/>
			))}
			<select
				value={kind}
				aria-label="Activity"
				onChange={(e) => refine(e.target.value)}
			>
				<option value="">All activity</option>
				{["errors", "hit", "miss", "database"].map((k) => (
					<option key={k}>{k}</option>
				))}
			</select>
			<small>{matches.length} matches</small>
			{matches.map((r) => (
				<button
					aria-pressed={r.id === active}
					key={r.id}
					onClick={() => pick(r)}
				>
					{r.root.label} · {fmt(r.duration)} · {r.root.httpStatus}
					<br />
					<code>
						{r.root.service} / {r.state}
						<br />
						{r.ops.some(failed) ? "⚠ " : ""}
						{r.ops.find((o) => o.cacheOutcome)?.cacheOutcome} · {r.calls} store
						· {r.id.slice(-6)}
					</code>
				</button>
			))}
			{more && <button onClick={more}>Load older requests</button>}
		</aside>
	);
}
export function Inspector({
	side = "Request",
	run,
	selected,
	pick,
	exportable,
}: {
	run: Run;
	selected: string;
	side?: string;
	pick: (id: string, t: number) => void;
	exportable: boolean;
}) {
	const op =
		run.ops.find((o) => o.spanId === selected) ??
		run.ops.find((o) => o.spanId === run.root.spanId)!;
	const related = run.ops.filter(
		(o) => o.spanId === op.parentId || o.parentId === op.spanId,
	);
	const [copied, setCopy] = useState("");
	async function copy(id: string) {
		try {
			await navigator.clipboard.writeText(id);
			setCopy("Copied " + id.slice(-6));
		} catch {
			setCopy("Select the ID to copy manually");
		}
	}
	function png() {
		const c = Array.from(
			document.querySelectorAll<HTMLCanvasElement>(
				".view[data-active=true] canvas,.project canvas",
			),
		).at(-1);
		if (!c) return;
		const a = document.createElement("a");
		a.href = c.toDataURL();
		a.download = "factory.png";
		a.click();
	}
	return (
		<aside className="right">
			<h3>{side} · Recorded operations</h3>
			<b>
				{run.root.label} · {run.root.httpStatus}
			</b>
			<p>
				{run.calls} store calls · {run.ops.filter(failed).length} errors ·{" "}
				{run.ops.find((o) => o.cacheOutcome)?.cacheOutcome}
			</p>
			<small>
				{op.evidence} · Revision {run.revision}
			</small>
			<code>{run.id}</code>
			<p>
				{run.state} · {run.window ? "Observed window" : "Elapsed"}{" "}
				{fmt(run.duration)}
			</p>
			<strong>{run.gaps.join(" · ")}</strong>
			{run.precision.map((x) => (
				<p key={x}>Timing precision · {x}</p>
			))}
			<div className="detail">
				<small>Selected · {op.role}</small>
				<h3>
					{op.label} {op.httpStatus} {op.status}
				</h3>
				<code>
					{op.service} / {op.scope} · {op.kind}
				</code>
				<p>
					{fmt(op.a)} → {fmt(op.b)} · {fmt(op.b - op.a)}
				</p>
				{op.role === "cache" && (
					<p>
						Cache · {cacheAction(op)}
						{cacheAction(op) === "unknown" ? " · no outcome recorded" : ""}
					</p>
				)}
				{op.role === "database" && (
					<p>
						{run.counted.includes(op.spanId)
							? "Counted store operation"
							: "Wrapper · nested call counted separately"}
					</p>
				)}
				{failed(op) && (
					<strong>
						{op.spanId !== run.root.spanId && !failed(run.root)
							? "Child error · root has no recorded error"
							: "Error recorded"}{" "}
						· cause unavailable
					</strong>
				)}
				<button onClick={() => pick(op.spanId, op.a)}>Jump to operation</button>
				<details>
					<summary>IDs and relationships</summary>
					<code>
						Span {op.spanId}
						<br />
						Parent {op.parentId ?? "—"}
						<br />
						Sampling {String(op.sampled ?? "unknown")}
					</code>
					<button onClick={() => copy(run.id)}>Copy trace ID</button>
					<button onClick={() => copy(op.spanId)}>Copy span ID</button>
					<span role="status">{copied}</span>
					{related.map((o) => (
						<button key={o.spanId} onClick={() => pick(o.spanId, o.a)}>
							{op.parentId === o.spanId ? "Parent" : "Child"} · {o.label}
						</button>
					))}
				</details>
			</div>
			<p>Times are measured offsets. Belt travel is illustrative.</p>
			{exportable && (
				<a
					download
					href={"/api/traces/" + run.id + "/export?revision=" + run.revision}
				>
					Export sanitised JSON
				</a>
			)}
			<button onClick={png}>Save factory only · PNG</button>
			<table>
				<thead>
					<tr>
						<th>Operation</th>
						<th>Duration</th>
					</tr>
				</thead>
				<tbody>
					{run.ops.map((o) => (
						<tr key={o.spanId}>
							<td>
								<button
									aria-pressed={o.spanId === selected}
									onClick={() => pick(o.spanId, o.a)}
								>
									{o.label}{" "}
									{o.cacheOutcome ??
										(o.role === "cache" && o.label === "GET"
											? "Outcome unknown"
											: "")}{" "}
									· {o.status}
								</button>
								<code>
									{o.service} / {o.scope} · {o.role}
									<br />
									{o.spanId}
									<br />
									{o.missing
										? "┄ Unknown parent"
										: o.parentId
											? "↳ " + o.parentId
											: "Root"}
									<br />
									Offset {fmt(o.a)} {o.sampled ? "· sampled" : ""}
								</code>
							</td>
							<td>{fmt(o.b - o.a)}</td>
						</tr>
					))}
				</tbody>
			</table>
		</aside>
	);
}
export function Summary({
	run,
	side,
	cursor,
	activate,
}: {
	run: Run;
	side: string;
	cursor: number;
	activate: () => void;
}) {
	return (
		<div className="summary">
			<button onClick={activate}>{side}</button> {fmt(cursor * run.duration)} /
			<b>
				{run.ops.find((o) => o.cacheOutcome)?.cacheOutcome?.toUpperCase() ??
					run.root.label}{" "}
				· {fmt(run.duration)}
			</b>{" "}
			· {run.calls} store calls ·{" "}
			{run.ops.filter((o) => o.status === "ERROR").length} errors
			<br />
			<small>
				{run.state} ·{" "}
				{run.visible
					.slice(0, 6)
					.map((o) => o.label)
					.join(" / ")}
				{run.visible.length > 6 ? " …" : ""}
			</small>
		</div>
	);
}
