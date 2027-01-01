import { readFileSync } from "node:fs";
import { proof, compile } from "./program.mjs";
const instructions = readFileSync(
	new URL("../references/agent.md", import.meta.url),
	"utf8",
);
const [, planning, draw, review] = instructions.split(
	/^## (?:Plan|Draw|Review)\r?$/m,
);
const str = { type: "string" };
const object = (properties) => ({
	type: "object",
	additionalProperties: false,
	properties,
	required: Object.keys(properties),
});
const list = (items, maxItems) => ({ type: "array", items, maxItems });
const json = (s) => JSON.parse(s.trim().replace(/^```(json)?\s*|```$/gi, ""));
export function patch(program, edits) {
	const ranges = edits
		.map(({ before, code }) => {
			if (
				typeof before !== "string" ||
				!before.trim() ||
				typeof code !== "string" ||
				code === before
			)
				throw Error("Empty or unchanged edit");
			const start = program.indexOf(before);
			if (start < 0 || start !== program.lastIndexOf(before))
				throw Error("Expected one exact match");
			return { start, end: start + before.length, code };
		})
		.sort((a, b) => b.start - a.start);
	let limit = program.length;
	for (const { start, end, code } of ranges) {
		if (end > limit) throw Error("Overlapping edits");
		program = program.slice(0, start) + code + program.slice(end);
		limit = start;
	}
	return program;
}
export async function runAgent({
	rows,
	query,
	provider,
	model,
	generate,
	progress = () => {},
	signal,
	cinema = false,
}) {
	const planSchema = object({
		summary: str,
		steps: list(
			object({
				source: { type: "string", enum: rows.map((r) => r.id) },
				title: str,
				...(cinema
					? {
							heading: str,
							control: str,
							setting: str,
							routeA: str,
							routeB: str,
							visualA: str,
							visualB: str,
							framing: {
								type: "string",
								enum: [
									"decision",
									"interaction",
									"handheld",
									"hosted",
									"confirmed",
									"failed",
									"retry",
									"detail",
									"mechanism",
									"location",
								],
							},
						}
					: {}),
				detail: str,
				action: {
					type: "string",
					enum: [
						"input",
						"check",
						"process",
						"send",
						"store",
						"return",
						"failure",
					],
				},
				scene: str,
				choice: str,
				normal: str,
				other: str,
				alternative: str,
			}),
			9,
		),
	});
	progress(
		"Reading " + rows.length + " source references and mapping outcomes…",
	);
	const plan = json(
		await generate(
			planning,
			JSON.stringify({ question: query, methods: rows }),
			planSchema,
		),
	);
	const steps = plan.steps;
	if (
		!Array.isArray(steps) ||
		!steps.length ||
		steps.length > 9 ||
		typeof plan.summary !== "string"
	)
		throw Error("No grounded plan");
	if (cinema) {
		const used = new Set();
		for (const s of steps) {
			// A UI comparison with no server destinations is still a valid illustrated choice.
			if (
				s.framing === "decision" &&
				!s.routeA &&
				!s.routeB &&
				s.choice &&
				s.normal &&
				s.other &&
				s.alternative
			)
				s.framing = "location";
			if (s.framing === "decision") {
				if (
					![
						s.choice,
						s.normal,
						s.other,
						s.routeA,
						s.routeB,
						s.alternative,
					].every((v) => typeof v === "string" && v.trim()) ||
					s.routeA === s.routeB ||
					s.normal === s.other
				)
					throw Error(
						"A decision requires two distinct conditions and destinations",
					);
			} else
				for (const key of ["routeA", "routeB", "visualA", "visualB"])
					s[key] = "";
			// Keep compact navigation titles consistent with the visible scene.
			const short = String(
				s.title?.trim() && s.title.length <= 24 ? s.title : s.heading || "",
			).trim();
			const generic =
				/^(?:(?:step|scene|stage|part|chapter|action|subject|title|heading|process|review|input|output|result|failure|success|confirm|send|store|return|update|check|start|end|section|phase|status|request|choice|display|screen)\s*\d*|\d+)$/i;
			const name = short.replace(
				/^(?:step|scene|stage|part|chapter)\s*\d+\s*[-.:·]*\s*/i,
				"",
			);
			s.heading =
				!name ||
				generic.test(name) ||
				used.has(name.toLowerCase()) ||
				name.length > 24
					? s.title
					: name;
			used.add(s.heading.toLowerCase());
			// Use the real bound handler as a portable dynamic-label hint, without forwarding JSX or inventing runtime values.
			const ref = rows.find((r) => r.id === s.source);
			if (["confirmed", "failed", "retry"].includes(s.framing)) {
				if (
					s.framing === "retry" &&
					![ref?.method, ...(ref?.calls ?? []), ...(ref?.uiSignals ?? [])].some(
						(token) => /retry|tryAgain|resubmit|requeue/i.test(token ?? ""),
					)
				)
					throw Error("Retry requires evidence in the cited method");
				s.choice = s.normal = s.other = s.alternative = "";
			}
			if (s.framing === "hosted") {
				const redirects =
					ref?.uiSignals?.filter((v) => v.includes("browser redirect via ")) ??
					[];
				if (!redirects.length)
					throw Error("Hosted scene needs a cited redirect");
				const providers = new Set(
					redirects
						.map((v) => v.match(/\bprovider=([a-z-]+)/i)?.[1])
						.filter(Boolean),
				);
				const name = providers.size === 1 ? [...providers][0] : "";
				s.hostedProvider = name
					? name.charAt(0).toUpperCase() + name.slice(1)
					: "";
				s.choice = s.normal = s.other = s.alternative = "";
			}
			if (
				s.framing !== "decision" &&
				s.framing !== "hosted" &&
				!["confirmed", "failed", "retry"].includes(s.framing) &&
				ref?.uiSignals?.includes("bound tap handler") &&
				/^(handle|on)[A-Z]/.test(ref.method)
			) {
				const name = ref.method
					.replace(/^(handle|on)/, "")
					.replace(/([a-z])([A-Z])/g, "$1 $2");
				if (name.length <= 20 && name.split(" ").length >= 2) {
					s.framing = "handheld";
					s.control = name;
				}
			}
		}
	}
	const journey = {
		title: query,
		terms: [],
		inferred: true,
		ai: provider + " · " + model,
		nodes: steps.map((s) => {
			const ref = rows.find((r) => r.id === s.source);
			if (
				!ref ||
				!Object.keys(planSchema.properties.steps.items.properties).every(
					(k) => typeof s[k] === "string" && s[k].length <= 1800,
				)
			)
				throw Error("Invalid reference");
			return {
				name: s.title,
				detail: s.detail,
				method: ref.method,
				file: ref.file,
				line: ref.line,
				kind: s.action,
				links: [],
				tags: [],
			};
		}),
	};
	const brief = steps.map(({ source, ...rest }, i) => ({ index: i, ...rest }));
	const artSchema = object({ program: str });
	const render = async (code) =>
		proof(code, { ...plan, cinema }, journey, signal);
	let reviewBudget = 3;
	let program,
		first,
		reason = "";
	for (let attempt = 0; attempt < 2; attempt++) {
		if (attempt) reviewBudget--;
		progress(
			(attempt ? "Repairing" : "Writing") +
				" one shared animation program for " +
				steps.length +
				" steps…",
		);
		const reply = await generate(
			draw,
			JSON.stringify({ steps: brief, previous: program, error: reason }),
			artSchema,
			true,
		);
		try {
			program = json(reply).program;
			progress("Rendering each branch and checking labels and contact points…");
			first = await render(program);
			break;
		} catch (e) {
			signal?.throwIfAborted();
			if (attempt || /playwright|chromium|browserType/i.test(e.message))
				throw e;
			reason = e.message
				.split("\n")[0]
				.slice(0, 130)
				.replace(/[A-Za-z]:[\\/].*/, "");
		}
	}
	const reviewSchema = object({
		critique: str,
		edits: list(object({ before: str, code: str }), 12),
	});
	const passes = [];
	const record = (result) => {
		const { steps, experiments, records, issues, issuesFromBrowser, sheets } =
			result.report;
		return {
			steps,
			experiments,
			sheets,
			fixes: records.flatMap((r) => r.fixes),
			contacts: records.flatMap((r) =>
				r.contacts.map((c) => ({ ...c, step: r.step })),
			),
			warnings: [
				...issues,
				...issuesFromBrowser,
				...records.flatMap((r) => r.warnings.map((w) => r.step + " · " + w)),
			],
		};
	};
	passes.push(record(first));
	let feedback = "",
		current = first,
		notes = [],
		changes = 0;
	for (let pass = 0; pass < reviewBudget; pass++) {
		if (pass && !feedback && !passes.at(-1).warnings.length) break;
		progress(
			"Visually reviewing " + current.frames.length + " rendered sequences…",
		);
		const response = await generate(
			pass === reviewBudget - 1
				? review +
						"\nFinal art direction pass. The title strip is a safety fallback. Resolve measured obstructions physically. Rebuild edge-on props in detail shots as upright, large, clearly recognizable sculpted objects whose front faces the viewer. Use a coherent group of aligned solids with matching x and z coordinates. Labels belong on a frontmost +Z face, well above any counter. No crossing rails. Check exact dimensions. Keep the action actually visible, avoid Z overlap with other details even at midpoint. Use bolder art direction, distinctive lighting and set dressing for each location. Retain titles and source facts."
				: review,
			JSON.stringify({
				steps: brief,
				measurements: passes.at(-1),
				program,
				feedback,
			}),
			reviewSchema,
			true,
			current.frames,
		);
		try {
			const { critique, edits } = json(response);
			notes.push(critique);
			if (!edits.length) break;
			if (edits.length > 12) throw Error("Too many edits");
			progress(
				"Validating " +
					edits.length +
					" edits and rendering all variants again…",
			);
			let baseline = passes.at(-1);
			const trial = async (batch) => {
				const updated = patch(program, batch);
				const next = await render(updated);
				const check = record(next);
				if (
					check.warnings.length > baseline.warnings.length ||
					baseline.contacts.some(
						(old) =>
							!check.contacts.some(
								(c) =>
									old.step === c.step &&
									old.name === c.name &&
									old.option === c.option &&
									c.miss <= Math.max(1, old.miss + 0.25),
							),
					) ||
					check.contacts.filter((c) => c.miss > 1).length >
						baseline.contacts.filter((c) => c.miss > 1).length
				)
					throw Error("More warnings or missed contact points");
				changes += batch.length;
				program = updated;
				current = next;
				passes.push(check);
				baseline = check;
			};
			feedback = "";
			try {
				await trial(edits);
			} catch (err) {
				signal?.throwIfAborted();
				if (edits.length === 1) throw err;
				const counts = steps.map((s) =>
					s.choice && s.normal && s.other && s.alternative ? 2 : 1,
				);
				const valid = [];
				for (const edit of edits) {
					signal?.throwIfAborted();
					try {
						await compile(patch(program, [...valid, edit]), counts);
						valid.push(edit);
					} catch {}
				}
				if (!valid.length) throw err;
				let applied = 0;
				// A syntactically valid change can still harm contact or text layout.
				// Keep the browser work bounded, even for adversarial output.
				let budget = 5;
				const salvage = async (batch, failed = false) => {
					if (!batch.length || !budget) return;
					signal?.throwIfAborted();
					if (!failed) {
						budget--;
						try {
							await trial(batch);
							applied += batch.length;
							return;
						} catch {
							signal?.throwIfAborted();
						}
					}
					if (batch.length === 1) return;
					const mid = Math.ceil(batch.length / 2);
					await salvage(batch.slice(0, mid));
					await salvage(batch.slice(mid));
				};
				await salvage(valid, valid.length === edits.length);
				if (!applied) throw err;
				feedback =
					"Only " +
					applied +
					" of " +
					edits.length +
					" edits applied. Recheck remaining defects using the current code.";
				notes.push(feedback);
			}
		} catch (err) {
			signal?.throwIfAborted();
			feedback =
				"Revision rejected. Use smaller independent replacements against current program. " +
				String(err.message)
					.split("\n")[0]
					.replace(/[A-Za-z]:[\\/].*/, "")
					.slice(0, 120);
			notes.push(feedback);
		}
	}
	return {
		summary: plan.summary,
		journey,
		html: current.html,
		review: { passes, changes, notes },
	};
}
