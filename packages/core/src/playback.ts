import type { Run } from "./index";
export type Span = Run["ops"][number];
export const failed = (o: Pick<Span, "status" | "httpStatus">) =>
	o.status === "ERROR" || (o.httpStatus ?? 0) >= 400;
export function cacheAction(o: Span) {
	if (o.role !== "cache") return "idle";
	if (failed(o)) return "error";
	if (o.label === "DEL") return "delete";
	if (o.label === "SET" || o.label === "HSET") return "write";
	return o.cacheOutcome ?? "unknown";
}
export function outcome(r: Run) {
	if (r.window || r.root.kind !== "SERVER") return "unknown";
	const h = r.root.httpStatus;
	if (!h) return r.root.status === "ERROR" ? "error" : "unknown";
	return h >= 500
		? "server"
		: h >= 400
			? "client"
			: h >= 200 && h < 300
				? "success"
				: "other";
}
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const progress = (a: number, b: number, t: number) =>
	b > a ? clamp((t - a) / (b - a)) : Number(t >= a);
export function clock(
	p: number,
	duration: number,
	longest: number,
	real: boolean,
	rate = 1,
) {
	const axis = real ? longest : duration;
	const elapsed = Math.min(duration, p * axis);
	return {
		elapsed,
		position: duration ? elapsed / duration : p,
		scale: (axis * rate) / Math.max(4000, longest),
		axis,
	};
}
export function prepare(run: Run) {
	const counted = new Set(run.counted);
	const actions = run.ops.filter(
		(o) => o.role !== "database" || counted.has(o.spanId),
	);
	const local = actions.filter((o) => o.service === run.root.service);
	const stores = local.filter((o) => o.role === "database");
	const cache = local.filter((o) => o.role === "cache");
	const stations = new Map<string, Span[]>();
	for (const op of actions) {
		const list = stations.get(op.station) ?? [];
		list.push(op);
		stations.set(op.station, list);
	}
	const api = !run.window && run.root.kind === "SERVER";
	const duration = run.duration || 1;
	const visits = local.filter(
		(o) => o.role === "database" || o.role === "cache",
	);
	const first = visits[0];
	const lookup = cache.find((o) => !stores.length || o.a < stores[0].a);
	// The track is parameterised by distance milestones. Anchor visits to measured
	// windows, leaving a small approach and departure for edge-aligned spans.
	const knots = [[0, 0]];
	const anchor = (time: number, position: number) =>
		knots.push([time, position]);
	const enter = first
		? Math.min(0.58, Math.max(0.13, first.a / duration))
		: 0.58;
	anchor(enter * 0.36, 0.195);
	anchor(enter * 0.55, 0.305);
	if (lookup) {
		anchor(enter, 0.467);
		const exit = Math.min(0.79, Math.max(enter + 0.012, lookup.b / duration));
		anchor(exit, stores.length ? 0.495 : 0.64);
	}
	if (stores.length) {
		const low = knots.at(-1)![0];
		const from = Math.min(0.84, Math.max(low + 0.02, stores[0].a / duration));
		const until = Math.min(
			0.97,
			Math.max(from + 0.04, Math.max(...stores.map((o) => o.b)) / duration),
		);
		anchor(from, 0.562);
		anchor(until, 0.874);
	}
	anchor(1, 1);
	return {
		actions,
		api,
		cache,
		stores,
		stations,
		knots,
		errors: actions.filter(failed),
		outcome: outcome(run),
		external: local.filter((o) => o.role === "external"),
		missing: actions.filter((o) => o.missing),
	};
}
const plans = new WeakMap<Run, ReturnType<typeof prepare>>();
export function plan(run: Run) {
	let value = plans.get(run);
	if (!value) {
		value = prepare(run);
		plans.set(run, value);
	}
	return value;
}
export function frame(run: Run, p: number) {
	const data = plan(run),
		t = p * run.duration;
	const knots = data.knots;
	let i = 1;
	while (i < knots.length - 1 && knots[i][0] < p) i++;
	const [a, x] = knots[i - 1],
		[b, y] = knots[i];
	const phase = x + (y - x) * progress(a, b, p);
	const active = data.actions.filter(
		(o) => o.a <= t && (t < o.b || (o.a === o.b && t === o.a)),
	);
	const parents = new Set(active.map((o) => o.parentId));
	const leaves = active.filter((o) => !parents.has(o.spanId));
	const branches = leaves.map((o) => ({
		station: o.station,
		spanId: o.spanId,
		fraction: progress(o.a, o.b, t),
	}));
	const station = (ops: Span[]) => {
		const op = ops.find((o) => o.a <= t && t < o.b);
		const completed = ops.reduce((n, o) => n + Number(o.b <= t), 0);
		const u = op ? progress(op.a, op.b, t) : 0;
		return { op, u, completed, total: ops.length, aggregate: ops.length > 12 };
	};
	const store = station(data.stores),
		cache = station(data.cache);
	// Hold a brief indication after tiny writes. The measured interval stays unchanged.
	const last = data.cache.filter((o) => o.a <= t).at(-1);
	const cue =
		cache.op ??
		(last &&
		["write", "delete"].includes(cacheAction(last)) &&
		t - last.b <= run.duration * 0.075
			? last
			: undefined);
	const kind = cue ? cacheAction(cue) : "idle";
	const u = cache.op
		? cache.u
		: cue
			? progress(cue.a, cue.b + run.duration * 0.075, t)
			: 0;
	return {
		active,
		branches,
		store,
		cache,
		kind,
		phase,
		hasLane: data.stores.length > 0,
		gate: kind === "miss" ? Math.sin(Math.PI * u) : 0,
		drawer: kind === "hit" ? Math.sin(Math.PI * u) : 0,
		write: kind === "write" ? 1 : 0,
		remove: kind === "delete" ? 1 : 0,
		lift: store.op ? Math.sin(store.u * Math.PI) : 0,
		external: station(data.external),
		faults: data.errors.filter((o) => o.b <= t),
		api: data.api,
		outcome: data.outcome,
	};
}
export type Frame = ReturnType<typeof frame>;
