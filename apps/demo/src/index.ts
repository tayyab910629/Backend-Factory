import { provider } from "../../../packages/instrument/src";
import { trace, SpanStatusCode } from "@opentelemetry/api";
import http from "node:http";
import { setTimeout as delay } from "node:timers/promises";
const tracer = trace.getTracer("bf-demo");
const products = [{ name: "Brass collar" }, { name: "Roller bearing" }];
const cache = new Map<string, typeof products>();
const key = "products";
process.on("message", (message) => {
	if (message === "reset") {
		cache.clear();
		process.send?.("ready");
	}
});
const server = http.createServer(async (req, res) => {
	if (
		req.url !== "/products" ||
		req.headers.authorization !== "Bearer " + process.env.BF_DEMO
	) {
		res.writeHead(404).end();
		return;
	}
	trace.getActiveSpan()?.setAttribute("http.route", "/products");
	const fail = req.headers.scenario === "failure";
	try {
		await delay(15);
		let items = fail
			? undefined
			: await tracer.startActiveSpan(
					"lookup",
					{ attributes: { "bf.role": "cache", "bf.operation": "GET" } },
					async (s) => {
						await delay(12);
						const result = cache.get(key);
						s.setAttribute("bf.cache.outcome", result ? "hit" : "miss");
						s.end();
						return result;
					},
				);
		if (!items) {
			items = await tracer.startActiveSpan(
				"read",
				{
					attributes: {
						"bf.role": "database",
						"bf.operation": "Catalogue read",
					},
				},
				async (s) => {
					try {
						await delay(60);
						if (fail) {
							s.setStatus({ code: SpanStatusCode.ERROR });
							throw Error("Controlled catalogue failure");
						}
						return products.slice();
					} finally {
						s.end();
					}
				},
			);
			tracer.startActiveSpan(
				"write",
				{ attributes: { "bf.role": "cache", "bf.operation": "SET" } },
				(s) => {
					cache.set(key, items!);
					s.end();
				},
			);
		}
		await delay(12);
		res
			.writeHead(200, { "content-type": "application/json" })
			.end(JSON.stringify(items));
	} catch {
		res.writeHead(503).end("[]");
	}
});
server.listen(0, "127.0.0.1", () => process.send?.(server.address()));
process.on("disconnect", () => server.close(() => provider.shutdown()));
