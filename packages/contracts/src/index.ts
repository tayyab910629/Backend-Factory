import { z } from "zod";
const id = (n: number) =>
	z
		.string()
		.length(n)
		.regex(/^[a-f0-9]+$/)
		.refine((x) => !/^0+$/.test(x));
const ns = z
	.string()
	.regex(/^\d{1,20}$/)
	.refine((x) => /^\d{1,20}$/.test(x) && BigInt(x) < 2n ** 64n);
export const alias = z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/);
export const label = z
	.string()
	.regex(
		/^(?:(GET|PUT|POST|PATCH|DELETE|OPTIONS|HEAD)( \/(?:[a-z-]{1,20}|:[a-z]+)?(?:\/(?:[a-z-]{1,20}|:[a-z]+)){0,4})?|SET|DEL|HGET|HSET|SELECT|INSERT|UPDATE|QUERY|Catalogue read|Request|Operation|Lookup|Service)$/,
	);
export const operation = z
	.strictObject({
		schema: z.literal(1),
		traceId: id(32),
		spanId: id(16),
		parentId: id(16).optional(),
		service: alias,
		kind: z.enum([
			"SERVER",
			"CLIENT",
			"INTERNAL",
			"PRODUCER",
			"CONSUMER",
			"UNSPECIFIED",
		]),
		role: z.enum(["api", "service", "cache", "database", "external", "other"]),
		label,
		startNs: ns,
		endNs: ns,
		status: z.enum(["UNSET", "OK", "ERROR"]),
		httpStatus: z.number().int().min(100).max(599).optional(),
		cacheOutcome: z.enum(["hit", "miss"]).optional(),
		evidence: z.enum(["instrumented", "fixture"]),
		scope: z
			.enum(["pg", "redis", "http", "demo", "manual", "other"])
			.optional(),
		system: z
			.enum([
				"postgresql",
				"mysql",
				"sqlite",
				"mongodb",
				"mssql",
				"oracle",
				"mariadb",
				"other",
			])
			.optional(),
		sampled: z.boolean().optional(),
	})
	.refine(
		(x) =>
			ns.safeParse(x.startNs).success &&
			ns.safeParse(x.endNs).success &&
			BigInt(x.startNs) <= BigInt(x.endNs),
	);
export type Operation = z.infer<typeof operation>;
export const ms = (a: string, b: string) => Number(BigInt(a) - BigInt(b)) / 1e6;
export function fixture(
	mode:
		| "cold"
		| "warm"
		| "failure"
		| "parallel"
		| "missing"
		| "repeated"
		| "services",
) {
	const op = (
		n: number,
		role: Operation["role"],
		label: string,
		a: number,
		b: number,
	): Operation =>
		operation.parse({
			schema: 1,
			spanId: String(n).padStart(16, "0"),
			traceId: "1".repeat(32),
			parentId: n === 1 ? undefined : "1".padStart(16, "0"),
			service: "shop",
			kind: n === 1 ? "SERVER" : "INTERNAL",
			role,
			label,
			startNs: String(a * 1e6),
			endNs: String(b * 1e6),
			status: mode === "failure" ? "ERROR" : "UNSET",
			httpStatus: n === 1 ? (mode === "failure" ? 503 : 200) : undefined,
			evidence: "fixture",
			cacheOutcome: n === 2 ? (mode === "warm" ? "hit" : "miss") : undefined,
		});
	const root = op(1, "api", "GET /products", 0, 100),
		cache = op(2, "cache", "GET", 5, 10),
		db = op(3, "database", "Catalogue read", 15, 75);
	if (mode === "repeated")
		return [
			root,
			...Array.from({ length: 16 }, (_, i) =>
				op(3 + i, "database", "SELECT", 2 + i * 6, 6 + i * 6),
			),
		];
	if (mode === "services")
		return [
			root,
			{ ...op(3, "external", "GET", 12, 87), kind: "CLIENT" as const },
			{
				...op(4, "api", "GET", 15, 83),
				service: "catalogue",
				kind: "SERVER" as const,
				parentId: db.spanId,
			},
			{
				...op(5, "database", "SELECT", 18, 78),
				service: "catalogue",
				parentId: "4".padStart(16, "0"),
			},
		];
	return mode === "missing"
		? [db]
		: mode === "warm"
			? [root, cache]
			: mode === "failure"
				? [root, db]
				: [
						root,
						cache,
						db,
						mode === "parallel"
							? op(4, "external", "GET", 25, 55)
							: op(4, "cache", "SET", 80, 90),
					];
}
