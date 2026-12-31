import { test, expect } from "vitest";
import { fixture } from "../../packages/contracts/src";
import { assemble, frameAt, History } from "../../packages/core/src";
test("parallel and repeatable", () => {
	const ops = fixture("parallel"),
		r = assemble(ops);
	expect(r.duration).toBe(100);
	expect(frameAt(r, 30).branches).toHaveLength(2);
	expect(assemble([...ops, ops[0]].reverse())).toEqual(r);
	expect(frameAt(r, 30)).toEqual(frameAt(assemble(ops.reverse()), 30));
});
test("partial, duplicates and revisions", () => {
	const [root, cache, db] = fixture("cold"),
		h = new History();
	h.add(db, 0);
	h.add(db, 100);
	expect(h.count).toBe(1);
	expect(h.get(db.traceId, 4999)?.state).toBe("collecting");
	expect(h.get(db.traceId, 5000)?.state).toBe("partial");
	h.add(root, 5001);
	const pin = h.get(db.traceId, 5751);
	expect(pin?.state).toBe("settled");
	h.add(cache, 6000);
	expect(pin?.ops.length).toBe(2);
	expect(h.get(db.traceId, 6100)?.state).toBe("collecting");
	expect(assemble([{ ...root, parentId: db.spanId }, db]).gaps).toContain(
		"Cycle",
	);
});
