const { start } = require("../dist/apps/cli/src/server");
const { request } = require("../dist/packages/receiver/src");
const { setTimeout: wait } = require("node:timers/promises");
const fs = require("node:fs");
fs.mkdirSync("evidence", { recursive: true });
const os = require("node:os");
(async () => {
	const s = await start("serve");
	const begin = performance.now();
	const seconds = Number(process.argv[2] || 300);
	const delay = require("node:perf_hooks").monitorEventLoopDelay();
	delay.enable();
	const rows = [];
	try {
		const cookie = (await fetch(s.url)).headers.get("set-cookie").split(";")[0];
		for (let i = 0; i < seconds; i++) {
			await wait(Math.max(0, begin + i * 1000 - performance.now()));
			const traceId = Buffer.from(
				(i + 1).toString(16).padStart(32, "0"),
				"hex",
			);
			const id = (n) => Buffer.from(n.toString(16).padStart(16, "0"), "hex");
			const spans = Array.from({ length: 100 }, (_, n) => ({
				traceId,
				spanId: id(n + 1),
				parentSpanId: n ? id(1) : undefined,
				kind: n ? 1 : 2,
				startTimeUnixNano: n * 1000000,
				endTimeUnixNano: n ? (n + 1) * 1000000 : 100000000,
			}));
			const body = request
				.encode({ resourceSpans: [{ scopeSpans: [{ spans }] }] })
				.finish();
			const sent = performance.now();
			const res = await fetch(s.endpoint, {
				method: "POST",
				headers: {
					authorization: "Bearer " + s.token,
					"content-type": "application/x-protobuf",
				},
				body,
			});
			if (!res.ok) throw Error("OTLP " + res.status);
			await res.arrayBuffer();
			if (i % 30 === 29 || i === 0) {
				const { accepted, rejected } = await (
					await fetch(s.url + "/api/health", { headers: { cookie } })
				).json();
				const { traces, dropped, evicted, meta } = await (
					await fetch(s.url + "/api/snapshot", { headers: { cookie } })
				).json();
				rows.push({
					seconds: i + 1,
					accepted,
					rejected,
					retained: traces.flat().length,
					dropped,
					rss: process.memoryUsage().rss,
					heap: process.memoryUsage().heapUsed,
					evicted,
					truncated: meta.filter((m) => m.truncated).length,
					p95LoopMs: delay.percentile(95) / 1e6,
					probeMs: performance.now() - sent,
				});
				console.log(rows.at(-1));
				fs.writeFileSync(
					"evidence/load-" + seconds + ".json",
					JSON.stringify(
						{ cpu: os.cpus()[0].model, node: process.version, rows },
						null,
						2,
					),
				);
			}
		}
		await wait(Math.max(0, begin + seconds * 1000 - performance.now()));
	} finally {
		await s.close();
	}
})();
