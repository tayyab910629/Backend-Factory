import { readFileSync } from "node:fs";
import { proof } from "./program.mjs";
const instructions = readFileSync(
	new URL("../references/agent.md", import.meta.url),
	"utf8",
);
const [, planning, draw, review] = instructions.split(
	/^## (?:Plan|Draw|Review)\r?$/m,
);
const str = { type: "string" },
	integer = { type: "integer" };
const object = (properties) => ({
	type: "object",
	additionalProperties: false,
	properties,
	required: Object.keys(properties),
});
const list = (items, maxItems) => ({ type: "array", items, maxItems });
const json = (s) => JSON.parse(s.trim().replace(/^```(json)?\s*|```$/gi, ""));
export function patch(program, edits) {
	const lines = program.split("\n");
	let limit = lines.length + 1;
	for (const { from, to, code } of [...edits].sort((a, b) => b.from - a.from)) {
		if (
			!Number.isInteger(from) ||
			!Number.isInteger(to) ||
			from < 1 ||
			to < from ||
			to >= limit ||
			typeof code !== "string"
		)
			throw Error("Invalid review range");
		lines.splice(from - 1, to - from + 1, code);
		limit = from;
	}
	return lines.join("\n");
}
export async function runAgent({
	rows,
	query,
	provider,
	model,
	generate,
	progress = () => {},
	signal,
}) {
	const planSchema = object({
		summary: str,
		steps: list(
			object({
				source: { type: "string", enum: rows.map((r) => r.id) },
				title: str,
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
	const render = async (code) => proof(code, plan, journey, signal);
	let program,
		first,
		reason = "";
	for (let attempt = 0; attempt < 2; attempt++) {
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
		edits: list(object({ from: integer, to: integer, code: str }), 32),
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
			contacts: records.flatMap((r) => r.contacts),
			warnings: [
				...issues,
				...issuesFromBrowser,
				...records.flatMap((r) => r.warnings.map((w) => r.step + " · " + w)),
			],
		};
	};
	passes.push(record(first));
	let current = first,
		notes = [],
		changes = 0;
	for (let pass = 0; pass < 2; pass++) {
		if (pass && (!passes.at(-1).warnings.length || changes === 0)) break;
		progress(
			"Visually reviewing " + current.frames.length + " rendered sequences…",
		);
		const response = await generate(
			review,
			JSON.stringify({
				steps: brief,
				measurements: passes.at(-1),
				lines: program.split("\n").map((s, i) => i + 1 + " " + s),
			}),
			reviewSchema,
			true,
			current.frames,
		);
		try {
			const { critique, edits } = json(response);
			notes.push(critique);
			if (!edits.length) break;
			progress(
				"Applying " + edits.length + " edits and rendering all variants again…",
			);
			const updated = patch(program, edits);
			const next = await render(updated);
			const check = record(next);
			if (
				check.warnings.length > passes.at(-1).warnings.length ||
				check.contacts.length < passes.at(-1).contacts.length ||
				check.contacts.filter((c) => c.miss > 1).length >
					passes.at(-1).contacts.filter((c) => c.miss > 1).length
			) {
				notes.push("Rejected a revision that regressed measured checks.");
				break;
			}
			changes += edits.length;
			program = updated;
			current = next;
			passes.push(check);
		} catch {
			signal?.throwIfAborted();
			notes.push(
				"A proposed revision could not be rendered. The last working version was retained.",
			);
			break;
		}
	}
	return {
		summary: plan.summary,
		journey,
		html: current.html,
		review: { passes, changes, notes },
	};
}
