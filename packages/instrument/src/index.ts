import {
	NodeTracerProvider,
	SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-node";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { registerInstrumentations } from "@opentelemetry/instrumentation";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { IORedisInstrumentation } from "@opentelemetry/instrumentation-ioredis";
const env = process.env;
if (
	!/^http:\/\/127\.0\.0\.1:\d+\/v1\/traces$/.test(env.BF_ENDPOINT || "") ||
	!env.BF_TOKEN
)
	throw Error("Invalid local receiver");
const exporter = new OTLPTraceExporter({
	url: env.BF_ENDPOINT,
	headers: { authorization: "Bearer " + env.BF_TOKEN },
});
export const provider = new NodeTracerProvider({
	resource: resourceFromAttributes({
		"service.name": env.BF_SERVICE || "catalogue",
	}),
	spanProcessors: env.BF_DISABLE ? [] : [new SimpleSpanProcessor(exporter)],
});
delete env.BF_TOKEN;
delete env.BF_ENDPOINT;
provider.register();
process.once("beforeExit", () => void provider.shutdown());
registerInstrumentations({
	instrumentations: [
		new PgInstrumentation({
			requireParentSpan: true,
			requestHook: (span, { query }) =>
				span.setAttribute(
					"db.operation.name",
					query.text
						.trim()
						.match(/^(SELECT|INSERT|UPDATE|DELETE)\b/i)?.[1]
						.toUpperCase() ?? "QUERY",
				),
		}),
		new IORedisInstrumentation({
			requireParentSpan: true,
			requestHook: (span, { cmdName }) =>
				span.setAttribute("db.operation.name", cmdName.toUpperCase()),
		}),
		new HttpInstrumentation({
			applyCustomAttributesOnSpan: (span, req) => {
				const template = (req as { route?: { path?: unknown } }).route?.path;
				if (typeof template === "string" && /^\/[a-z/:-]{0,70}$/.test(template))
					span.setAttribute("http.route", template);
			},
			ignoreIncomingRequestHook: (req) => req.url === "/health",
			ignoreOutgoingRequestHook: (r) => r.path === "/v1/traces",
		}),
	],
});
