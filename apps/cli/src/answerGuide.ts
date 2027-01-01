import path from "node:path";
import { readFileSync } from "node:fs";
import type { Journey } from "../../../packages/core/src/map";
const base = path.resolve(
	__dirname,
	path.extname(__filename) === ".ts"
		? "../../../skills/backend-factory"
		: "../../../../skills/backend-factory",
);
export function agentRuntime() {
	return require(path.join(base, "scripts/agent.mjs"));
}
const section = readFileSync(path.join(base, "SKILL.md"), "utf8")
	.split("## Built-in storyboard mode")[1]
	?.split("## Build the guide")[0];
if (!section?.trim())
	throw Error("Missing BackendFactory storyboard instructions");
export const [direction, illustration] = section.split(
	"## Illustrated motion mode",
);
export const [staging, vectorDirection] = illustration.split(
	"### Vector direction",
);
export function checkVector(value: unknown) {
	return require(path.join(base, "scripts/vector.mjs")).validate(value);
}
export function checkDrawing(script: string) {
	require(path.join(base, "scripts/drawing.mjs")).parse(script);
}
export function answerGuide(
	journey: Journey,
	summary: string,
	scenes: string[],
	limited: boolean,
	rows: {
		file: string;
		line: number;
		method: string;
		calls: string[];
		writes?: string[];
	}[],
) {
	const { illustrate } = require(path.join(base, "scripts/drawing.mjs"));
	const { buildGuide } = require(path.join(base, "scripts/render.mjs"));
	const { review } = require(path.join(base, "scripts/review.mjs"));
	const steps = journey.nodes.map((node, i) => {
		const ref = rows.find(
			(r) =>
				r.file === node.file &&
				r.line === node.line &&
				r.method === node.method,
		)!;
		const facts = ref.writes?.length
			? "Fields in this method · " + ref.writes.slice(0, 4).join(" · ")
			: ref.calls.length
				? "Calls found · " + ref.calls.slice(0, 4).join(" · ")
				: node.method;
		const draw = scenes[i].startsWith("{")
			? require(path.join(base, "scripts/vector.mjs")).illustrate
			: illustrate;
		const art = draw(scenes[i], node.name, i, {
			...ref,
			evidence: facts.slice(0, 235),
		});
		return {
			title: node.name,
			detail: node.detail,
			file: node.file,
			line: node.line,
			image: "data:image/svg+xml;base64," + Buffer.from(art).toString("base64"),
		};
	});
	const doc = {
		project: journey.title,
		summary,
		chapters: [
			{
				title: "Inside the feature",
				summary:
					journey.ai +
					" · Inferred from " +
					(limited ? "a partial scan" : "scanned methods") +
					". Illustrative scenes. Branches can be separate events. Check each source reference.",
				steps,
			},
		],
	};
	const report = review(doc);
	if (
		report.issues.some((s: string) =>
			/Missing artwork|No object motion/.test(s),
		)
	)
		throw Error("Incomplete storyboard");
	return buildGuide(doc).get("index.html") as string;
}
