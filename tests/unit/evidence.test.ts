import { test, expect } from "vitest";
import {
	fixture,
	operation,
	type Operation,
} from "../../packages/contracts/src";
import { assemble } from "../../packages/core/src";
import { frame, clock, plan, outcome } from "../../packages/core/src/playback";
import { readArchive, save } from "../../packages/core/src/archive";
import { recorded } from "../../packages/core/src/map";
import { track } from "../../packages/factory/src/transmission";
const [root, get, db, set] = fixture("cold");
test("focus reaches a service outside the first twelve stations", () => {
	const run = assemble([
		root,
		...Array.from({ length: 16 }, (_, i) => ({
			...db,
			spanId: (i + 10).toString().padStart(16, "0"),
			service: "api" + i,
		})),
	]);
	const focus = run.ops.at(-1)!;
	const map = recorded(run, focus.spanId);
	expect(map.limited).toBe(true);
	expect(map.nodes.length).toBe(12);
	expect(map.nodes[11].indices).toContain(16);
	expect(map.nodes[0].links).toContain(11);
});
test("hostile ns/ids fail without throwing", () => {
	for (const value of [
		"abc",
		"1.2",
		"",
		" ",
		"1 ",
		"-1",
		"1E2",
		"18446744073709551616",
		"1".repeat(9999),
		null,
		undefined,
		[],
	]) {
		for (const key of ["startNs", "endNs"])
			expect(operation.safeParse({ ...root, [key]: value }).success).toBe(
				false,
			);
	}
	for (const invalid of [
		{ traceId: "0".repeat(32) },
		{ parentId: "0".repeat(16) },
		{ parentId: "ABCD" },
		{ spanId: "0".repeat(16) },
		{ schema: 2 },
		{ extra: 3 },
		{ startNs: "5", endNs: "4" },
	])
		expect(operation.safeParse({ ...root, ...invalid }).success).toBe(false);
	const max = "18446744073709551615";
	const instant = operation.parse({ ...root, startNs: max, endNs: max });
	expect(assemble([instant]).duration).toBe(0);
	expect(
		assemble([{ ...instant, startNs: "18446744073709551614" }]).duration,
	).toBe(0.000001);
});
test("states and sources survive repeated exports", () => {
	for (const source of ["fixture", "demo", "serve", "run", "saved"])
		for (const state of ["partial", "settled", "collecting"]) {
			const original = save(
				[
					{
						...root,
						evidence: source === "fixture" ? "fixture" : "instrumented",
					},
				],
				source,
				false,
				state,
			);
			const round = readArchive(Buffer.from(JSON.stringify(original)));
			const next = save(
				round.operations,
				round.source,
				round.truncated,
				round.state,
			);
			expect(next).toMatchObject({ source, state, truncated: false });
			expect(() =>
				readArchive(
					Buffer.from(
						JSON.stringify({
							...next,
							source: source === "fixture" ? "run" : "fixture",
						}),
					),
				),
			).toThrow(/source/);
		}
});
test("cache drive follows evidence, including hits with a later read", () => {
	for (const [op, kind] of [
		[get, "miss"],
		[{ ...get, cacheOutcome: undefined }, "unknown"],
		[{ ...get, cacheOutcome: "hit" }, "hit"],
		[{ ...get, status: "ERROR" }, "error"],
		[{ ...get, label: "DEL" }, "delete"],
		[{ ...get, label: "SET" }, "write"],
	] as [Operation, string][]) {
		const r = assemble([root, op, db]),
			f = frame(r, 0.075);
		expect(f.kind).toBe(kind);
		expect(f.drawer > 0).toBe(kind === "hit");
		expect(f.gate > 0).toBe(kind === "miss");
		expect(f.write).toBe(Number(kind === "write"));
		expect(f.remove).toBe(Number(kind === "delete"));
		expect(f.hasLane).toBe(true);
		expect(frame(r, 0.6).lift).toBeGreaterThan(0);
	}
	const cold = assemble([root, get, db, set]),
		warm = assemble(fixture("warm"));
	expect(frame(cold, 0.86).write).toBe(1);
	for (const r of [cold, warm, assemble([root]), assemble([root, db])]) {
		const f = frame(r, 0.45),
			pose = track({ ...f, dwell: f.cache.total > 0 });
		expect(pose.z < 1.55).toBe(r.calls > 0);
		frame(r, 0.99);
		expect(frame(r, 0.45)).toEqual(f);
		if (!f.cache.total) expect(frame(r, 0.5).kind).toBe("idle");
	}
});
test("concurrent and sequential actions, aggregate and mixed instrumentation", () => {
	const many = Array.from({ length: 100 }, (_, i) => ({
		...db,
		spanId: (i + 16).toString(16).padStart(16, "0"),
		startNs: String(i * 1e6),
		endNs: String((i + 1) * 1e6),
	}));
	const r = assemble([root, ...many]);
	expect(frame(r, 0.225).store).toMatchObject({
		aggregate: true,
		total: 100,
		completed: 22,
	});
	expect(frame(r, 0.225).lift).toBeCloseTo(1);
	expect(recorded(r).nodes).toHaveLength(2);
	expect(
		frame(assemble([root, db, { ...db, spanId: get.spanId }]), 0.3).branches,
	).toHaveLength(2);
	const mixed = assemble([
		root,
		db,
		{
			...db,
			parentId: db.spanId,
			scope: "pg",
			system: "postgresql",
			spanId: set.spanId,
		},
		{ ...db, service: "sales", system: "mysql", spanId: get.spanId },
	]);
	expect(mixed.counted).toEqual([get.spanId, set.spanId]);
	expect(plan(mixed).stores).toHaveLength(1);
	const missing = assemble([db]);
	expect(plan(missing).missing).toHaveLength(1);
	expect(outcome(missing)).toBe("unknown");
	expect(frame(assemble(fixture("parallel")), 0.3).external.op?.role).toBe(
		"external",
	);
});
test("response and handled failures, clock boundaries", () => {
	for (const [httpStatus, expected] of [
		[200, "success"],
		[404, "client"],
		[503, "server"],
		[undefined, "unknown"],
	] as const) {
		const r = assemble([
			{ ...root, httpStatus, status: "UNSET" },
			{ ...db, status: "ERROR" },
		]);
		expect(outcome(r)).toBe(expected);
		expect(frame(r, 1).faults).toContainEqual(
			expect.objectContaining({ role: "database" }),
		);
	}
	expect(
		outcome(assemble([{ ...root, status: "ERROR", httpStatus: undefined }])),
	).toBe("error");
	const tiny = assemble([root, { ...db, endNs: "100039300" }]);
	expect(tiny.precision[0]).toContain("0.0393");
	expect(tiny.ops[1].b).toBe(100.0393);
	expect(assemble([root, { ...db, endNs: "102000000" }]).gaps).toContain(
		"Clock or interval mismatch",
	);
	expect(clock(0.5, 50, 500, true)).toEqual({
		position: 1,
		elapsed: 50,
		axis: 500,
		scale: 0.125,
	});
	expect(clock(0.5, 50, 500, false).elapsed).toBe(25);
	expect(clock(0.5, 50, 500, false).scale).toBe(0.0125);
	expect(clock(0.1, 5000, 8000, true, 0.5).elapsed).toBe(800);
	expect(clock(1, 0, 0, true).scale).toBe(0);
});
