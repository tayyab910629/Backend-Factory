import { test, expect } from "vitest";
import { start } from "../../dist/apps/cli/src/server";
import { spawnSync } from "node:child_process";
test("standard encoded header reaches serve", async () => {
	const s = await start("serve");
	try {
		const code = `
const {NodeTracerProvider,SimpleSpanProcessor}=require('@opentelemetry/sdk-trace-node')
const {OTLPTraceExporter}=require('@opentelemetry/exporter-trace-otlp-proto')
const provider=new NodeTracerProvider({spanProcessors:[new SimpleSpanProcessor(new OTLPTraceExporter())]})
provider.getTracer('test').startSpan('private').end()
provider.shutdown()`;
		const { spawn } = await import("node:child_process");
		const c = spawn(process.execPath, ["-e", code], {
			env: {
				...process.env,
				OTEL_EXPORTER_OTLP_TRACES_ENDPOINT: s.endpoint,
				OTEL_EXPORTER_OTLP_TRACES_HEADERS: "authorization=Bearer%20" + s.token,
			},
		});
		await new Promise((r) => c.once("exit", r));
		const cookie = (await fetch(s.url)).headers
			.get("set-cookie")!
			.split(";")[0];
		const data = await (
			await fetch(s.url + "/api/snapshot", { headers: { cookie } })
		).json();
		expect(data.traces).toHaveLength(1);
		expect(JSON.stringify(data)).not.toContain("private");
	} finally {
		await s.close();
	}
});
test("does not override exporters", () => {
	const child = spawnSync(
		process.execPath,
		[
			"dist/apps/cli/src/index.js",
			"run",
			"--no-open",
			"--service",
			"x",
			"--",
			"node",
			"app.cjs",
		],
		{ env: { ...process.env, OTEL_TRACES_EXPORTER: "otlp" } },
	);
	expect(child.status).toBe(1);
	expect(String(child.stderr)).toMatch(/Use serve/);
});
