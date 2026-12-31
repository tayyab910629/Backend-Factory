import { type Operation, ms } from "../../contracts/src";
export function assemble(
	input: Operation[],
	quiet = 750,
	age = 5000,
	truncated = false,
) {
	const index = new Map(input.map((o) => [o.spanId, o]));
	const sorted = [...index.values()].sort(
		(a, b) => ms(a.startNs, b.startNs) || a.spanId.localeCompare(b.spanId),
	);
	const roots = sorted.filter((x) => !x.parentId),
		root = roots.length === 1 ? roots[0] : undefined;
	const base = root?.startNs ?? sorted[0].startNs;
	const precision: string[] = [];
	const gaps = new Set<string>();
	if (!roots.length && age >= 5000) gaps.add("Missing root");
	if (roots.length > 1) gaps.add("Multiple roots");
	if (truncated) gaps.add("Truncated");
	const ops = sorted.map((o) => {
		const seen = new Set([o.spanId]);
		let p = o,
			depth = 0;
		while (p.parentId) {
			if (seen.has(p.parentId)) {
				gaps.add("Cycle");
				break;
			}
			seen.add(p.parentId);
			const parent = index.get(p.parentId);
			if (!parent) {
				if (age >= 5000 || roots.length) gaps.add("Unknown parent");
				break;
			}
			depth++;
			p = parent;
		}
		const parent = o.parentId ? index.get(o.parentId) : undefined;
		const a = ms(o.startNs, base),
			b = ms(o.endNs, base);
		if (parent) {
			const offset = Math.max(
				ms(parent.startNs, o.startNs),
				ms(o.endNs, parent.endNs),
			);
			if (offset > 0 && offset <= 0.1)
				precision.push(o.spanId + " · parent boundary +" + offset + " ms");
			else if (offset > 0.1) gaps.add("Clock or interval mismatch");
		}
		if (root && (a < -0.1 || ms(o.endNs, root.endNs) > 0.1))
			gaps.add("Clock or interval mismatch");
		return {
			...o,
			a,
			b,
			depth,
			station: o.service + "/" + o.role,
			parent: parent?.service + "/" + parent?.role,
			paired: parent?.kind === "CLIENT" && o.kind === "SERVER",
			missing: Boolean(o.parentId && !parent),
		};
	});
	const end = Math.max(...ops.map((o) => o.b));
	const duration = root ? ms(root.endNs, base) : end;
	const db = ops.filter((o) => o.role === "database");
	const wrappers = new Set<string>();
	for (const child of db) {
		let cursor = child.parentId;
		for (let i = 0; cursor && i < ops.length; i++) {
			const ancestor = index.get(cursor);
			if (
				!ancestor ||
				ancestor.service !== child.service ||
				ancestor.spanId === child.spanId
			)
				break;
			if (
				ancestor.role === "database" &&
				ancestor.scope !== "pg" &&
				(!ancestor.system || !child.system || child.system === ancestor.system)
			)
				wrappers.add(cursor);
			cursor = ancestor.parentId;
		}
	}
	const calls = db.filter((o) => !wrappers.has(o.spanId));
	const visible = ops.filter(
		(o) =>
			o.role !== "service" ||
			!o.parentId ||
			o.status === "ERROR" ||
			o.service !== index.get(o.parentId)?.service,
	);
	return {
		id: sorted[0].traceId,
		precision,
		revision: ops.length + "-" + Number(truncated),
		counted: calls.map((o) => o.spanId),
		truncated,
		root: root ?? sorted[0],
		window: !root,
		duration,
		ops,
		visible,
		calls: calls.length,
		gaps: [...gaps],
		state: gaps.size
			? "partial"
			: roots.length && quiet >= 750
				? "settled"
				: "collecting",
		stations: [...new Set(visible.map((o) => o.station))],
		links: visible
			.filter((o) => o.parentId)
			.map((o) => [o.parent ?? "Unknown", o.station]),
	};
}
export type Run = ReturnType<typeof assemble>;
export function frameAt(run: Run, t: number) {
	const active = run.visible.filter((o) => o.a <= t && t < o.b);
	const parents = new Set(active.map((o) => o.parentId));
	return {
		progress: Math.max(0, Math.min(1, t / (run.duration || 1))),
		active,
		branches: active
			.filter((o) => !parents.has(o.spanId))
			.map((o) => ({ station: o.station, fraction: (t - o.a) / (o.b - o.a) })),
	};
}
export class History {
	records = new Map<
		string,
		{ ops: Operation[]; first: number; last: number; truncated: boolean }
	>();
	pins = new Set<string>();
	revision = 0;
	count = 0;
	evicted = 0;
	dropped = 0;
	add(o: Operation, now = Date.now()) {
		let r = this.records.get(o.traceId);
		if (r?.ops.some((x) => x.spanId === o.spanId)) return;
		this.revision++;
		if (r && r.ops.length >= 1000) {
			r.truncated = true;
			this.dropped++;
			return;
		}
		while ((!r && this.records.size >= 200) || this.count >= 20000) {
			const id = [...this.records.keys()].find(
				(k) => !this.pins.has(k) && k !== o.traceId,
			)!;
			this.count -= this.records.get(id)!.ops.length;
			this.records.delete(id);
			this.evicted++;
		}
		if (!r) {
			r = { ops: [], first: now, last: now, truncated: false };
			this.records.set(o.traceId, r);
		}
		r.ops.push(o);
		r.last = now;
		this.count++;
	}
	get(id: string, now = Date.now()) {
		const r = this.records.get(id);
		return r && assemble(r.ops, now - r.last, now - r.first, r.truncated);
	}
}
