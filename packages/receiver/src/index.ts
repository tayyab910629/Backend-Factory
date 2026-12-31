import Fastify from "fastify";
import { Root } from "protobufjs";
import path from "node:path";
import { type Operation, operation, label, alias } from "../../contracts/src";
const root = new Root();
const base = path.resolve(__dirname, "../../../../proto");
root.resolvePath = (_, p) => path.join(base, p);
root.loadSync("opentelemetry/proto/collector/trace/v1/trace_service.proto");
const schema = (name: string) =>
	root.lookupType(
		"opentelemetry.proto.collector.trace.v1.ExportTraceService" + name,
	);
export const request = schema("Request"),
	response = schema("Response");
function attrs(list: any[] = []) {
	const map: Record<string, string> = Object.create(null);
	for (const a of list)
		map[a.key] = String(a.value?.stringValue || a.value?.intValue || "");
	return map;
}
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
function normalise(s: any, name: string, scopeName: string) {
	const a = attrs(s.attributes),
		method = a["http.request.method"] || a["http.method"],
		route = a["http.route"],
		status = a["http.response.status_code"] || a["http.status_code"];
	const db = a["db.system.name"] || a["db.system"],
		cmd = (a["db.operation.name"] || a["db.operation"] || "").toUpperCase();
	const scope =
		scopeName === "bf-demo"
			? "demo"
			: scopeName === "bf-manual"
				? "manual"
				: scopeName === "@opentelemetry/instrumentation-pg"
					? "pg"
					: scopeName === "@opentelemetry/instrumentation-ioredis"
						? "redis"
						: scopeName === "@opentelemetry/instrumentation-http"
							? "http"
							: "other";
	const role =
		a["bf.role"] ||
		(db === "redis"
			? "cache"
			: db &&
					/^(postgresql|mysql|sqlite|mongodb|mssql|oracle|mariadb)$/.test(db)
				? "database"
				: s.kind === 2
					? "api"
					: s.kind === 3
						? "external"
						: "service");
	const http =
		method && /^(GET|POST|PUT|PATCH|HEAD|DELETE|OPTIONS)$/.test(method)
			? method +
				(route && label.safeParse(method + " " + route).success
					? " " + route
					: "")
			: "";
	const op = a["bf.operation"] || http || cmd;
	return operation.parse({
		schema: 1,
		traceId: hex(s.traceId),
		spanId: hex(s.spanId),
		parentId: s.parentSpanId.length ? hex(s.parentSpanId) : undefined,
		service: alias.safeParse(name).success ? name : "service",
		kind: [
			"UNSPECIFIED",
			"INTERNAL",
			"SERVER",
			"CLIENT",
			"PRODUCER",
			"CONSUMER",
		][s.kind],
		role,
		label: label.safeParse(op).success
			? op
			: role === "api"
				? "Request"
				: "Operation",
		startNs: String(s.startTimeUnixNano),
		endNs: String(s.endTimeUnixNano),
		status: ["UNSET", "OK", "ERROR"][s.status?.code ?? 0],
		httpStatus: status ? Number(status) : undefined,
		cacheOutcome: a["bf.cache.outcome"],
		evidence: "instrumented",
		scope,
		system:
			role === "database" && db
				? /^(postgresql|mysql|sqlite|mongodb|mssql|oracle|mariadb)$/.test(db)
					? db
					: "other"
				: undefined,
		sampled: s.flags ? Boolean(s.flags & 1) : undefined,
	});
}
export function receiver(token: string, accept: (o: Operation) => void) {
	const app = Fastify({ bodyLimit: 4194304 });
	const stats = { accepted: 0, rejected: 0, last: 0, issue: "" };
	app.addContentTypeParser(
		"application/x-protobuf",
		{ parseAs: "buffer" },
		(_, body, done) => done(null, body),
	);
	app.addHook("onRequest", async (req, res) => {
		if (
			req.headers.host !== "127.0.0.1:" + req.socket.localPort ||
			req.headers.origin ||
			req.headers.authorization !== "Bearer " + token
		)
			return res.code(403).send();
		const length = Number(req.headers["content-length"]);
		if (length > 4194304) {
			stats.issue = "Payload too large";
			if (length <= 8388608) {
				req.raw.setTimeout(5000);
				for await (const _chunk of req.raw) {
					/* Discard without buffering. */
				}
				req.raw.setTimeout(0);
			}
			return res.code(413).send();
		}
		if (
			req.headers["content-type"] !== "application/x-protobuf" ||
			req.headers["content-encoding"]
		) {
			stats.issue = "Use uncompressed HTTP/protobuf";
			return res.code(415).send();
		}
	});
	let count = 0,
		windowStart = 0;
	app.post("/v1/traces", async (req, res) => {
		if (Date.now() - windowStart > 1000) {
			count = 0;
			windowStart = Date.now();
		}
		if (++count > 500) return res.code(503).header("Retry-After", "1").send();
		let bad = 0;
		try {
			const payload: any = request.decode(req.body as Buffer);
			for (const group of payload.resourceSpans) {
				const name = attrs(group.resource?.attributes)["service.name"];
				if (!alias.safeParse(name).success)
					stats.issue = "Set a short OTEL_SERVICE_NAME";
				for (const block of group.scopeSpans)
					for (const s of block.spans) {
						try {
							accept(normalise(s, name, block.scope?.name));
							stats.accepted++;
							stats.last = Date.now();
						} catch {
							bad++;
						}
					}
			}
		} catch {
			stats.issue = "Invalid protobuf";
			return res.code(400).send();
		}
		stats.rejected += bad;
		if (bad) stats.issue = "Invalid span or timestamp";
		return res.type("application/x-protobuf").send(
			Buffer.from(
				response
					.encode(
						bad
							? {
									partialSuccess: {
										rejectedSpans: bad,
										errorMessage: "Invalid operation",
									},
								}
							: {},
					)
					.finish(),
			),
		);
	});
	return { app, stats };
}
