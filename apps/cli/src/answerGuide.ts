import path from "node:path";
import { readFileSync } from "node:fs";
import type { Journey } from "../../../packages/core/src/map";
const base = path.resolve(
	__dirname,
	path.extname(__filename) === ".ts"
		? "../../../skills/backend-factory"
		: "../../../../skills/backend-factory",
);
const section = readFileSync(path.join(base, "SKILL.md"), "utf8")
	.split("## Built-in storyboard mode")[1]
	?.split("## Build the guide")[0];
if (!section?.trim())
	throw Error("Missing BackendFactory storyboard instructions");
export const subjects = [
	"person",
	"phone",
	"terminal",
	"ledger",
	"vault",
	"parcel",
	"printer",
	"lock",
	"archive",
	"laptop",
	"mailbox",
] as const;
export const settings = [
	"pitch",
	"office",
	"counter",
	"warehouse",
	"studio",
	"garden",
] as const;
export const items = [
	"card",
	"coins",
	"receipt",
	"ticket",
	"letter",
	"key",
	"package",
	"phone",
	"ball",
	"folder",
] as const;
export const motions = [
	"present",
	"deliver",
	"issue",
	"reject",
	"collect",
] as const;
export const direction =
	section +
	"Use the permitted object vocabulary supplied with the request. Pitch is a sports field. Studio is a tight close-up. Keep the environment coherent across related steps.";
type Scene = {
	setting: (typeof settings)[number];
	subject: (typeof subjects)[number];
	item: (typeof items)[number];
	motion: (typeof motions)[number];
	inscription: string;
};
export function answerGuide(
	journey: Journey,
	summary: string,
	scenes: Scene[],
	limited: boolean,
	rows: {
		file: string;
		line: number;
		method: string;
		calls: string[];
		writes?: string[];
	}[],
) {
	const { illustrate } = require(path.join(base, "scripts/storyboard.mjs"));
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
		const art = illustrate(scenes[i], node.name, i, {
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
