import { type Journey, type Project, type Station, words } from "./map";
import type { Run } from "./index";
import { failed } from "./playback";

const label = (s: string) =>
	/^[A-Z]+ \//.test(s)
		? s
		: s
				.split("/")
				.pop()!
				.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
				.replace(/[-_.]+/g, " ")
				.replace(/^./, (v) => v.toUpperCase());
const tokens = (s: string) =>
	words(s.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " "));
const errors =
	/\b(bugs?|issues?|errors?|exceptions?|crash(?:ed|es)?|fail(?:ed|ing|s|ures?)?|broken|wrong|problems?|faults?)\b/gi;
export function searchRuns(runs: Run[], q: string) {
	const fault = !!q.match(errors);
	const terms = tokens(
		q
			.replace(errors, " ")
			.replace(
				/\b(all|latest|recent|last|anywhere|went|requests?|traces?|recorded|detected|during|backend)\b/gi,
				" ",
			),
	);
	const hit = runs.find((r) => {
		const info = r.ops
			.map((o) => [o.service, o.label, o.role, o.httpStatus].join(" "))
			.join(" ")
			.toLowerCase();
		return (
			(fault ? r.ops.some(failed) : terms.length > 0) &&
			terms.every((t) => info.includes(t))
		);
	});
	return { fault, hit };
}
function machine(name: string) {
	if (/auth|token|lock|permission|consent/i.test(name)) return "lock";
	if (/checkout|intent/i.test(name)) return "gateway";
	if (/check|valid|parse|assert|limit|guard/i.test(name)) return "gate";
	if (/load|read|get|fetch|find|list|cache/i.test(name)) return "archive";
	if (/save|create|update|insert|delete|write|store|database/i.test(name))
		return "store";
	if (/send|client|stripe|external|publish|queue/i.test(name)) return "gateway";
	if (/return|response|result/i.test(name)) return "return";
	return "stamp";
}
export function sourceAnswer(
	project: Project,
	q: string,
	index = -1,
): Journey | undefined {
	const terms = tokens(q);
	const rank = (s: string) => {
		const set = new Set(tokens(s));
		return terms.filter((t) => set.has(t)).length;
	};
	const choices = project.nodes
		.flatMap((n, i) => {
			if (index >= 0 && index !== i) return [];
			const pathScore = rank(n.name),
				routeScore = rank(n.tags.join(" "));
			const score =
				Math.max(pathScore, routeScore) * 10 +
				routeScore * 3 +
				rank(label(n.name)) * 2;
			const methods = (n.methods ?? [])
				.map((m) => ({
					m,
					score:
						rank(m.name) * 8 +
						rank(n.name + " " + label(m.name)) * 10 +
						(m.endpoint ? 4 : 0) +
						(/^(start|begin|create)/.test(m.name) ? 1 : 0),
				}))
				.sort((a, b) => b.score - a.score);
			const best = methods[0];
			const method =
				best &&
				(rank(best.m.name) ||
					(best.m.endpoint && pathScore && !best.m.name.includes("/")))
					? best.m
					: undefined;
			return [
				{
					i,
					method,
					score:
						Math.max(score, method ? best.score : 0) +
						(score || method
							? (n.kind === "api" ? 3 : 0) + rank(label(n.name))
							: 0),
				},
			];
		})
		.sort((a, b) => b.score - a.score);
	const top = choices[0];
	if (!top || (!top.score && index < 0)) return;
	const root = project.nodes[top.i],
		nodes: Journey["nodes"] = [];
	function push(
		n: Station,
		name: string,
		kind: string,
		detail: string,
		line = 0,
		method = "",
	) {
		if (nodes.length >= 12) return;
		const i = nodes.length;
		if (i) nodes[i - 1].links.push(i);
		nodes.push({
			name,
			kind,
			detail,
			line,
			method,
			file: n.detail.split(" · ")[0],
			tags: [],
			links: [],
		});
	}
	if (top.method) {
		const m = top.method;
		push(
			root,
			label(m.name),
			m.endpoint ? "api" : machine(m.name),
			m.calls.length === 1
				? "This " +
						(m.endpoint ? "endpoint" : "function") +
						" calls " +
						label(m.calls[0].name.split(".").pop()!).toLowerCase() +
						". Follow the parcel to see that call."
				: m.calls.length
					? "Follow selected calls from this function. Conditions can skip steps."
					: "No direct calls were indexed for this function.",
			m.line,
			m.name,
		);
		const visited = new Set([m.name]);
		function expand(fn: typeof m, depth: number) {
			for (const call of fn.calls) {
				if (nodes.length >= 12) return;
				const name = call.name.split(".").pop()!;
				if (
					/^(readHeader|ok|log|warn|debug|info)$/.test(name) ||
					(/error/i.test(name) && !rank(name))
				)
					continue;
				const local =
					call.name === "this." + name
						? root.methods?.find((f) => f.name === name)
						: undefined;
				const owner = call.name.replace(/^this\./, "").split(".");
				const action =
					owner.length > 1 &&
					/^(consume|create|load|save|send|run|get|set|update|delete|check|validate|safeParse)$/.test(
						name,
					)
						? label(owner[0]) + " · " + label(name)
						: label(name);
				push(
					root,
					(call.branch ? call.branch + " · " : "") + action,
					machine(call.name),
					(call.branch === "Error handler"
						? "Only if the protected block throws. "
						: call.branch
							? "This depends on a condition. "
							: "") +
						label(fn.name) +
						" calls " +
						label(name).toLowerCase() +
						(owner.length > 1 ? " on " + label(owner[0]).toLowerCase() : "") +
						"." +
						(local ? " Defined in this file at line " + local.line + "." : ""),
					call.line,
					call.name,
				);
				if (
					local &&
					depth === 0 &&
					!visited.has(name) &&
					fn.calls.length === 1
				) {
					visited.add(name);
					expand(local, depth + 1);
				}
			}
		}
		expand(m, 0);
	} else {
		// Follow a single connected path. Sibling imports are never treated as sequential calls.
		const path = [top.i];
		for (let k = 0; k < 3 && project.nodes[path[0]].kind !== "api"; k++) {
			const parent = project.nodes.findIndex(
				(n, i) => !path.includes(i) && n.links.includes(path[0]),
			);
			if (parent < 0) break;
			path.unshift(parent);
		}
		while (path.length < 9) {
			const next = project.nodes[path.at(-1)!].links
				.filter((j) => !path.includes(j))
				.sort(
					(a, b) => rank(project.nodes[b].name) - rank(project.nodes[a].name),
				)[0];
			if (next === undefined) break;
			path.push(next);
		}
		for (const [k, i] of path.entries()) {
			const n = project.nodes[i],
				name = label(n.name);
			const kind =
				(
					{
						api: "api",
						cache: "archive",
						store: "store",
						external: "gateway",
						queue: "gateway",
					} as Record<string, string>
				)[n.kind] || machine(name);
			push(
				n,
				name,
				kind,
				(k
					? label(project.nodes[path[k - 1]].name) + " imports " + name + "."
					: "Start in " + name + ".") +
					(n.tags.length ? " Found " + n.tags.join(", ") + "." : "") +
					" This shows a source dependency only.",
			);
		}
	}
	return {
		title: top.method ? label(top.method.name) : label(root.name),
		terms,
		nodes,
		inferred: true,
	};
}
export function suggestions(p: Project) {
	const picks = new Set<string>();
	for (const n of p.nodes) {
		const endpoint = n.methods?.find((m) => m.endpoint);
		const route = n.tags.find((t) => /^[A-Z]+ \//.test(t));
		if (route || endpoint) picks.add(route || label(endpoint!.name));
		if (picks.size === 3) break;
	}
	for (const n of p.nodes) {
		if (picks.size === 3) break;
		if (n.links.length) picks.add(label(n.name));
	}
	return [...picks];
}
