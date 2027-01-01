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
};
async function post(path: string, body: object, signal?: AbortSignal) {
	const r = await fetch("/api/ai/" + path, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
		signal,
	});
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
		[models, list] = useState<string[]>([]),
		[error, fail] = useState(""),
		[result, setResult] = useState<Answer>(),
		[busy, setBusy] = useState(false),
		[preview, setPreview] = useState(""),
		[consent, allow] = useState(false);
	const local = provider === "ollama";
	const story = useRef<HTMLDialogElement>(null);
	const [refresh, update] = useState(0);
	useEffect(() => {
		if (!local || !refresh) return;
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
	async function submit() {
		if (!query.trim() || busy) return;
		const c = new AbortController();
		active.current = c;
		if (!local && preview) allow(false);
		setBusy(true);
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
				{ query, provider, model, key: local ? undefined : key, consent },
				c.signal,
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
		if (local) update((v) => v + 1);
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
								{local ? (
									<select
										value={model}
										onChange={(e) => {
											setModel(e.target.value);
											clear();
										}}
									>
										{models.map((n) => (
											<option key={n}>{n}</option>
										))}
									</select>
								) : (
									<input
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
									onChange={(e) => setKey(e.target.value)}
									placeholder="Cleared when you close this panel"
								/>
							</label>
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
								: "Review the question and code metadata before sending. Cloud usage may cost money. The key is used for this request and kept in memory only."}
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
									Send these details to {provider} for this question
								</label>
							</>
						)}
					</fieldset>
					{busy ? (
						<div className="askRow">
							<span role="status">Working with {model}…</span>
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
								(!local && !!preview && (!consent || !key.trim()))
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
