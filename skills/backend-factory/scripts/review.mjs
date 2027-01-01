import { author } from "./render.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Inspect geometry independently of text, paint, IDs and SVG metadata.
export function review(guide) {
	const headings = new Map(),
		environments = [];
	const issues = [],
		seen = new Set();
	let count = 0,
		experiments = 0,
		animatedGroups = 0;
	for (const ch of guide.chapters) {
		let previous;
		for (const step of ch.steps) {
			count++;
			const flag = (msg) =>
				issues.push(ch.title + " / " + step.title + " — " + msg);
			if (!step.image) {
				flag("Missing artwork");
				continue;
			}
			const art = Buffer.from(step.image.split(",")[1], "base64").toString();
			if (art.includes('<metadata id="experiment">')) experiments++;
			if (art.includes('<metadata id="cinema">')) {
				const scenes = JSON.parse(
					Buffer.from(
						art.match(/<metadata id="cinema">([^<]+)/)[1],
						"base64",
					).toString(),
				);
				const heading = (scenes[0]?.heading || scenes[0]?.display?.title)
					?.trim()
					.toLowerCase();
				const shape = new Set(
					scenes[0].objects.map((o) =>
						[
							o.kind,
							...o.at.map((n) => Math.round(n / 18)),
							...o.size.map((n) => Math.round(n / 10)),
						].join(","),
					),
				);
				if (shape.size >= 8) {
					for (const prev of environments) {
						const overlap = [...shape].filter((x) => prev.shape.has(x)).length;
						if (overlap / Math.max(shape.size, prev.shape.size) > 0.65) {
							flag(
								"Layout repeats " +
									prev.title +
									". Rebuild the set around a different focal object and viewpoint.",
							);
							break;
						}
					}
					environments.push({ shape, title: step.title });
				}
				if (heading) headings.set(heading, (headings.get(heading) ?? 0) + 1);
				for (const scene of scenes)
					animatedGroups +=
						scene.objects.filter((o) => o.move).length + (scene.actor ? 4 : 0);
				seen.add(JSON.stringify(scenes[0]));
				continue;
			}
			animatedGroups += (art.match(/@keyframes\s/g) || []).length;
			const body = art.replace(
				/<(defs|text|title|style)\b[^>]*>[\s\S]*?<\/\1>/gi,
				"",
			);
			const shapes =
				body.match(
					/<(?:path|rect|ellipse|circle|polygon|polyline|line|use)\b[^>]*>/gi,
				) || [];
			const geometry = shapes
				.map((s) =>
					s.replace(/\s(?:id|stroke|fill|opacity|class|style)="[^"]*"/g, ""),
				)
				.join("");
			if (shapes.length < 24)
				flag(
					"Sparse drawing. Check silhouette, joints, edges and contact surfaces.",
				);
			if (
				!/<animate(?:Motion|Transform)\b|@keyframes\s|<animate\b[^>]*attributeName="(?:x|y|cx|cy|d|width|height|r)"/i.test(
					art,
				)
			)
				flag("No object motion detected");
			if (previous === geometry)
				flag(
					"Repeated geometry. Show the state change in the parts themselves.",
				);
			previous = geometry;
			seen.add(geometry);
		}
	}
	if (seen.size < Math.ceil(count * 0.65))
		issues.push(
			"Most steps reuse a small set of drawings. Revisit the storyboard.",
		);
	for (const [heading, amount] of headings)
		if (amount >= 3 && amount > count / 2)
			issues.push(
				"The display heading '" +
					heading +
					"' repeats in " +
					amount +
					" steps. Give each a unique, descriptive heading derived from its step.",
			);
	const suggestions = [];
	if (experiments < guide.chapters.length)
		suggestions.push(
			"Check for meaningful alternatives a reader can try in each chapter.",
		);
	if (animatedGroups < count * 2)
		suggestions.push(
			"Inspect the timing of the cause and the visible reaction. Consider a second moving part.",
		);
	return {
		steps: count,
		distinctDrawings: seen.size,
		experiments,
		animatedGroups,
		issues,
		suggestions,
	};
}
if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	const report = review(author(process.argv[2]));
	console.log(JSON.stringify(report, null, 2));
	if (report.issues.length) process.exitCode = 1;
}
