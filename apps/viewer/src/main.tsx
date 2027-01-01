import { clock } from "../../../packages/core/src/playback";
import { recorded } from "../../../packages/core/src/map";
import { useMemo } from "react";
import { ProjectView } from "./Project";
import type { Project } from "../../../packages/core/src/map";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Factory } from "../../../packages/factory/src/scene";
import { fixture, type Operation } from "../../../packages/contracts/src";
import { assemble, type Run } from "../../../packages/core/src";
import { Vector3 } from "three";
import { HistoryList, Summary, Inspector, fmt } from "./panels";
import "./style.css";
import "./console.css";
import { Waterfall } from "./Waterfall";
import { failed, plan } from "../../../packages/core/src/playback";
const params = new URLSearchParams(location.search);
const sample = params.get("fixture") ?? (params.has("preview") ? "cold" : "");
const { webgl, software } = (() => {
	const context = document.createElement("canvas").getContext("webgl2");
	if (!context) return { webgl: false, software: false };
	const info = context.getExtension("WEBGL_debug_renderer_info");
	const name = info ? context.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
	context.getExtension("WEBGL_lose_context")?.loseContext();
	return {
		webgl: true,
		software:
			/swiftshader|llvmpipe|software rasterizer|microsoft basic render/i.test(
				name,
			),
	};
})();

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function Viewer() {
	const [project, loadProject] = useState<Project>(),
		[classic, classicSet] = useState(false);
	const [limit, extend] = useState(20),
		[total, count] = useState(0),
		[light, quality] = useState(software),
		[path, trace] = useState(false);
	const got = useRef(false);
	const [mode, modeSet] = useState("connecting"),
		[runs, set] = useState<Run[]>([]),
		[connected, connect] = useState(false);
	const [pinned, pin] = useState<Run>(),
		[sel, select] = useState(""),
		[playing, play] = useState(false),
		[follow, track] = useState(false),
		[fit, reset] = useState(0);
	const [recentServices, bays] = useState<string[]>([]);
	const [view, look] = useState("");
	const [diagnostic, diagnose] = useState("");
	const [left, list] = useState(false),
		[right, inspect] = useState(false);
	const time = useRef(0),
		[p, show] = useState(0);
	const primary = pinned ?? runs[0];
	const [baseline, side] = useState(false);
	const [other, compare] = useState<Run>(),
		[real, align] = useState(false);
	const run = other && baseline ? other : primary;
	const shared = useRef({
		pos: new Vector3(),
		target: new Vector3(),
		zoom: 0,
		views: new Set<() => void>(),
	});
	const latest = runs.find((r) => r.id === run?.id);
	const updated =
		!!pinned &&
		latest &&
		(latest.revision !== run?.revision || latest.state !== run?.state);
	const longest = Math.max(other?.duration ?? 0, primary?.duration ?? 0);
	const at = (r?: Run) =>
		other && real && r
			? Math.min(1, (time.current * longest) / (r.duration || 1))
			: time.current;
	useEffect(() => {
		if (!sample && connected)
			void fetch("/api/pins", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify([pinned?.id, other?.id].filter(Boolean)),
			});
	}, [pinned, other, connected]);
	function compareRuns() {
		side(false);
		select("");
		shared.current.zoom = 0;
		track(false);
		inspect(false);
		if (other) {
			compare(undefined);
			pin(run);
			return;
		}
		const previous = runs.find((r) => r.id !== run?.id);
		if (previous) {
			compare(previous);
			pin(run);
			seek(0);
			play(!reduced);
		}
	}
	const seek = (n: number) => {
		time.current = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
		show(time.current);
	};
	const toggle = () => {
		if (time.current >= 1) seek(0);
		play(!playing);
	};
	const step = (dir: number) => {
		if (!run) return;
		const events = [
			0,
			1,
			...run.ops.flatMap((o) => [
				o.a / ((other && real ? longest : run.duration) || 1),
				o.b / ((other && real ? longest : run.duration) || 1),
			]),
		].sort((a, b) => dir * (a - b));
		play(false);
		seek(
			events.find((v) => dir * (v - time.current) > 0.000001) ?? time.current,
		);
	};
	useEffect(() => {
		if (sample) {
			modeSet("fixture");
			set([assemble(fixture(sample as "cold"))]);
			return;
		}
		const stream = new EventSource("/api/events");
		let cancel = false,
			timer = 0;
		let reading = false,
			again = false;
		const sync = async () => {
			if (reading) {
				again = true;
				return;
			}
			reading = true;
			try {
				const res = await fetch("/api/snapshot?view=recent&limit=" + limit);
				if (!res.ok || cancel) return;
				const data = await res.json();
				if (cancel) return;
				count(data.retained);
				modeSet(data.mode);
				if (data.project && !got.current) {
					const res = await fetch("/api/project");
					if (res.ok) {
						loadProject(await res.json());
						got.current = true;
					}
				}
				connect(true);
				diagnose(
					[
						data.source ? "Saved source · " + data.source : "",
						data.issue,
						data.dropped ? data.dropped + " dropped" : "",
						data.retained > limit
							? "Latest " + limit + " of " + data.retained
							: "",
					]
						.filter(Boolean)
						.join(" · "),
				);
				const now = Date.now();
				const next = data.traces.map((ops: Operation[], i: number) =>
					assemble(
						ops,
						now - data.meta[i].last,
						now - data.meta[i].first,
						data.meta[i].truncated,
					),
				);
				if (data.recordingState)
					for (const r of next) r.state = data.recordingState;
				set(next);
				bays((existing) => {
					if (!next.length) return [];
					const stable = new Set(existing);
					for (const r of [...next].reverse() as Run[])
						for (const op of r.visible)
							if (op.service !== r.root.service && stable.size < 6)
								stable.add(op.service);
					return [...stable];
				});
				clearTimeout(timer);
				if (
					!data.recordingState &&
					next.some((r: Run) => r.state === "collecting")
				)
					timer = window.setTimeout(sync, 800);
			} catch {
				connect(false);
			} finally {
				reading = false;
				if (again && !cancel) {
					again = false;
					void sync();
				}
			}
		};
		stream.onmessage = sync;
		stream.onerror = () => connect(false);
		return () => {
			cancel = true;
			clearTimeout(timer);
			stream.close();
		};
	}, [limit]);
	useEffect(() => {
		seek(Number(params.get("p") ?? 0));
		play(!project && !!run && !sample && !reduced && mode !== "saved");
		select("");
	}, [primary?.id]);
	const [rate, speed] = useState(1);
	const duration = Math.max(4000, longest) / rate;
	useEffect(() => {
		if (!playing) return;
		let id = 0,
			last = performance.now(),
			paint = 0;
		function update(now: number) {
			time.current = Math.min(1, time.current + (now - last) / duration);
			last = now;
			if (now - paint > 100 || time.current === 1) {
				show(time.current);
				paint = now;
			}
			if (time.current < 1) id = requestAnimationFrame(update);
			else play(false);
		}
		id = requestAnimationFrame(update);
		return () => cancelAnimationFrame(id);
	}, [playing, duration]);
	useEffect(() => {
		const key = (e: KeyboardEvent) => {
			if (project && !classic) return;
			if (e.key === "Escape") {
				list(false);
				inspect(false);
				trace(false);
				track(false);
				return;
			}
			if ((e.target as HTMLElement).matches("input,textarea,button,select"))
				return;
			if (e.key === " ") {
				e.preventDefault();
				toggle();
			}

			if (e.key === "f") {
				look("");
				track(false);
				reset((n) => n + 1);
			}
			if (e.key === "ArrowRight") step(1);
			if (e.key === "ArrowLeft") step(-1);
		};
		window.addEventListener("keydown", key);
		return () => window.removeEventListener("keydown", key);
	});
	const [warm, warmSet] = useState(false),
		[loading, load] = useState(false);
	const action = async (name: string) => {
		compare(undefined);
		pin(undefined);
		load(true);
		try {
			const res = await fetch("/api/demo/" + name, { method: "POST" });
			if (res.ok && name === "cold") warmSet(true);
		} finally {
			load(false);
		}
	};
	function pick(r: Run, id: string, t?: number) {
		side(r === other);
		if (!other) pin(r);
		select(id);
		inspect(true);
		list(false);
		if (t !== undefined) {
			play(false);
			seek(t / ((other && real ? longest : r.duration) || 1));
		}
	}
	const choose = (role: string, r?: Run, id?: string) => {
		if (!r) return;
		if (role === "follow") {
			if (!other) pin(r);
			side(r === other);
			track(true);
			select(r.root.spanId);
			return;
		}
		if (id) pick(r, id);
	};
	const current = run?.ops.find((o) => o.spanId === sel);
	const services = [
		...new Set([
			...[primary, other].flatMap(
				(r) =>
					r?.ops
						.filter((o) => o.service !== r.root.service)
						.map((o) => o.service) ?? [],
			),
			...recentServices,
		]),
	].slice(0, 6);
	if (
		current &&
		current.service !== run?.root.service &&
		!services.includes(current.service)
	)
		services.splice(5, 1, current.service);
	const errors = run?.ops.filter(failed) ?? [];
	function jumpError() {
		const next =
			errors[(errors.findIndex((o) => o.spanId === sel) + 1) % errors.length];
		if (!run || !next) return;
		pick(run, next.spanId, next.b);
		if (!project) {
			track(false);
			look(
				next.role === "database"
					? "store"
					: next.role === "cache"
						? "cache"
						: next.spanId === run.root.spanId
							? "return"
							: "",
			);
		}
	}
	const outcome = run?.ops.find((o) => o.cacheOutcome)?.cacheOutcome;
	const comparisons = useMemo(
		() =>
			project && classic
				? [
						other && recorded(other, baseline ? sel : ""),
						primary && recorded(primary, baseline ? "" : sel),
					]
				: [],
		[project, classic, other, primary, sel, baseline],
	);
	if (!sample && mode === "connecting")
		return (
			<main>
				<header>
					<b className="logo">
						<i>BF</i> BackendFactory
					</b>
					Connecting to the local receiver…
				</header>
			</main>
		);
	if (project && !classic)
		return (
			<ProjectView
				project={project}
				runs={runs}
				connected={connected}
				webgl={webgl}
				mode={mode}
				legacy={() => {
					classicSet(true);
					if (!other) compareRuns();
				}}
			/>
		);
	return (
		<main className="console">
			<header>
				{project && (
					<button
						onClick={() => {
							classicSet(false);
							compare(undefined);
							pin(undefined);
						}}
					>
						Project view
					</button>
				)}
				<b className="logo">
					<i>BF</i> BackendFactory
				</b>
				<small className={sample || mode === "saved" ? "warn" : ""}>
					{connected ? "● " : sample ? "" : "Offline · "}
					{mode} · {pinned || sample || mode === "saved" ? "Replay" : "Monitor"}
				</small>
				{runs.length > 1 && (
					<button aria-pressed={!!other} onClick={compareRuns}>
						{other ? "Exit compare" : "Compare"}
					</button>
				)}
				{mode === "demo" && (
					<>
						<small>Local Map · simulated delays</small>
						<button
							disabled={loading}
							className="primary"
							onClick={() => action(warm ? "warm" : "cold")}
						>
							Load products
						</button>
						{warm && (
							<button disabled={loading} onClick={() => action("cold")}>
								Cold run
							</button>
						)}
						<button disabled={loading} onClick={() => action("failure")}>
							Fail lookup
						</button>
					</>
				)}
			</header>
			<section className={other ? "dual" : ""}>
				<nav>
					<button
						aria-expanded={left}
						onClick={() => {
							list(!left);
							inspect(false);
						}}
					>
						☰ Requests {runs.length}
					</button>
					{webgl && !project && (
						<select
							value={view}
							className="views"
							aria-label="Camera view"
							onChange={(e) => {
								look(e.target.value);
								track(false);
								shared.current.zoom = 0;
								inspect(false);
								list(false);
								reset((n) => n + 1);
							}}
						>
							<option value="">Overview</option>
							<option value="press">API press</option>
							<option value="drive">Gear train</option>
							<option value="cache">Cache drum</option>
							<option value="store">Warehouse</option>
							<option value="return">Return dial</option>
						</select>
					)}
					<button
						onClick={() => {
							track(false);
							shared.current.zoom = 0;
							{
								look("");
								track(false);
								reset((n) => n + 1);
							}
						}}
					>
						Fit
					</button>
					<button
						aria-pressed={follow}
						onClick={() => {
							if (!follow && !other) pin(run);
							track(!follow);
						}}
					>
						Follow
					</button>
					<button aria-pressed={path} onClick={() => trace(!path)}>
						Path
					</button>
					<button
						title="Reduce render resolution and shadows"
						aria-pressed={light}
						onClick={() => quality(!light)}
					>
						Eco
					</button>
					<button
						aria-expanded={right}
						onClick={() => {
							inspect(!right);
							list(false);
						}}
					>
						Inspector
					</button>
				</nav>
				{webgl ? (
					(other ? [other, primary] : [primary]).map((r, i) => (
						<div
							className="view"
							key={i}
							data-trace={r?.id}
							data-active={r === run}
						>
							{other && r && (
								<Summary
									run={r}
									side={i ? "Comparison" : "Baseline"}
									cursor={at(r)}
									activate={() => {
										side(!i);
										select("");
									}}
								/>
							)}
							<Factory
								running={playing}
								light={light}
								map={comparisons[other ? i : 1]}
								run={r}
								camera={other ? shared.current : undefined}
								time={() => at(r)}
								services={services.join(",")}
								selected={
									r !== run
										? undefined
										: project && r && current
											? "#" +
												comparisons[other ? i : 1]?.nodes.findIndex((n) =>
													n.indices?.includes(r.ops.indexOf(current)),
												)
											: current && services.includes(current.service)
												? "@" + current.service
												: current?.role
								}
								follow={follow && r === run}
								view={view}
								fit={fit}
								choose={choose}
							/>
						</div>
					))
				) : (
					<div className="fallback">
						<h3>WebGL unavailable · Timeline view</h3>
						{run && (
							<>
								<p>
									{run.root.label} · {fmt(run.duration)} · {run.state}
								</p>
								<p>Select an operation for its measured timing and parent.</p>
								{run.ops.map((o) => (
									<button
										key={o.spanId}
										onClick={() => pick(run, o.spanId, o.a)}
									>
										{o.service} / {o.label} · {fmt(o.b - o.a)}
									</button>
								))}
							</>
						)}
					</div>
				)}
				{left && (
					<HistoryList
						active={run?.id}
						more={limit < total ? () => extend(limit + 40) : undefined}
						runs={runs}
						pick={(r) => {
							pin(r);
							select("");
							side(false);
							list(false);
							compare(undefined);
						}}
						clear={async () => {
							if (!sample) await fetch("/api/clear", { method: "POST" });
							compare(undefined);
							pin(undefined);
							set([]);
							list(false);
							warmSet(false);
						}}
					/>
				)}
				{(right || !webgl) && run && (
					<Inspector
						run={run}
						selected={sel}
						side={other ? (baseline ? "Baseline" : "Comparison") : "Request"}
						exportable={!sample && !updated}
						pick={(id, t) => pick(run, id, t)}
					/>
				)}
			</section>
			<footer>
				{run && path && (
					<div
						className="route"
						aria-label="Observed operations in start order"
					>
						{plan(run).actions.map((op, i) => (
							<button
								key={op.spanId}
								aria-pressed={op.spanId === sel}
								onClick={() => pick(run, op.spanId, op.a)}
							>
								{op.missing ? "┄" : i + 1} · {op.service} / {op.label}{" "}
								{op.cacheOutcome} {failed(op) ? "⚠" : ""}
							</button>
						))}
					</div>
				)}
				{run && run.stations.length > 12 && (
					<button onClick={() => inspect(true)}>
						{run.stations.length} stations · view grouped operations
					</button>
				)}
				{diagnostic && <strong>{diagnostic}</strong>}
				{updated && (
					<button
						onClick={() => {
							if (other && baseline) compare(latest);
							else pin(latest);
							if (!latest.ops.some((o) => o.spanId === sel)) select("");
						}}
					>
						New revision available · Apply
					</button>
				)}
				{pinned && !other && mode !== "saved" && (
					<button
						onClick={() => {
							pin(undefined);
							inspect(false);
							select("");
							track(false);
						}}
					>
						Follow newest
					</button>
				)}
				{other && primary && (
					<div className="row">
						<button
							onClick={() => {
								const current = at(run);
								align(!real);
								seek(
									real
										? current
										: (current * (run?.duration ?? 0)) / (longest || 1),
								);
							}}
						>
							{real ? "Real offsets" : "Normalised"}
						</button>
						<b>
							Store calls {other.calls} → {primary.calls} (
							{primary.calls - other.calls})
						</b>{" "}
						Δ {fmt(primary.duration - other.duration)} ·{" "}
						{other.duration
							? ((primary.duration / other.duration - 1) * 100).toFixed(1) +
								"% · "
							: ""}
						single pair
						<span>
							Errors {other.ops.filter(failed).length} →{" "}
							{primary.ops.filter(failed).length}
						</span>
						{[other, primary].some((r) => r.state !== "settled") && (
							<strong>Partial or collecting</strong>
						)}
						<select
							aria-label="Baseline"
							value={other.id}
							onChange={(e) => {
								compare(runs.find((r) => r.id === e.target.value));
								select("");
								inspect(false);
								side(true);
							}}
						>
							{runs
								.filter((r) => r.id !== primary.id)
								.map((r) => (
									<option key={r.id} value={r.id}>
										{r.root.label} {fmt(r.duration)}
									</option>
								))}
						</select>
					</div>
				)}
				{run ? (
					<>
						<div className="row">
							<b>{run.root.label}</b>
							{errors.length > 0 && (
								<button className="warn" onClick={jumpError}>
									Next error · {errors.length}
								</button>
							)}
							<strong
								style={{ color: failed(run.root) ? "#a33924" : "#087466" }}
							>
								{run.root.httpStatus} {failed(run.root) ? "⚑ Failed" : ""}
							</strong>
							<span>
								{outcome && "Cache " + outcome + " · "}
								{run.calls}{" "}
								{mode === "demo"
									? "catalogue read"
									: run.ops.some((o) => o.scope === "pg")
										? "PostgreSQL call"
										: "observed store call"}
								{run.calls !== 1 ? "s" : ""}
							</span>
							<small>
								{mode === "saved" ? "Saved · " : ""}
								{run.state} {run.gaps.join(", ")}{" "}
								{run.window ? "observed window" : ""}
							</small>
						</div>
						<div className="row">
							<button disabled={!run} onClick={toggle}>
								{playing ? "Pause" : "Replay"}
							</button>
							<select
								aria-label="Animation speed"
								title="Animation speed"
								value={rate}
								onChange={(e) => speed(Number(e.target.value))}
							>
								<option value={1}>1×</option>
								<option value={0.5}>½×</option>
								<option value={0.25}>¼×</option>
							</select>
							<input
								aria-label="Seek"
								type="range"
								min="0"
								max="1"
								step=".0001"
								value={p}
								onChange={(e) => {
									play(false);
									seek(+e.target.value);
								}}
							/>
							<code>
								{fmt(
									Math.min(
										run.duration,
										(other && real ? longest : run.duration) * p,
									),
								)}{" "}
								/ {fmt(run.duration)}
							</code>
							<small title="Schematic route · measured intervals below">
								×
								{clock(
									p,
									run.duration,
									longest,
									!!other && real,
									rate,
								).scale.toPrecision(2)}
							</small>
						</div>
						<Waterfall
							key={run.id}
							run={run}
							selected={sel}
							axis={other && real ? longest : run.duration}
							t={at(run) * run.duration}
							pick={(o) => pick(run, o.spanId, o.a)}
						/>
					</>
				) : (
					<div className="row">
						<b>Waiting for a request</b>
						{mode === "demo"
							? "Load products to trace a local catalogue lookup."
							: "Check your exporter and send a request."}
					</div>
				)}
			</footer>
		</main>
	);
}
createRoot(document.getElementById("root")!).render(<Viewer />);
