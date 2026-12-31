import { test, expect } from "vitest";
import { fixture } from "../../packages/contracts/src";
import { History } from "../../packages/core/src";
test("pins, truncation and history bounds", () => {
	const h = new History();
	const root = fixture("cold")[0];
	h.add(root);
	h.pins.add(root.traceId);
	for (let i = 2; i <= 1001; i++)
		h.add({ ...root, spanId: i.toString(16).padStart(16, "0") });
	expect(h.get(root.traceId)?.gaps).toContain("Truncated");
	expect(h.dropped).toBe(1);
	for (let i = 1; i <= 201; i++)
		h.add({ ...root, traceId: i.toString(16).padStart(32, "0") });
	expect(h.records.size).toBe(200);
	expect(h.records.has(root.traceId)).toBe(true);
});
