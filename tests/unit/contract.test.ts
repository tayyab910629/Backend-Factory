import { test, expect } from "vitest";
import { fixture, operation } from "../../packages/contracts/src";
test("reject invalid operations", () => {
	const x = fixture("cold")[1];
	for (const change of [
		{ schema: 2 },
		{ traceId: "123" },
		{ spanId: "0".repeat(16) },
		{ endNs: "2" },
		{ label: "<script>" },
	])
		expect(operation.safeParse({ ...x, ...change }).success).toBe(false);
	for (const k of ["cold", "warm", "parallel", "failure", "missing"] as const)
		expect(fixture(k).length).toBeGreaterThan(0);
});
