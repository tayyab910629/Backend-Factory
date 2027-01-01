import type { Project, Journey } from "./map";
const profiles = {
	Sports: [
		"player",
		"league",
		"fixture",
		"squad",
		"tournament",
		"referee",
		"rugby",
		"football",
		"athlete",
		"standings",
		"sports",
		"scoring",
		"team",
	],
	Commerce: [
		"cart",
		"product",
		"catalog",
		"inventory",
		"order",
		"shop",
		"storefront",
		"shipping",
		"basket",
		"sku",
		"commerce",
	],
	Finance: [
		"bank",
		"ledger",
		"billing",
		"invoice",
		"expense",
		"transfer",
		"transaction",
		"payment",
		"accounting",
		"wallet",
		"finance",
	],
	Messaging: [
		"chat",
		"conversation",
		"inbox",
		"message",
		"channel",
		"thread",
		"messaging",
		"mailbox",
	],
	Learning: [
		"course",
		"classroom",
		"lesson",
		"quiz",
		"student",
		"teacher",
		"assignment",
		"syllabus",
		"learning",
	],
	Software: [],
};
export type Theme = keyof typeof profiles;
export const readable = (s: string) =>
	s
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/[._/-]+/g, " ")
		.trim();
export function outline(project: Project) {
	const files = project.nodes.map((n) => ({
		n,
		words: new Set(
			readable(
				[n.name, ...n.tags, ...(n.methods ?? []).map((m) => m.name)].join(" "),
			)
				.toLowerCase()
				.split(/\s+/)
				.map((s) => s.replace(/s$/, "")),
		),
	}));
	const hits = (word: string) =>
		files.filter((f) => f.words.has(word.replace(/s$/, "")));
	const ranked = (Object.keys(profiles) as Theme[])
		.map((theme) => {
			const features = profiles[theme]
				.map((word) => ({ word, matches: hits(word) }))
				.filter((f) => f.matches.length);
			return {
				theme,
				features,
				score: features.reduce(
					(v, f) => v + 1 + Math.min(f.matches.length, 8) / 8,
					0,
				),
			};
		})
		.sort((a, b) => b.score - a.score);
	const { theme, features } = ranked[0].score ? ranked[0] : ranked.at(-1)!;
	const nodes: Journey["nodes"] = [];
	const used = new Set<string>();
	function add(n: Project["nodes"][number], word = "") {
		const methods = (n.methods ?? []).filter(
			(m) => !word || readable(m.name).toLowerCase().includes(word),
		);
		const m = methods.find((m) => m.endpoint) || methods[0];
		const route = n.tags.find(
			(t) => /^[A-Z]+ \//.test(t) && t.toLowerCase().includes(word),
		);
		const name = m?.name || route || n.name.split("/").pop()!;
		const title = readable(name).replace(/^./, (c) => c.toUpperCase());
		if (!title || used.has(title) || nodes.length >= 5) return;
		used.add(title);
		const file = n.detail.split(" · ")[0];
		const calls = m?.calls
			.slice(0, 2)
			.map((c) => c.name.replace(/^this\./, ""))
			.join(" and ");
		const imports = n.links
			.slice(0, 2)
			.map((i) => project.nodes[i].name.split("/").pop())
			.join(" and ");
		const detail = calls
			? "The " +
				(m?.endpoint ? "endpoint" : "function") +
				" references " +
				calls +
				"."
			: imports
				? "This module imports " + imports + "."
				: route
					? "The scan found " + route + " in " + file.split("/").pop() + "."
					: "Found in " + file + ".";
		nodes.push({
			...n,
			name: title,
			method: m?.name || route || "",
			line: m?.line || 0,
			file,
			detail,
			links: [],
		});
	}
	if (theme === "Sports") {
		const subjects = [
			[
				"squad",
				"Meet the squad",
				"The squad endpoint brings the players on a team into view.",
			],
			[
				"myFixtures",
				"Find a fixture",
				"The fixtures endpoint lists matches for the signed-in user.",
			],
			[
				"startPayment",
				"Player payments",
				"A player can start checkout for a fixture. Explore the payment routes below.",
			],
			[
				"matchReports",
				"Match reports",
				"The reports endpoint handles match reports.",
			],
			[
				"leagueRankings",
				"League rankings",
				"The rankings endpoint exposes the league standings.",
			],
		];
		for (const [method, name, detail] of subjects) {
			const found = project.nodes.find((n) =>
				n.methods?.some((m) => m.endpoint && m.name === method),
			);
			if (!found) continue;
			const m = found.methods!.find((m) => m.endpoint && m.name === method)!;
			nodes.push({
				...found,
				name,
				detail,
				method,
				line: m.line,
				file: found.detail.split(" · ")[0],
				links: [],
			});
		}
	}
	for (const { word, matches } of features) {
		const score = (f: (typeof files)[number]) =>
			Math.max(
				0,
				...(f.n.methods ?? []).map((m) =>
					m.name.toLowerCase().includes(word)
						? (m.endpoint ? 10 : 2) + (m.calls.length ? 2 : 0)
						: 0,
				),
			) + (f.n.kind === "api" ? 1 : 0);
		add(matches.sort((a, b) => score(b) - score(a))[0].n, word);
	}
	for (const { n } of files) if (n.kind === "api" && nodes.length < 4) add(n);
	for (const { n } of files) if (nodes.length < 3) add(n);
	return {
		theme,
		nodes,
		limited: project.limited || nodes.length < project.nodes.length,
	};
}
