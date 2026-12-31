import type { Run } from "./index";
export type Station = {
	name: string;
	indices?: number[];
	key?: string;
	kind: string;
	detail: string;
	links: number[];
	tags: string[];
};
export type Project = {
	name: string;
	nodes: Station[];
	limited: boolean;
	files: number;
	provider?: string;
};
export function recorded(run: Run, focus = ""): Project {
	const nodes: Station[] = [];
	const byOp = new Map<string, number>();
	const keys = new Map<string, number>();
	for (const [index, o] of run.ops.entries()) {
		const key =
			o.station +
			(o.role === "api"
				? "/" + o.label
				: o.role === "cache"
					? "/" + o.label
					: "");
		if (!keys.has(key)) {
			keys.set(key, nodes.length);
			nodes.push({
				key,
				indices: [],
				name: o.label === "Operation" ? o.service : o.label,
				kind: o.role === "database" ? "store" : o.role,
				detail:
					o.service + " · " + o.role + (o.missing ? " · unknown parent" : ""),
				links: [],
				tags: [o.service, o.label],
			});
		}
		const slot = keys.get(key)!;
		nodes[slot].indices!.push(index);
		byOp.set(o.spanId, slot);
	}
	const selected = byOp.get(focus);
	if (nodes.length > 12) {
		if (selected !== undefined && selected >= 12) nodes[11] = nodes[selected];
		nodes.length = 12;
		byOp.clear();
		nodes.forEach((node, i) =>
			node.indices!.forEach((j) => byOp.set(run.ops[j].spanId, i)),
		);
	}
	for (const o of run.ops) {
		const parent = byOp.get(o.parentId ?? ""),
			child = byOp.get(o.spanId);
		if (
			parent !== undefined &&
			child !== undefined &&
			parent !== child &&
			!nodes[parent].links.includes(child)
		)
			nodes[parent].links.push(child);
	}
	for (const n of nodes)
		if (n.indices!.length > 1) n.name += " ×" + n.indices!.length;
	return {
		nodes,
		name: run.root.service,
		limited: byOp.size < run.ops.length,
		files: 0,
	};
}
export function words(text: string) {
	return (
		text
			.toLowerCase()
			.match(/[a-z0-9_-]{3,}/g)
			?.filter(
				(w) =>
					![
						"the",
						"does",
						"how",
						"what",
						"show",
						"works",
						"work",
						"system",
						"please",
						"project",
						"request",
						"flow",
						"for",
						"this",
						"from",
						"where",
						"journey",
						"happens",
						"explain",
						"through",
						"with",
					].includes(w),
			)
			.map((x) => x.replace(/s$/, "")) ?? []
	);
}
export function match(text: string, query: string) {
	const tokens = words(query);
	return tokens.reduce(
		(sum, w) => sum + (text.toLowerCase().includes(w) ? 1 : 0),
		0,
	);
}
export function tour(project: Project, focus = -1) {
	const nodes = project.nodes,
		order: number[] = [],
		seen = new Set<number>();
	function walk(i: number) {
		if (seen.has(i) || order.length >= 12) return;
		seen.add(i);
		order.push(i);
		for (const j of nodes[i].links) walk(j);
	}
	if (focus >= 0 && nodes[focus]) {
		const chain = [focus];
		while (chain.length < 5) {
			const parent = nodes.findIndex(
				(n, i) => !chain.includes(i) && n.links.includes(chain[0]),
			);
			if (parent < 0) break;
			chain.unshift(parent);
		}
		for (const i of chain.slice(0, -1)) {
			seen.add(i);
			order.push(i);
		}
		walk(focus);
	} else {
		const incoming = new Set(nodes.flatMap((n) => n.links));
		const roots = nodes
			.map((n, i) => ({
				i,
				score: (n.kind === "api" ? 100 : 0) + n.links.length,
			}))
			.filter((x) => !incoming.has(x.i));
		for (const root of roots.sort((a, b) => b.score - a.score)) walk(root.i);
		nodes.forEach((_, i) => walk(i));
	}
	return {
		...project,
		limited: project.limited || order.length < nodes.length,
		nodes: order.map((i) => ({
			...nodes[i],
			links: nodes[i].links.map((j) => order.indexOf(j)).filter((j) => j >= 0),
		})),
	};
}
