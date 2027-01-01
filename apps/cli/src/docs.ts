import path from "node:path";
import { discover } from "./discover";
import {
	sourceAnswer,
	suggestions,
} from "../../../packages/core/src/questions";
import { paymentStories } from "../../../packages/core/src/payments";
import { findJourney, type Journey } from "../../../packages/core/src/map";
import { outline } from "../../../packages/core/src/story";
type Chapter = {
	title: string;
	summary: string;
	steps: { file: string; line: number; title: string; detail: string }[];
};
type Guide = { project: string; summary: string; chapters: Chapter[] };
const kit = require(
	path.resolve(
		__dirname,
		"../../../../skills/backend-factory/scripts/render.mjs",
	),
) as {
	author: (file: string) => Guide;
	render: (guide: Guide, out: string) => string;
};
export function documentation(opts: {
	out: string;
	ask?: string;
	story?: string;
}) {
	if (opts.story) {
		if (opts.ask) throw Error("Choose a question or an authored guide.");
		return kit.render(kit.author(opts.story), opts.out);
	}
	const project = discover();
	const intro = outline(project);
	const payments = paymentStories(project);
	const chapters: Chapter[] = [];
	function add(title: string, summary: string, nodes: Journey["nodes"]) {
		if (!nodes.length || chapters.some((c) => c.title === title)) return;
		chapters.push({
			title,
			summary,
			steps: nodes.map((n) => ({
				title: n.name,
				detail: n.detail,
				file: n.file,
				line: n.line,
			})),
		});
	}
	if (!opts.ask) {
		add(
			"Where should I start?",
			"A selection of entry points and features found in this checkout. These are independent starting points.",
			intro.nodes,
		);
		for (const p of payments)
			add(
				p.title,
				"Follow one possible contribution payment path and inspect the decisions that control it.",
				p.nodes,
			);
	}
	const questions = opts.ask
		? [opts.ask]
		: [
				...suggestions(project),
				...project.nodes.flatMap((n) => [
					...n.tags.filter((t) => /^[A-Z]+ \//.test(t)),
					...(n.methods ?? []).filter((m) => m.endpoint).map((m) => m.name),
				]),
			];
	for (const q of new Set(questions)) {
		if (chapters.length >= 9) break;
		const result = findJourney(payments, q) ?? sourceAnswer(project, q);
		if (!result) continue;
		add(
			opts.ask || result.title,
			result.automatic
				? result.title + " · A possible path across the matching source files."
				: result.nodes[0].line
					? "Follow selected calls in " +
						result.title +
						". Conditional steps can be skipped at runtime."
					: "This path follows module imports. An import does not establish that a call ran.",
			result.nodes,
		);
	}
	return kit.render(
		{
			project: project.name,
			summary:
				"Explore " +
				project.files +
				" scanned JavaScript and TypeScript files. Select a step to see its source reference." +
				(project.limited
					? " Some files were skipped or the scanner reached its limit."
					: ""),
			chapters,
		},
		opts.out,
	);
}
