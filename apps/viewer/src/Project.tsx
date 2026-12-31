import { useMemo, useState, useEffect, useRef } from "react";
import { Factory } from "../../../packages/factory/src/scene";
import {
	match,
	recorded,
	tour,
	type Project,
} from "../../../packages/core/src/map";
import type { Run } from "../../../packages/core/src";
import { movie } from "./movie";
import { Inspector, HistoryList, fmt } from "./panels";

export function ProjectView({
	project,
	runs,
	connected,
	legacy,
	webgl,
	mode,
}: {
	project: Project;
	runs: Run[];
	connected: boolean;
	legacy: () => void;
	webgl: boolean;
	mode: string;
}) {
	const [source, setSource] = useState(false),
		[held, hold] = useState<Run>(),
		[focus, filter] = useState(-1);
	const live = held ?? runs[0],
		run = source ? undefined : live;
	const newer =
		held &&
		runs.find(
			(r) =>
				r.id === held.id &&
				(r.revision !== held.revision || r.state !== held.state),
		);
	const [span, mark] = useState("");
	useEffect(() => {
		if (!held) return;
		void fetch("/api/pins", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify([held.id]),
		});
		return () => {
			void fetch("/api/pins", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: "[]",
			});
		};
	}, [held]);
	const [note, say] = useState(""),
		[question, ask] = useState(""),
		[view, look] = useState(""),
		[fit, reset] = useState(0),
		[open, show] = useState(""),
		[chosen, choose] = useState(-1);
	const [saving, save] = useState(false),
		[playing, play] = useState(false),
		[p, display] = useState(0),
		[speed, rate] = useState(1);
	const clock = useRef(0),
		stop = useRef<(() => void) | undefined>(undefined);
	const container = useRef<HTMLDivElement>(null);
	const signature = useMemo(() => run && JSON.stringify(run.ops), [run]);
	const map = useMemo(
		() => (run ? recorded(run, span) : tour(project, focus)),
		[signature, project, focus, span],
	);
	const nodes = map.nodes;
	const length = run
		? Math.max(6500, Math.min(30000, run.duration))
		: Math.max(5000, nodes.length * 1650);
	const seek = (f: number) => {
		clock.current = f;
		display(f);
	};
	function restart() {
		seek(0);
		play(true);
	}
	useEffect(() => {
		if (saving) return;
		choose(-1);
		look("");
		show("");
		seek(0);
		play(!matchMedia("(prefers-reduced-motion: reduce)").matches);
	}, [run?.id, source, focus, project]);
	useEffect(() => {
		if (!playing) return;
		let id = 0,
			last = performance.now(),
			tick = 0;
		const frame = (t: number) => {
			clock.current = Math.min(
				1,
				clock.current + (Math.max(0, t - last) * speed) / length,
			);
			last = t;
			if (t - tick > 65 || clock.current >= 1) {
				display(clock.current);
				tick = t;
			}
			if (clock.current < 1) id = requestAnimationFrame(frame);
			else {
				play(false);
				stop.current?.();
				stop.current = undefined;
			}
		};
		id = requestAnimationFrame(frame);
		return () => cancelAnimationFrame(id);
	}, [playing, length, speed]);
	useEffect(() => () => stop.current?.(), []);
	function current(t: number) {
		if (!run) return Math.min(nodes.length - 1, Math.floor(t * nodes.length));
		for (let i = nodes.length - 1; i >= 0; i--)
			if (
				nodes[i].indices?.some(
					(j) =>
						run.ops[j].a <= t * run.duration &&
						run.ops[j].b >= t * run.duration,
				)
			)
				return i;
		return -1;
	}
	function exportVideo() {
		const c = container.current?.querySelector("canvas");
		if (!c) return;
		try {
			stop.current = movie(
				c,
				run ? "RECORDED REQUEST" : "SOURCE TOUR · INFERRED",
				() => {
					const i = current(clock.current);
					return (
						project.name +
						"   /   " +
						(nodes[i]?.name ?? "") +
						"   ·   " +
						(run ? fmt(run.duration * clock.current) : "Static dependencies")
					);
				},
				(msg) => {
					save(false);
					say(msg);
				},
			);
			if (run) hold(run);
			else setSource(true);
			save(true);
			show("");
			restart();
		} catch {
			say("Video encoding unavailable. Try a current Chrome browser.");
		}
	}
	function watch(r?: Run) {
		mark("");
		hold(r);
		setSource(false);
		show("");
		say("");
		restart();
	}
	function explore(index = -1) {
		filter(index);
		setSource(true);
		hold(undefined);
		show("");
		choose(-1);
		look("");
		say("");
		restart();
	}
	async function find(ai = false) {
		if (saving || !question.trim()) return;
		if (!ai) {
			const hit = runs
				.map((r) => ({
					r,
					score: match(
						r.ops
							.map((o) => o.service + " " + o.label + " " + o.role)
							.join(" "),
						question,
					),
				}))
				.sort((a, b) => b.score - a.score)
				.find((m) => m.score > 0)?.r;
			if (hit) {
				watch(hit);
				say("Matched a recorded request · " + hit.root.label);
				return;
			}
		}
		let index = -1;
		if (ai) {
			if (
				!confirm(
					"Send your question and up to 100 module names and types to " +
						project.provider +
						"? Provider charges may apply.",
				)
			)
				return;
			try {
				const resp = await fetch("/api/guide", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ query: question }),
				});
				if (!resp.ok) throw Error();
				index = (await resp.json()).index;
			} catch {
				say(
					"Provider unavailable. Use local search or check the model and key.",
				);
				return;
			}
		} else {
			let best = 0;
			project.nodes.forEach((n, i) => {
				const score =
					2 * match(n.name, question) +
					match(n.detail + " " + n.kind, question);
				if (score > best) {
					index = i;
					best = score;
				}
			});
		}
		if (index < 0) {
			say("No matching request or module. Try a route, file name or service.");
			return;
		}
		explore(index);
		say(
			(ai ? "Provider selected " : "Source match · ") +
				project.nodes[index].name +
				" · inferred dependencies only",
		);
	}
	const active = current(p),
		selected = chosen >= 0 ? chosen : active;
	const node = nodes[selected];
	const leg = nodes.findIndex((n) => n.links.includes(selected));
	const incoming = leg >= 0 ? nodes[leg] : undefined;
	const op =
		run?.ops.find((o) => o.spanId === span) ??
		run?.ops[node?.indices?.[0] ?? -1];
	const explanation = node
		? run && op
			? (incoming ? incoming.name + " → " : "") +
				node.name +
				" · " +
				op.service +
				" · " +
				(op.paired ? "downstream server" : op.role) +
				" · " +
				fmt(op.b - op.a) +
				(op.httpStatus ? " · HTTP " + op.httpStatus : "") +
				(op.cacheOutcome ? " · " + op.cacheOutcome : "") +
				(op.status === "ERROR" ? " · failed" : "")
			: (incoming ? incoming.name + " imports " : "") +
				node.name +
				(node.links.length
					? " · imports " + node.links.map((i) => nodes[i].name).join(", ")
					: "") +
				(node.tags.length ? " · " + node.tags.join(", ") : "")
		: "";
	return (
		<main className="project">
			<header>
				<b className="logo">
					<i>BF</i>
					{project.name}
				</b>
				<small>
					{connected ? "● Connected" : "Disconnected"} ·{" "}
					{mode === "run" ? "Node" : "OTLP"}
				</small>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						void find();
					}}
				>
					<input
						aria-label="Ask about your project"
						maxLength={256}
						placeholder="How does payment work?"
						value={question}
						onChange={(e) => ask(e.target.value)}
					/>
					<button disabled={saving}>Find journey</button>
				</form>
				{project.provider && (
					<button disabled={saving} onClick={() => find(true)}>
						Ask {project.provider}
					</button>
				)}
				<button
					className="primary"
					disabled={!webgl || !nodes.length}
					onClick={() => (saving ? stop.current?.() : exportVideo())}
				>
					{saving ? "Finish video" : "Export video"}
				</button>
			</header>
			<section>
				<nav>
					<button
						disabled={saving}
						onClick={() => show(open === "history" ? "" : "history")}
					>
						Requests {runs.length}
					</button>
					<button
						disabled={saving}
						aria-pressed={!run && source}
						onClick={() => explore()}
					>
						Source map
					</button>
					<button
						disabled={saving}
						aria-pressed={!source && !held}
						onClick={() => watch()}
					>
						Live
					</button>
					<select
						aria-label="Camera view"
						value={view}
						onChange={(e) => {
							look(e.target.value);
							choose(e.target.value ? Number(e.target.value.slice(1)) : -1);
						}}
					>
						<option value="">Overview</option>
						{nodes.map((n, i) => (
							<option key={i} value={"#" + i}>
								{i + 1} · {n.name}
							</option>
						))}
					</select>
					<button
						onClick={() => {
							look("");
							choose(-1);
							reset((v) => v + 1);
						}}
					>
						Fit
					</button>
					{run && (
						<button onClick={() => show(open === "detail" ? "" : "detail")}>
							Inspector
						</button>
					)}
					{runs.length > 1 && (
						<button disabled={saving} onClick={legacy}>
							Compare traces
						</button>
					)}
				</nav>
				<div className="view" ref={container}>
					{nodes.length && webgl ? (
						<Factory
							running={playing}
							map={map}
							run={run}
							time={() => clock.current}
							fit={fit}
							view={view}
							selected={chosen >= 0 ? "#" + chosen : undefined}
							choose={(key, _, id) => {
								if (!key.startsWith("#")) return;
								hold(run);
								mark(id ?? "");
								choose(+key.slice(1));
								if (run) show("detail");
							}}
						/>
					) : (
						<div className="fallback">
							{!nodes.length
								? "No supported JS or TS modules found. Waiting for OpenTelemetry."
								: "WebGL unavailable · use the timeline"}
						</div>
					)}
				</div>
				{open === "history" && (
					<HistoryList
						runs={runs}
						pick={watch}
						clear={async () => {
							await fetch("/api/clear", { method: "POST" });
							watch();
						}}
					/>
				)}
				{open === "detail" && run && (
					<Inspector
						run={run}
						selected={op?.spanId || ""}
						exportable={runs.some(
							(r) => r.id === run.id && r.ops.length === run.ops.length,
						)}
						pick={(id, t) => {
							hold(run);
							mark(id);
							choose(
								recorded(run, id).nodes.findIndex((n) =>
									n.indices?.includes(
										run.ops.findIndex((o) => o.spanId === id),
									),
								),
							);
							play(false);
							seek(t / (run.duration || 1));
						}}
					/>
				)}
			</section>
			<footer>
				{newer && (
					<button onClick={() => hold(newer)}>
						New revision available · Apply
					</button>
				)}
				<div className="row">
					<b>
						{run
							? "Recorded · " + run.root.label + " · " + run.state
							: "Source tour · inferred"}
					</b>
					<span>
						{run
							? fmt(run.duration) +
								" · " +
								run.ops.length +
								(run.ops.length === 1 ? " operation" : " operations")
							: project.files +
								" files · " +
								(source
									? "Select Live to follow requests"
									: mode === "run"
										? "Send a request to your app"
										: "Waiting for traces · see terminal for OTLP settings")}
					</span>
					<small>
						{map.limited
							? "Showing " +
								nodes.length +
								" of " +
								(run?.ops.length ?? project.nodes.length) +
								" · bounded view"
							: run
								? "Measured intervals"
								: "Imports only · no traffic"}
					</small>
				</div>
				<div className="row">
					<button
						disabled={saving || !nodes.length}
						onClick={() => {
							if (p === 1) restart();
							else play(!playing);
						}}
					>
						{playing ? "Pause" : "Replay"}
					</button>
					<select
						aria-label="Animation speed"
						value={speed}
						disabled={saving}
						onChange={(e) => rate(+e.target.value)}
					>
						<option value="1">1×</option>
						<option value=".5">½×</option>
						<option value="2">2×</option>
					</select>
					<input
						aria-label="Seek"
						disabled={saving}
						type="range"
						min="0"
						max="1"
						step=".001"
						value={p}
						onChange={(e) => {
							play(false);
							choose(-1);
							seek(+e.target.value);
						}}
					/>
					<code>{run ? fmt(p * run.duration) : Math.round(p * 100) + "%"}</code>
				</div>
				<div className="ops">
					{nodes.map((n, i) => (
						<button
							key={i}
							aria-pressed={chosen === i}
							title={n.detail}
							className={active === i ? "active" : ""}
							onClick={() => {
								hold(run);
								mark("");
								choose(i);
								look("#" + i);
							}}
						>
							<small>
								{i + 1} / {n.kind}
							</small>
							<br />
							<b>{n.name}</b>
						</button>
					))}
				</div>
				<div className="row evidence">
					{node && <span title={node.detail}>{explanation}</span>}
					{note && <strong role="status">{note}</strong>}
				</div>
			</footer>
		</main>
	);
}
