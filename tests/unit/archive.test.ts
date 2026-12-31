import { test, expect } from "vitest";
import { fixture } from "../../packages/contracts/src";
import { save, readArchive } from "../../packages/core/src/archive";
import { assemble } from "../../packages/core/src";
test("archive roundtrip preserves order and offsets, rejects extra fields", () => {
	const ops = fixture("parallel");
	const a = save(ops, "fixture"),
		bytes = Buffer.from(JSON.stringify(a));
	expect(
		assemble(readArchive(bytes).operations).ops.map((o) => [o.label, o.a, o.b]),
	).toEqual(assemble(ops).ops.map((o) => [o.label, o.a, o.b]));
	expect(() =>
		readArchive(Buffer.from(JSON.stringify({ ...a, raw: "secret" }))),
	).toThrow();
	expect(() => readArchive(Buffer.alloc(8388609))).toThrow();
});
