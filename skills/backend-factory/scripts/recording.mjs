import assert from "node:assert/strict";
import fs from "node:fs";

const limit = 8 * 1024 * 1024;
const id = (v, n) =>
	typeof v === "string" &&
	v.length === n &&
	/^[a-f0-9]+$/.test(v) &&
	!/^0+$/.test(v);
const ns = (v) =>
	typeof v === "string" && /^\d{1,20}$/.test(v) && BigInt(v) < 2n ** 64n;
const allowed = (v, choices) => choices.split(" ").includes(v);
const label =
	/^(?:(GET|PUT|POST|PATCH|DELETE|OPTIONS|HEAD)( \/(?:[a-z-]{1,20}|:[a-z]+)?(?:\/(?:[a-z-]{1,20}|:[a-z]+)){0,4})?|SET|DEL|HGET|HSET|SELECT|INSERT|UPDATE|QUERY|Catalogue read|Request|Operation|Lookup|Service)$/;

// Project a single recording onto a relative clock. Never expose raw span IDs,
// absolute timestamps, arbitrary attributes, service names or unknown fields.
export function projectTrace(a) {
	assert(
		a?.schema === 1 &&
			allowed(a.source, "demo serve run saved fixture") &&
			allowed(a.state, "partial collecting settled") &&
			typeof a.truncated === "boolean" &&
			!(a.truncated && a.state === "settled"),
		"Invalid BackendFactory recording",
	);
	const ops = a.operations;
	assert(
		Array.isArray(ops) && ops.length > 0 && ops.length <= 1000,
		"Expected 1–1000 recorded operations",
	);
	const ids = new Map(),
		services = new Map();
	for (const op of ops) {
		assert(
			op?.schema === 1 &&
				id(op.traceId, 32) &&
				op.traceId === ops[0].traceId &&
				id(op.spanId, 16) &&
				!ids.has(op.spanId) &&
				(op.parentId === undefined || id(op.parentId, 16)) &&
				op.parentId !== op.spanId,
			"Invalid or duplicate span",
		);
		assert(
			ns(op.startNs) && ns(op.endNs) && BigInt(op.startNs) <= BigInt(op.endNs),
			"Invalid span timing",
		);
		assert(
			allowed(op.evidence, "instrumented fixture") &&
				op.evidence === ops[0].evidence &&
				(a.source === "saved" ||
					op.evidence ===
						(a.source === "fixture" ? "fixture" : "instrumented")),
			"Inconsistent recording evidence",
		);
		assert(
			allowed(op.role, "api service cache database external other") &&
				allowed(
					op.kind,
					"SERVER CLIENT INTERNAL PRODUCER CONSUMER UNSPECIFIED",
				) &&
				allowed(op.status, "OK ERROR UNSET") &&
				typeof op.service === "string" &&
				/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(op.service) &&
				typeof op.label === "string" &&
				label.test(op.label),
			"Unsupported operation",
		);
		assert(
			(op.httpStatus === undefined ||
				(Number.isInteger(op.httpStatus) &&
					op.httpStatus >= 100 &&
					op.httpStatus <= 599)) &&
				(op.cacheOutcome === undefined || allowed(op.cacheOutcome, "hit miss")),
			"Invalid outcome",
		);
		ids.set(op.spanId, ids.size + 1);
		if (!services.has(op.service)) services.set(op.service, services.size + 1);
	}
	const start = ops.reduce(
		(t, o) => (BigInt(o.startNs) < t ? BigInt(o.startNs) : t),
		BigInt(ops[0].startNs),
	);
	const ms = (v) => Number(BigInt(v) - start) / 1e6;
	const spans = ops.map((o) => ({
		number: ids.get(o.spanId),
		parent: o.parentId ? (ids.get(o.parentId) ?? null) : null,
		missingParent: !!o.parentId && !ids.has(o.parentId),
		service: services.get(o.service),
		label: o.label,
		kind: o.kind,
		role: o.role,
		status: o.status,
		httpStatus: o.httpStatus ?? null,
		cacheOutcome: o.cacheOutcome ?? null,
		startMs: ms(o.startNs),
		endMs: ms(o.endNs),
		durationMs: Number(BigInt(o.endNs) - BigInt(o.startNs)) / 1e6,
	}));
	for (const row of spans) {
		let p = row.parent,
			remaining = spans.length;
		while (p) {
			assert(--remaining > 0, "Cyclic span relationship");
			p = spans[p - 1].parent;
		}
	}
	return {
		source: a.source,
		evidence: ops[0].evidence,
		state: a.state,
		truncated: a.truncated,
		durationMs: Math.max(...spans.map((s) => s.endMs)),
		spans: spans.sort((a, b) => a.startMs - b.startMs || b.endMs - a.endMs),
	};
}
export function readTrace(file) {
	const info = fs.statSync(file);
	assert(
		info.isFile() && info.size <= limit,
		"Expected an archive up to 8 MiB",
	);
	return projectTrace(JSON.parse(fs.readFileSync(file, "utf8")));
}
async function body(res) {
	const chunks = [];
	let bytes = 0;
	for await (const chunk of res.body) {
		bytes += chunk.byteLength;
		assert(bytes <= limit, "Viewer response too large");
		chunks.push(chunk);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
export async function capture(origin, selection) {
	assert(
		/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/?$/.test(origin),
		"Use a local BackendFactory viewer URL",
	);
	const url = new URL(origin);
	const get = async (route, cookie) => {
		const r = await fetch(new URL(route, url), {
			headers: cookie ? { cookie } : {},
			redirect: "error",
			signal: AbortSignal.timeout(8000),
		});
		assert(r.ok, "Viewer request failed: " + r.status);
		return r;
	};
	const home = await get("/");
	await home.body?.cancel();
	const cookie = home.headers.get("set-cookie")?.split(";")[0];
	assert(
		cookie?.startsWith("bf" + url.port + "="),
		"Expected BackendFactory viewer",
	);
	let key = selection;
	if (!key) {
		const snapshot = await body(
			await get("/api/snapshot?view=recent&limit=20", cookie),
		);
		assert(
			snapshot.traces?.length,
			"No recorded requests yet. Connect an exporter and exercise the feature.",
		);
		return snapshot.traces.map((ops, i) => {
			const root = ops.find((o) => !o.parentId) ?? ops[0];
			assert(
				id(root.traceId, 32) &&
					typeof root.label === "string" &&
					label.test(root.label),
				"Invalid trace",
			);
			return {
				traceId: root.traceId,
				label: root.label,
				operations: ops.length,
				truncated: snapshot.meta[i].truncated,
			};
		});
	}
	assert(id(key, 32), "Select an exact trace ID from the list");
	const raw = await body(await get("/api/traces/" + key + "/export", cookie));
	projectTrace(raw);
	return raw;
}
