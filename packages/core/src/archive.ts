import { randomBytes } from "node:crypto";
import { z } from "zod";
import { operation, type Operation } from "../../contracts/src";
import { assemble } from "./index";
const archive = z.strictObject({
	schema: z.literal(1),
	source: z.enum(["demo", "run", "serve", "saved", "fixture"]),
	state: z.enum(["partial", "settled", "collecting"]),
	truncated: z.boolean(),
	operations: z.array(operation).min(1).max(1000),
});
export function readArchive(data: Buffer) {
	if (data.length > 8388608) throw Error("File exceeds 8 MiB");
	let raw: unknown;
	try {
		raw = JSON.parse(data.toString("utf8"));
	} catch {
		throw Error("Invalid JSON in BackendFactory archive");
	}
	const result = archive.safeParse(raw);
	if (!result.success)
		throw Error(
			"Invalid archive fields, ID or timestamp. Expected schema 1 and 1–1000 operations.",
		);
	const a = result.data;
	const expected =
		a.source === "fixture"
			? "fixture"
			: a.source === "saved"
				? a.operations[0].evidence
				: "instrumented";
	if (a.operations.some((o) => o.evidence !== expected))
		throw Error("Archive source conflicts with operation evidence");
	if (a.truncated && a.state === "settled")
		throw Error("Truncated archive cannot be settled");
	if (
		new Set(a.operations.map((o) => o.spanId)).size !== a.operations.length ||
		a.operations.some((o) => o.traceId !== a.operations[0].traceId)
	)
		throw Error("Archive needs unique spans in one trace");
	return a;
}
export function save(
	ops: Operation[],
	source: string,
	truncated = false,
	state = assemble(ops).state,
) {
	const base = ops.reduce(
		(min, o) => (BigInt(o.startNs) < min ? BigInt(o.startNs) : min),
		BigInt(ops[0].startNs),
	);
	const traceId = randomBytes(16).toString("hex"),
		ids = new Map<string, string>(),
		services = [...new Set(ops.map((o) => o.service))];
	// Preserve ordering at equal timestamps while replacing identifiers.
	for (const key of [
		...new Set(
			ops.flatMap((o) => [o.spanId, ...(o.parentId ? [o.parentId] : [])]),
		),
	].sort())
		ids.set(key, (ids.size + 1).toString(16).padStart(16, "0"));
	return archive.parse({
		schema: 1,
		source,
		state,
		truncated,
		operations: ops.map((o) => ({
			...o,
			traceId,
			spanId: ids.get(o.spanId),
			parentId: o.parentId ? ids.get(o.parentId) : undefined,
			service: "service-" + (services.indexOf(o.service) + 1),
			startNs: String(BigInt(o.startNs) - base),
			endNs: String(BigInt(o.endNs) - base),
		})),
	});
}
