import { useEffect, useRef, useState } from "react";
import type { Journey } from "../../../packages/core/src/map";
import "./ask.css";
type Answer = {
	summary: string;
	journey: Journey;
	limited: boolean;
	considered: number;
	html?: string;
	previewUrl?: string;
	review?: {
		changes: number;
		notes: string[];
		passes: {
			sheets: string[];
			contacts: unknown[];
			warnings: string[];
			fixes: unknown[];
		}[];
	};
};
async function post(
	path: string,
	body: object,
	signal?: AbortSignal,
	progress?: (message: string) => void,
) {
	const r = await fetch("/api/ai/" + path, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: progress ? "application/x-ndjson" : "application/json",
		},
		body: JSON.stringify(body),
		signal,
	});
	if (
		r.body &&
		r.headers.get("content-type")?.includes("application/x-ndjson")
	) {
		const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
		let buffer = "";
		for (;;) {
			const { done, value } = await reader.read();
			if (done) throw Error("Walkthrough generation was interrupted.");
			const lines = (buffer + value).split("\n");
			buffer = lines.pop()!;
			for (const line of lines) {
				const event = JSON.parse(line);
				if (event.error) throw Error(event.error);
				if (event.progress) progress?.(event.progress);
				if (event.result) return event.result;
			}
		}
	}
	const data = await r.json();
	if (!r.ok) throw Error(data.error || "Request failed");
	return data;
}
export function AskAI({
	question,
	walk,
	disabled,
}: {
	question: string;
	walk: (j: Journey) => void;
	disabled: boolean;
}) {
	const ref = useRef<HTMLDialogElement>(null),
		active = useRef<AbortController | null>(null);
	const [query, setQuery] = useState(""),
		[provider, choose] = useState("ollama"),
		[model, setModel] = useState(""),
		[key, setKey] = useState(""),
		[configured, setConfigured] = useState<Record<string, boolean>>({}),
		[cloud, setCloud] = useState<string[]>([]),
		[models, list] = useState<string[]>([]),
		[error, fail] = useState(""),
		[result, setResult] = useState<Answer>(),
		[progress, setProgress] = useState(""),
		[agent, setAgent] = useState(true),
		[busy, setBusy] = useState(false),
		[preview, setPreview] = useState(""),
		[consent, allow] = useState(false);
	const local = provider === "ollama";
	const story = useRef<HTMLDialogElement>(null);
	const [refresh, update] = useState(0);
	useEffect(() => {
		if (!local) {
			const c = new AbortController();
			fetch("/api/ai/config", { signal: c.signal })
				.then((r) => r.json())
				.then((data) => {
					if (!c.signal.aborted) setConfigured(data);
				})
				.catch(() => {
					if (!c.signal.aborted) setConfigured({});
				});
			return () => c.abort();
		}
		if (!refresh) return;
		const c = new AbortController();
		fetch("/api/ai/models", { signal: c.signal })
			.then((r) => r.json())
			.then((d) => {
				if (c.signal.aborted) return;
				const names: string[] = d.models ?? [];
				list(names);
				setModel((m) => (names.includes(m) ? m : (names[0] ?? "")));
				fail(
					d.error ||
						(!names.length
							? "Install a local model with ollama pull gemma3:4b, then refresh."
							: ""),
				);
			})
			.catch(() => {
				if (!c.signal.aborted) fail("Cannot list Ollama models.");
			});
		return () => c.abort();
	}, [local, refresh]);
	function clear() {
		allow(false);
		setPreview("");
		setResult(undefined);
		fail("");
	}
	function cancel() {
		active.current?.abort();
		active.current = null;
		setBusy(false);
	}
	async function loadModels() {
		const c = new AbortController();
		active.current = c;
		clear();
		setBusy(true);
		setProgress("Loading models…");
		try {
			const data = await post("models", { provider, key }, c.signal);
			if (!c.signal.aborted) {
				setCloud(data.models);
				setModel((m) => (data.models.includes(m) ? m : ""));
			}
		} catch (e) {
			if (!c.signal.aborted)
				fail(e instanceof Error ? e.message : "Cannot load models.");
		} finally {
			if (active.current === c) {
				active.current = null;
				setBusy(false);
			}
		}
	}
	async function submit() {
		if (!query.trim() || busy) return;
		const c = new AbortController();
		active.current = c;
		if (!local && preview) allow(false);
		setBusy(true);
		setProgress("");
		fail("");
		try {
			if (!local && !preview) {
				const data = await post("preview", { query }, c.signal);
				if (!data.methods.length)
					throw Error("No matching methods. Try a specific feature name.");
				setPreview(JSON.stringify(data, null, 2));
				return;
			}
			setResult(undefined);
			const answer = await post(
				"ask",
				{
					query,
					provider,
					model,
					key: local ? undefined : key,
					consent,
					agent,
				},
				c.signal,
				(message) => {
					if (!c.signal.aborted) setProgress(message);
				},
			);
			if (!c.signal.aborted) {
				setResult(answer);
				requestAnimationFrame(() =>
					ref.current?.querySelector("h3")?.scrollIntoView({ block: "center" }),
				);
			}
		} catch (e) {
			if (!c.signal.aborted)
				fail(
					e instanceof Error ? e.message : "Could not reach BackendFactory.",
				);
		} finally {
			if (active.current === c) {
				setBusy(false);
				active.current = null;
			}
		}
	}
	const open = () => {
		if (question.trim() && question !== query) {
			clear();
			setQuery(question);
		}
		ref.current?.showModal();
		update((v) => v + 1);
	};
	return (
		<>
			<button
				type="button"
				disabled={disabled}
				className="askLaunch"
				onClick={open}
			>
				Ask AI
			</button>
			<dialog
				ref={ref}
				className="askPanel"
				aria-labelledby="aiHeading"
				onClose={() => {
					cancel();
					setKey("");
					setCloud([]);
					allow(false);
				}}
			>
				<div className="askRow">
					<h2 id="aiHeading">Ask this repository</h2>
					<button type="button" onClick={() => ref.current?.close()}>
						Close
					</button>
				</div>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						void submit();
					}}
				>
					<fieldset disabled={busy}>
						<div className="askRow">
							<label>
								Provider
								<select
									aria-label="Provider"
									value={provider}
									onChange={(e) => {
										choose(e.target.value);
										setModel("");
										setKey("");
										setCloud([]);
										clear();
									}}
								>
									<option value="ollama">Ollama · local</option>
									<option value="openai">OpenAI</option>
									<option value="claude">Claude</option>
								</select>
							</label>
							<label>
								Model
								{local || cloud.length ? (
									<select
										aria-label="Model"
										required
										value={model}
										onChange={(e) => {
											setModel(e.target.value);
											clear();
										}}
									>
										{!local && (
											<option disabled value="">
												Select a model
											</option>
										)}
										{(local ? models : cloud).map((n) => (
											<option key={n}>{n}</option>
										))}
									</select>
								) : (
									<input
										aria-label="Model"
										required
										autoComplete="off"
										placeholder="Enter API model ID"
										value={model}
										onChange={(e) => {
											setModel(e.target.value);
											clear();
										}}
									/>
								)}
							</label>
							{local && (
								<button type="button" onClick={() => update((x) => x + 1)}>
									Refresh
								</button>
							)}
						</div>
						{!local && (
							<label>
								API key
								<input
									type="password"
									autoComplete="off"
									value={key}
									onChange={(e) => {
										setKey(e.target.value);
										setCloud([]);
										clear();
									}}
									placeholder={
										configured[provider]
											? "Using server key · paste to override"
											: "Paste a key or save it in BackendFactory’s .env"
									}
								/>
							</label>
						)}
						{!local && (
							<div className="askRow">
								<button
									type="button"
									disabled={!key.trim() && !configured[provider]}
									onClick={loadModels}
								>
									Load models
								</button>
								{cloud.length > 0 && (
									<button
										type="button"
										onClick={() => {
											setCloud([]);
											clear();
										}}
									>
										Enter model ID
									</button>
								)}
								<small>
									Lists models using your key only. Choose a text model with
									JSON support.
								</small>
							</div>
						)}
						<label>
							Workflow
							<select
								aria-label="Workflow"
								value={agent ? "review" : "quick"}
								onChange={(e) => {
									setAgent(e.target.value === "review");
									clear();
								}}
							>
								<option value="review">Agent · draw, review and refine</option>
								<option value="quick">Quick · single pass</option>
							</select>
						</label>
						{agent && (
							<small>
								Use a model with image support. The agent writes a shared scene
								program and checks the rendered frames. This can take several
								minutes.
							</small>
						)}
						<label>
							Question
							<textarea
								required
								rows={2}
								maxLength={256}
								value={query}
								onChange={(e) => {
									setQuery(e.target.value);
									clear();
								}}
								placeholder="Ask how a feature works or why a request might fail…"
							/>
						</label>
						<p>
							{local
								? "Runs locally using method names, call relationships and selected state fields. No API key needed."
								: agent
									? "Review your question and code metadata. Up to five paid requests may send this plan, generated scene code and rendered illustration frames to your selected provider."
									: "Review the question and code metadata before sending. One planning request and up to six illustration requests may incur charges. Only the plan uses code metadata. Keys entered here clear when you close this panel."}
						</p>
						{!local && preview && (
							<>
								<details open>
									<summary>Review data for {provider}</summary>
									<pre>{preview}</pre>
								</details>
								<label className="consent">
									<input
										type="checkbox"
										checked={consent}
										onChange={(e) => allow(e.target.checked)}
									/>
									Send these details to {provider} and generate the
									illustrations
								</label>
							</>
						)}
					</fieldset>
					{busy ? (
						<div className="askRow">
							<span role="status">
								{progress || "Working with " + model + "…"}
							</span>
							<button type="button" onClick={cancel}>
								Cancel
							</button>
						</div>
					) : (
						<button
							className="primary"
							disabled={
								!query.trim() ||
								!model.trim() ||
								(!local &&
									!!preview &&
									(!consent || (!key.trim() && !configured[provider])))
							}
						>
							{local
								? "Ask Ollama"
								: preview
									? "Send question"
									: "Review request"}
						</button>
					)}
				</form>
				{error && <p role="alert">{error}</p>}
				{result && (
					<section aria-label="AI answer">
						<small>
							{result.journey.ai} · Source inference · {result.considered}{" "}
							methods{result.limited ? " · Partial scan" : ""}
						</small>
						<h3>{result.summary}</h3>
						{result.review && (
							<details>
								<summary>
									Visual review · {result.review.passes.length} render passes ·{" "}
									{result.review.changes} edits
								</summary>
								{result.review.passes.map((r, i) => (
									<p key={i}>
										Pass {i + 1} · {r.sheets.length} sequences ·{" "}
										{r.contacts.length} contact checks · {r.fixes.length}{" "}
										automatic fixes
									</p>
								))}
								{result.review.notes.map((note, i) => (
									<p key={i}>{note}</p>
								))}
								{result.review.passes.at(-1)?.warnings.map((w, i) => (
									<p key={i}>{w}</p>
								))}
							</details>
						)}
						<div className="askRow">
							{result.previewUrl && (
								<button
									className="primary"
									onClick={() => story.current?.showModal()}
								>
									Play walkthrough
								</button>
							)}
							<button
								onClick={() => {
									ref.current?.close();
									walk(result.journey);
								}}
							>
								{result.previewUrl ? "Open in film view" : "Play walkthrough"}
							</button>
							{result.html && (
								<button
									onClick={() => {
										const url = URL.createObjectURL(
											new Blob([result.html!], { type: "text/html" }),
										);
										const a = document.createElement("a");
										a.href = url;
										a.download = "backend-answer.html";
										a.click();
										setTimeout(() => URL.revokeObjectURL(url), 30000);
									}}
								>
									Download guide
								</button>
							)}
						</div>
						<p>
							Check the references. The model infers possible paths from the
							scan. No live request was verified.
						</p>
						{result.journey.nodes.map((s, i) => (
							<article key={i}>
								<strong>
									{i + 1} · {s.name}
								</strong>
								<p>{s.detail}</p>
								<code>
									{s.file}:{s.line} · {s.method}
								</code>
							</article>
						))}
					</section>
				)}
			</dialog>
			<dialog
				className="aiStory"
				ref={story}
				onClose={() =>
					story.current?.querySelector("iframe")?.removeAttribute("src")
				}
				onToggle={(e) => {
					const el = e.currentTarget;
					if (el.open && result?.previewUrl)
						el.querySelector("iframe")?.setAttribute(
							"src",
							result.previewUrl + "#play",
						);
				}}
			>
				<button onClick={() => story.current?.close()}>Back to answer</button>
				<iframe
					sandbox="allow-scripts"
					allow="fullscreen"
					title="Animated source guide"
				/>
			</dialog>
		</>
	);
}
