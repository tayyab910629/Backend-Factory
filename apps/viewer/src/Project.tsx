import { useMemo, useState, useEffect, useRef } from "react";
import { paymentStories } from "../../../packages/core/src/payments";
import { Film } from "./Film";
import { outline } from "../../../packages/core/src/story";
import { recorded, type Project } from "../../../packages/core/src/map";
import type { Run } from "../../../packages/core/src";
import "./journey.css";
import { findJourney, type Journey } from "../../../packages/core/src/map";
import {
	sourceAnswer,
	searchRuns,
	suggestions,
} from "../../../packages/core/src/questions";
import { failed } from "../../../packages/core/src/playback";
import { movie } from "./movie";
import { Inspector, HistoryList, fmt } from "./panels";
import { AskAI } from "./AskAI";

export function ProjectView({
	project,
	runs,
	connected,
	legacy,
	mode,
}: {
	project: Project;
	runs: Run[];
	connected: boolean;
	legacy: () => void;
	webgl: boolean;
	mode: string;
}) {
	const payments = useMemo(() => paymentStories(project), [project]);
	const paymentLink = (j: Journey) =>
		"#payment=" + j.title.toLowerCase().split(" ")[0];
	const initial =
		payments.find((j) => paymentLink(j) === location.hash) ??
		project.journeys?.[
			Number(location.hash.match(/^#journey=(\d+)$/)?.[1]) - 1
		];
	const [guide, route] = useState<Journey | undefined>(initial);
	const [source, setSource] = useState(true),
		[held, hold] = useState<Run>();
	const summary = useMemo(() => outline(project), [project]);

	const prompts = useMemo(
		() =>
			payments.length
				? [
						"How do player payments work?",
						"Saved card",
						"What if checkout fails?",
					]
				: suggestions(project),
		[project, payments],
	);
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
		() =>
			guide
				? { ...project, guided: true, nodes: guide.nodes, limited: false }
				: run
					? recorded(run, span)
					: summary,
		[signature, project, span, guide],
	);
	const nodes = map.nodes;
	const idle = !guide && !run;
	const failures = run?.ops.filter(failed) ?? [];
	const length = guide
		? nodes.length * (guide.automatic ? 4300 : 5700)
		: run
			? Math.max(6500, Math.min(30000, run.duration))
			: nodes.length * 4800;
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
		const failure =
			run && span
				? nodes.findIndex((n) =>
						n.indices?.some(
							(i) => run.ops[i].spanId === span && failed(run.ops[i]),
						),
					)
				: -1;
		choose(failure);
		show("");
		seek(0);
		play(
			(!idle || (source && nodes.length > 0)) &&
				!matchMedia("(prefers-reduced-motion: reduce)").matches,
		);
	}, [run?.id, source, project, guide]);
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
			if (t - tick > 24 || clock.current >= 1) {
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
		if (idle && !source) return -1;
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
				guide
					? guide.inferred
						? "INFERRED SOURCE · NO TRAFFIC"
						: "GUIDED SOURCE · NO TRAFFIC"
					: run
						? "RECORDED REQUEST"
						: "SOURCE TOUR · INFERRED",
				() => {
					const i = current(clock.current);
					if (guide)
						return (
							i +
							1 +
							" / " +
							nodes.length +
							"   ·   " +
							nodes[i].name +
							"   ·   " +
							guide.title
						);
					return (
						project.name +
						"   /   " +
						(nodes[i]?.name ?? "") +
						"   ·   " +
						(run ? fmt(run.duration * clock.current) : "Repository overview")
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
	function walk(j: Journey) {
		if (saving) return;
		route(j);
		setSource(true);
		hold(undefined);
		show("");
		choose(-1);
		say("");
		seek(0);
		play(!matchMedia("(prefers-reduced-motion: reduce)").matches);
		history.replaceState(
			null,
			"",
			j.automatic
				? paymentLink(j)
				: j.inferred
					? location.pathname + location.search
					: "#journey=" + (project.journeys!.indexOf(j) + 1),
		);
	}
	function leave() {
		if (!guide) return;
		route(undefined);
		history.replaceState(null, "", location.pathname + location.search);
	}
	function watch(r?: Run) {
		leave();
		mark("");
		hold(r);
		setSource(false);
		show("");
		say("");
		seek(0);
		play(!!(r ?? runs[0]));
	}
	function explore() {
		leave();
		setSource(true);
		hold(undefined);
		show("");
		choose(-1);
		say("");
		seek(0);
		play(!matchMedia("(prefers-reduced-motion: reduce)").matches);
	}
	async function find(ai = false, query = question) {
		if (saving || !query.trim()) return;
		ask(query);
		if (!ai) {
			const { hit, fault } = searchRuns(runs, query);
			if (hit) {
				watch(hit);
				const error = hit.ops.filter(failed).sort((a, b) => a.b - b.b)[0];
				if (error) {
					mark(error.spanId);
					const idx = recorded(hit, error.spanId).nodes.findIndex((n) =>
						n.indices?.includes(hit.ops.indexOf(error)),
					);
					choose(idx);
				}
				say("Matched a recorded request · " + hit.root.label);
				return;
			}
			if (
				fault &&
				/\b(payment|checkout)\b/i.test(query) &&
				/\b(if|would|could|happens)\b/i.test(query)
			) {
				const failure = payments.find((j) => j.title === "Checkout failure");
				if (failure) {
					walk(failure);
					return;
				}
			}
			if (fault) {
				explore();
				say(
					"No matching failure recorded. Select Live and reproduce the problem with tracing enabled.",
				);
				return;
			}
			const guided =
				findJourney(project.journeys, query) ??
				(/\b(player|payment|payments|saved card|checkout)\b/i.test(query) &&
				!/\b(refund|cancel|reconcile|retry|delete|detach|setup)\b/i.test(query)
					? findJourney(payments, query)
					: undefined);
			if (guided) {
				walk(guided);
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
		}
		const answer = sourceAnswer(project, query, index);
		if (!answer) {
			explore();
			say(
				"No matching request or source found. Try a route, file or method name.",
			);
			return;
		}
		walk(answer);
	}
	const active = current(p),
		selected = chosen >= 0 ? chosen : active;
	function jump(i: number) {
		if (saving || i < 0 || i >= nodes.length) return;
		play(false);
		seek((i + 0.5) / nodes.length);
	}
	useEffect(() => {
		if (!guide || saving) return;
		const key = (e: KeyboardEvent) => {
			if ((e.target as HTMLElement).matches("input,button,select,textarea"))
				return;
			if (e.key === "ArrowRight") jump(active + 1);
			if (e.key === "ArrowLeft") jump(active - 1);
			if (e.key === " ") {
				e.preventDefault();
				if (p === 1) restart();
				else play(!playing);
			}
		};
		window.addEventListener("keydown", key);
		return () => window.removeEventListener("keydown", key);
	});
	const step = guide?.nodes[active];
	useEffect(() => {
		if (guide)
			document
				.querySelector(".chaptersList [aria-current]")
				?.scrollIntoView({ block: "nearest" });
	}, [guide, active]);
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
				(failed(op) ? " · failed" : "")
			: (incoming ? incoming.name + " imports " : "") +
				node.name +
				(node.links.length
					? " · imports " + node.links.map((i) => nodes[i].name).join(", ")
					: "") +
				(node.tags.length ? " · " + node.tags.join(", ") : "")
		: "";
	const frames =
		guide?.nodes ??
		(run
			? nodes.map((n) => {
					const operation =
						run.ops[
							n.indices!.find(
								(j) =>
									run.ops[j].a <= p * run.duration &&
									run.ops[j].b >= p * run.duration,
							) ?? n.indices![0]
						];
					return {
						...n,
						method: operation.role,
						file: operation.service,
						line: 0,
						detail:
							operation.service +
							" · " +
							fmt(operation.b - operation.a) +
							(operation.httpStatus ? " · HTTP " + operation.httpStatus : "") +
							(failed(operation) ? " · Failed" : ""),
					};
				})
			: summary.nodes);
	const frameIndex = run ? Math.max(0, playing ? active : selected) : active;
	const film =
		frames.length && (!idle || source) ? (
			<Film
				onExplore={
					idle && source && !saving
						? (i) => {
								const chapter = summary.nodes[i];
								if (chapter.method === "startPayment" && payments.length) {
									ask("How do player payments work?");
									walk(payments[0]);
									return;
								}
								const id = project.nodes.findIndex(
									(n) => n.detail.split(" · ")[0] === chapter.file,
								);
								const answer = sourceAnswer(
									project,
									chapter.method || chapter.name,
									id,
								);
								if (answer) {
									ask(chapter.name);
									walk(answer);
								}
							}
						: undefined
				}
				onPick={saving || run ? undefined : jump}
				payment={!!guide?.automatic}
				theme={summary.theme}
				project={project.name}
				title={guide?.title ?? run?.root.label ?? "Feature overview"}
				steps={frames}
				index={frameIndex}
				phase={run ? p : p * frames.length - frameIndex}
				mode={
					run
						? "RECORDED REQUEST"
						: guide
							? guide.ai
								? "AI WALKTHROUGH  /  INFERRED"
								: "SOURCE WALKTHROUGH  /  INFERRED"
							: "REPOSITORY OVERVIEW  /  INFERRED"
				}
				error={!!run && frames[frameIndex]?.detail.endsWith(" · Failed")}
			/>
		) : (
			<div className="fallback">
				{source
					? "No supported source files found."
					: "Waiting for a traced request. Use your app with tracing enabled."}
			</div>
		);
	return (
		<main className={guide ? "project guided" : "project"}>
			<header>
				<b className="logo">
					<i>BF</i>
					{project.name.replace(/^-/, "")}
				</b>
				<small>
					{guide
						? guide.ai || "Source walkthrough"
						: source
							? "Repository overview"
							: (connected ? "● Connected" : "Disconnected") +
								" · " +
								(mode === "run" ? "Node" : "OTLP")}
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
						placeholder={
							project.journeys?.length
								? "Ask about " +
									project.journeys[0].title.split(" · ")[0].toLowerCase() +
									"…"
								: payments.length
									? "How do player payments work?"
									: "Ask about a feature, route or failure…"
						}
						value={question}
						onChange={(e) => ask(e.target.value)}
					/>
					<button disabled={saving}>Find journey</button>
				</form>
				{project.ai && (
					<AskAI question={question} walk={walk} disabled={saving} />
				)}
				{project.provider && (
					<button disabled={saving} onClick={() => find(true)}>
						Ask {project.provider}
					</button>
				)}
				<button
					className="primary"
					disabled={!nodes.length || (idle && !source)}
					onClick={() => (saving ? stop.current?.() : exportVideo())}
				>
					{saving ? "Finish video" : "Export video"}
				</button>
			</header>
			{guide && step ? (
				<section className="story">
					<div className="chapters">
						{guide.inferred ? (
							<>
								<small role="status">Source match · inferred</small>
								{guide.automatic ? (
									<select
										aria-label="Payment route"
										disabled={saving}
										value={guide.title}
										onChange={(e) =>
											walk(payments.find((j) => j.title === e.target.value)!)
										}
									>
										{payments.map((j) => (
											<option key={j.title}>{j.title}</option>
										))}
									</select>
								) : (
									<b>{guide.title}</b>
								)}
							</>
						) : (
							<>
								<small>Choose a path</small>
								<select
									aria-label="Journey"
									value={guide.title}
									disabled={saving}
									onChange={(e) =>
										walk(
											project.journeys!.find(
												(j) => j.title === e.target.value,
											)!,
										)
									}
								>
									{project.journeys?.map((j) => (
										<option key={j.title}>{j.title}</option>
									))}
								</select>
							</>
						)}
						<div className="chaptersList">
							{guide.nodes.map((s, i) => (
								<button
									key={i}
									disabled={saving}
									aria-current={i === active ? "step" : undefined}
									onClick={() => jump(i)}
								>
									<span>{String(i + 1).padStart(2, "0")}</span>
									{s.name}
								</button>
							))}
						</div>
						<div className="row">
							<button disabled={saving} onClick={() => explore()}>
								Source map
							</button>
							<button disabled={saving} onClick={() => watch()}>
								Live
							</button>
						</div>
					</div>
					<div className="stage">
						<div className="view" ref={container}>
							{film}
						</div>
						<div className="reading">
							<small>
								Step {active + 1} of {nodes.length} ·{" "}
								{guide.inferred
									? "Inferred from code · Actual execution may differ"
									: "Source code · No live traffic"}
							</small>
							<div className="transcript" aria-live="polite">
								<h2>{step.name}</h2>
								<p>{step.detail}</p>
							</div>
							<code>
								{step.file}
								{step.line
									? ":" +
										step.line +
										" · " +
										step.method +
										(step.method.includes("/") ||
										[
											"team",
											"fee",
											"confirmed",
											"record",
											"select",
											"pay",
										].includes(step.kind)
											? ""
											: "()")
									: ""}
							</code>
							<div className="row">
								<button
									disabled={!active || saving}
									onClick={() => jump(active - 1)}
								>
									Back
								</button>
								<button
									className="primary"
									disabled={saving}
									onClick={() => (p === 1 ? restart() : play(!playing))}
								>
									{p === 1 ? "Replay" : playing ? "Pause" : "Play"}
								</button>
								<button
									disabled={active === nodes.length - 1 || saving}
									onClick={() => jump(active + 1)}
								>
									Next
								</button>
								<input
									type="range"
									aria-label="Seek"
									disabled={saving}
									min={0}
									max={1}
									step=".0001"
									value={p}
									onChange={(e) => {
										play(false);
										seek(+e.target.value);
									}}
								/>
								<select
									aria-label="Animation speed"
									disabled={saving}
									value={speed}
									onChange={(e) => rate(+e.target.value)}
								>
									{[0.5, 1, 2].map((v) => (
										<option value={v} key={v}>
											{v}×
										</option>
									))}
								</select>
							</div>
							{note && <strong>{note}</strong>}
						</div>
					</div>
				</section>
			) : (
				<>
					<section className="screening">
						<nav>
							{project.journeys?.length ? (
								<button
									disabled={saving}
									className="primary"
									onClick={() => walk(project.journeys![0])}
								>
									Guided journeys
								</button>
							) : null}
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
							{idle && source && nodes.length > 0 && (
								<button
									disabled={saving}
									onClick={() => (p === 1 ? restart() : play(!playing))}
								>
									{p === 1 ? "Replay overview" : playing ? "Pause" : "Play"}
								</button>
							)}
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
							{film}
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
									: source
										? "Explore your repository"
										: "Waiting for a recorded request"}
							</b>
							<span>
								{run
									? fmt(run.duration) +
										" · " +
										run.ops.length +
										(run.ops.length === 1 ? " operation" : " operations")
									: project.files +
										" scanned files · " +
										(source
											? summary.theme === "Sports"
												? "Select a stadium marker or ask about a feature."
												: "Ask about a feature to make a new video."
											: mode === "run"
												? "Send a request to your app"
												: "Waiting for traces · see terminal for OTLP settings")}
							</span>
							<small>
								{map.limited
									? (run ? "Showing " : "Chapters ") +
										nodes.length +
										(run ? " of " : " · ") +
										(run?.ops.length ??
											project.nodes.length + " modules scanned") +
										" · bounded view"
									: run
										? "Measured intervals"
										: "Based on source · No traffic"}
							</small>
						</div>
						{idle && source && (
							<div className="row prompts">
								<small>Try asking</small>
								{prompts.map((q) => (
									<button key={q} onClick={() => void find(false, q)}>
										{q}
									</button>
								))}
								<button
									onClick={() => void find(false, "Show failed requests")}
								>
									Show failed requests
								</button>
							</div>
						)}
						{failures.length > 0 && (
							<div className="row faults">
								<strong>Recorded failures</strong>
								{failures.slice(0, 4).map((o) => (
									<button
										key={o.spanId}
										disabled={saving}
										onClick={() => {
											if (!run) return;
											hold(run);
											mark(o.spanId);
											play(false);
											seek(Math.min(1, o.b / (run.duration || 1)));
											const i = recorded(run, o.spanId).nodes.findIndex((n) =>
												n.indices?.includes(run.ops.indexOf(o)),
											);
											choose(i);
											show("detail");
										}}
									>
										{o.label} ·{" "}
										{o.httpStatus ? "HTTP " + o.httpStatus : "Error"} ·{" "}
										{fmt(o.b - o.a)}
									</button>
								))}
							</div>
						)}
						{!idle && (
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
								<code>
									{run ? fmt(p * run.duration) : Math.round(p * 100) + "%"}
								</code>
							</div>
						)}
						{(!idle || source) && (
							<div className="ops">
								{nodes.map((n, i) => (
									<button
										key={i}
										aria-pressed={chosen === i}
										disabled={saving}
										title={n.detail}
										className={active === i ? "active" : ""}
										onClick={() => {
											if (!run) {
												jump(i);
												return;
											}
											hold(run);
											show("detail");
											play(false);
											seek(run.ops[n.indices![0]].a / (run.duration || 1));
											mark("");
											choose(i);
										}}
									>
										<small>
											{i + 1} / {idle ? "chapter" : n.kind}
										</small>
										<br />
										<b>{n.name}</b>
									</button>
								))}
							</div>
						)}
						<div className="row evidence">
							{!idle && node && <span title={node.detail}>{explanation}</span>}
							{note && <strong role="status">{note}</strong>}
						</div>
					</footer>
				</>
			)}
		</main>
	);
}
