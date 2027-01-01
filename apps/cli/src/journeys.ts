import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { z } from "zod";
import type { Journey } from "../../../packages/core/src/map";

const step = z.strictObject({
	name: z.string().min(1).max(22),
	detail: z.string().min(1).max(300),
	kind: z.enum([
		"api",
		"gate",
		"archive",
		"scale",
		"lock",
		"switch",
		"store",
		"gateway",
		"stamp",
		"return",
	]),
	file: z
		.string()
		.max(240)
		.regex(/^[a-zA-Z0-9_./-]+\.[cm]?[jt]sx?$/),
	method: z.string().min(1).max(120),
	left: z.boolean().optional(),
	badge: z.string().max(12).optional(),
	anchor: z.string().min(4).max(180),
});
const schema = z
	.array(
		z.strictObject({
			title: z.string().min(1).max(60),
			terms: z.array(z.string().min(2).max(60)).min(1).max(20),
			steps: z.array(step).min(2).max(12),
		}),
	)
	.min(1)
	.max(20);

// Only send the guide and resolved locations. Never send method bodies or search anchors.
export function journeys(config: string, root = process.cwd()): Journey[] {
	if (!fs.statSync(config).isFile() || fs.statSync(config).size > 256000)
		throw Error("Expected a local journey JSON file under 256 KB");
	const definitions = schema.parse(JSON.parse(fs.readFileSync(config, "utf8")));
	const base = fs.realpathSync(root);
	const sources = new Map<string, ts.SourceFile>();
	let bytes = 0;
	return definitions.map(({ title, terms, steps }) => ({
		title,
		terms,
		nodes: steps.map(({ file, method, anchor, left, badge, ...rest }, i) => {
			let source = sources.get(file);
			if (!source) {
				const full = fs.realpathSync(path.resolve(base, file));
				const stat = fs.statSync(full);
				if (
					!full.startsWith(base + path.sep) ||
					file.split("/").some((s) => s.startsWith(".")) ||
					!stat.isFile() ||
					stat.size > 2000000 ||
					(bytes += stat.size) > 12000000
				)
					throw Error("Invalid journey source file");
				source = ts.createSourceFile(
					file,
					fs.readFileSync(full, "utf8"),
					ts.ScriptTarget.Latest,
					true,
				);
				sources.set(file, source);
			}
			const matches: number[] = [];
			function visit(n: ts.Node) {
				if (
					(ts.isMethodDeclaration(n) || ts.isFunctionDeclaration(n)) &&
					n.name?.getText() === method &&
					n.body
				) {
					const body = n.body.getText();
					const at = body.indexOf(anchor);
					if (at >= 0 && at === body.lastIndexOf(anchor))
						matches.push(n.body.getStart() + at);
				}
				ts.forEachChild(n, visit);
			}
			visit(source);
			if (matches.length !== 1)
				throw Error(
					"Journey needs review at " +
						file +
						" · " +
						method +
						" (missing or ambiguous source reference)",
				);
			const line = source.getLineAndCharacterOfPosition(matches[0]).line + 1;
			return {
				...rest,
				file,
				method,
				line,
				links: i + 1 < steps.length ? [i + 1] : [],
				tags: [left ? "left" : "right", badge ?? ""],
			};
		}),
	}));
}
