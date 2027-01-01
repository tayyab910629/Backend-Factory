import { guide } from "./guide";
import type { Project } from "../../../packages/core/src/map";
import { save, readArchive } from "../../../packages/core/src/archive";
import { History } from "../../../packages/core/src";
import Fastify from "fastify";
import serve from "@fastify/static";
import { randomBytes } from "node:crypto";
import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import path from "node:path";
import { receiver } from "../../../packages/receiver/src";

const secret = () => randomBytes(32).toString("hex");
export async function start(
	mode = "demo",
	uiPort = 0,
	otlpPort = 0,
	archive?: ReturnType<typeof readArchive>,
	project?: Project,
) {
	const token = secret(),
		demoKey = secret(),
		session = secret(),
		host = "127.0.0.1";
	let revision = 0,
		child: ChildProcess | undefined,
		demo = "";
	const history = new History();
	const { app, stats } = receiver(token, (o) => {
		history.add(o);
		revision = history.revision;
	});
	if (archive) {
		for (const o of archive.operations) history.add(o, Date.now() - 6000);
		history.records.get(archive.operations[0].traceId)!.truncated =
			archive.truncated;
		revision = history.revision;
	}
	const endpoint = archive
		? "offline"
		: (await app.listen({ port: otlpPort, host })) + "/v1/traces";
	const ui = Fastify({ bodyLimit: 8192 });
	const clients = new Set<import("http").ServerResponse>();
	let sent = 0;
	const timer = setInterval(() => {
		if (sent === revision) return;
		sent = revision;
		for (const c of clients) {
			if (c.writableNeedDrain) {
				c.destroy();
				continue;
			}
			c.write("data: " + revision + "\n\n");
		}
	}, 100);
	ui.addHook("onRequest", async (req, res) => {
		const addr = host + ":" + req.socket.localPort;
		if (
			req.headers.host !== addr ||
			((req.method !== "GET" || req.headers.origin) &&
				req.headers.origin !== "http://" + addr)
		)
			return res.code(403).send();
		res
			.header(
				"Content-Security-Policy",
				"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
			)
			.header("Cache-Control", "no-store")
			.header("X-Frame-Options", "DENY")
			.header("Referrer-Policy", "no-referrer");
		const cookie = "bf" + req.socket.localPort + "=" + session;
		if (req.headers["sec-fetch-site"] === "cross-site")
			return res.code(403).send();
		if (req.url === "/" || req.url.startsWith("/?"))
			res.header(
				"Set-Cookie",
				cookie + "; HttpOnly; SameSite=Strict; Path=/api",
			);
		else if (
			req.url.startsWith("/api") &&
			!req.headers.cookie?.split("; ").includes(cookie)
		)
			return res.code(401).send();
	});
	ui.register(serve, { root: path.resolve(__dirname, "../../../ui") });
	if (project) {
		ui.get("/api/project", async () => project);
		if (project.ai) {
			const {
				answer,
				request,
				AIError,
				localModels,
				cloudModels,
				providerKeys,
				evidence,
			} = await import("./ai");
			let busy = false;
			// Keep only the last few private previews. Never serve source or generated code.
			const previews = new Map<string, string>();
			ui.get("/api/ai/preview/:id", async (req, res) => {
				const html = previews.get((req.params as { id: string }).id);
				if (!html)
					return res
						.code(404)
						.send("Preview expired. Ask again to refresh it.");
				return res
					.type("text/html; charset=utf-8")
					.header("X-Frame-Options", "SAMEORIGIN")
					.header(
						"Content-Security-Policy",
						"sandbox allow-scripts; default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
					)
					.send(html);
			});
			ui.get("/api/ai/config", async () => {
				const keys = providerKeys();
				return { openai: !!keys.openai, claude: !!keys.claude };
			});
			ui.post("/api/ai/models", async (req, res) => {
				try {
					return { models: await cloudModels(req.body) };
				} catch (e) {
					return res.code(502).send({
						error:
							e instanceof AIError
								? e.message
								: "Model list unavailable. Enter a model ID.",
					});
				}
			});
			ui.get("/api/ai/models", async (_, res) => {
				try {
					return { models: await localModels() };
				} catch {
					return res.code(503).send({
						error: "Start Ollama on this computer and refresh models.",
					});
				}
			});
			ui.post("/api/ai/preview", async (req, res) => {
				const q = request.shape.query.safeParse((req.body as any)?.query);
				if (!q.success)
					return res.code(400).send({ error: "Enter a question." });
				return { question: q.data, methods: evidence(project, q.data) };
			});
			ui.post("/api/ai/ask", async (req, res) => {
				const data = request.safeParse(req.body);
				if (!data.success)
					return res
						.code(400)
						.send({ error: "Check your model, key and question." });
				if (busy)
					return res.code(429).send({ error: "Another question is running." });
				busy = true;
				const abort = new AbortController();
				res.raw.once("close", () => abort.abort());
				const streaming = req.headers.accept === "application/x-ndjson";
				if (streaming) {
					res.hijack();
					for (const [name, value] of Object.entries(res.getHeaders()))
						if (value !== undefined) res.raw.setHeader(name, value);
					res.raw.setHeader("content-type", "application/x-ndjson");
					res.raw.flushHeaders();
				}
				const send = (data: object) => {
					if (streaming && !res.raw.destroyed)
						res.raw.write(JSON.stringify(data) + "\n");
				};
				const heartbeat = streaming
					? setInterval(() => send({ alive: true }), 15000)
					: null;
				try {
					if (
						data.data.provider !== "ollama" &&
						!data.data.key &&
						data.data.consent
					)
						data.data.key = providerKeys()[data.data.provider];
					const result = await answer(
						project,
						data.data,
						abort.signal,
						(message) => send({ progress: message }),
					);
					const id = secret();
					if (previews.size >= 3)
						previews.delete(previews.keys().next().value!);
					previews.set(id, result.html);
					const payload = { ...result, previewUrl: "/api/ai/preview/" + id };
					if (!streaming) return payload;
					send({ result: payload });
				} catch (e) {
					const problem = {
						error:
							e instanceof AIError
								? e.message
								: "Unable to read the provider response.",
					};
					if (!streaming) return res.code(502).send(problem);
					send(problem);
				} finally {
					if (heartbeat) clearInterval(heartbeat);
					if (streaming) res.raw.end();
					busy = false;
				}
			});
		}
		let next = 0;
		if (project.provider)
			ui.post("/api/guide", async (req, res) => {
				const query = (req.body as any)?.query;
				if (typeof query !== "string" || !query.trim() || query.length > 256)
					return res.code(400).send();
				if (Date.now() < next) return res.code(429).send();
				next = Date.now() + 5000;
				try {
					return { index: await guide(project, query) };
				} catch {
					return res.code(502).send();
				}
			});
	}
	ui.get("/api/health", async () => ({
		...stats,
		age: stats.last ? Date.now() - stats.last : null,
	}));
	ui.get("/api/snapshot", async (req) => {
		const records = [...history.records.values()].reverse();
		const compact = (req.query as { view?: string }).view === "recent";
		const limit = Math.max(
			20,
			Math.min(200, Number((req.query as { limit?: string }).limit) || 20),
		);
		const visible = compact
			? records.filter(
					(r, i) => i < limit || history.pins.has(r.ops[0].traceId),
				)
			: records;
		return {
			mode,
			project: !!project,
			source: archive?.source,
			recordingState: archive?.state,
			evicted: history.evicted,
			revision,
			retained: records.length,
			issue: stats.issue,
			dropped: history.dropped,
			topology: [
				...new Set(
					visible.flatMap((r) => r.ops.map((o) => o.service + "/" + o.role)),
				),
			],
			traces: visible.map((r) => r.ops),
			meta: visible.map(({ first, last, truncated }) => ({
				first,
				last,
				truncated,
			})),
		};
	});
	ui.get(
		"/api/traces/:id",
		async (req) => history.get((req.params as { id: string }).id) ?? null,
	);
	ui.get("/api/traces/:id/export", async (req, res) => {
		const id = (req.params as { id: string }).id,
			r = history.records.get(id);
		if (!r) return res.code(404).send();
		const version = (req.query as { revision?: string }).revision;
		if (version && version !== history.get(id)?.revision)
			return res.code(409).send({
				error: "A newer revision is available. Review it before exporting.",
			});
		return res
			.header("Content-Disposition", 'attachment; filename="request.bf.json"')
			.send(
				save(
					r.ops,
					archive?.source ?? mode,
					r.truncated,
					archive?.state ?? history.get(id)!.state,
				),
			);
	});
	ui.post("/api/pins", async (req, res) => {
		if (
			!Array.isArray(req.body) ||
			req.body.length > 2 ||
			!req.body.every((k) => history.records.has(k))
		)
			return res.code(400).send();
		history.pins = new Set(req.body);
		return { ok: true };
	});
	ui.post("/api/clear", async () => {
		history.records.clear();
		history.count = 0;
		history.evicted = 0;
		history.dropped = 0;
		history.pins.clear();
		revision = ++history.revision;
		return { ok: true };
	});
	ui.get("/api/events", (req, res) => {
		if (clients.size >= 16) return res.code(503).send();
		res.hijack();
		const stream = res.raw;
		stream.writeHead(200, {
			"Content-Type": "text/event-stream",
			"Cache-Control": "no-cache",
		});
		stream.write("data: " + revision + "\n\n");
		clients.add(stream);
		stream.on("close", () => clients.delete(stream));
	});
	let busy = false,
		warm = false;
	if (mode === "demo")
		ui.post("/api/demo/:name", async (req, res) => {
			const { name } = req.params as { name: string };
			if (!["cold", "warm", "failure", "reset"].includes(name))
				return res.code(404).send();
			if (busy || (name === "warm" && !warm)) return res.code(409).send();
			busy = true;
			try {
				if (name === "cold" || name === "reset") {
					warm = false;
					const ready = once(child!, "message", {
						signal: AbortSignal.timeout(2000),
					});
					child!.send("reset");
					await ready;
				}
				if (name === "reset") return { reset: true };
				const r = await fetch(demo + "/products", {
					signal: AbortSignal.timeout(5000),
					headers: { scenario: name, authorization: "Bearer " + demoKey },
				});
				if (name === "cold") warm = r.ok;
				return { status: r.status, items: await r.json() };
			} finally {
				busy = false;
			}
		});
	async function close() {
		clearInterval(timer);
		for (const c of clients) c.end();
		if (child?.connected) child.disconnect();
		await Promise.all([app.close(), ui.close()]);
	}
	try {
		const url = await ui.listen({ port: uiPort, host });
		if (mode === "demo") {
			child = fork(path.resolve(__dirname, "../../demo/src/index.js"), [], {
				env: {
					...Object.fromEntries(
						Object.entries(process.env).filter(
							([k]) =>
								!/^OTEL_|^NODE_OPTIONS$|^BF_(OPENAI_KEY|ANTHROPIC_KEY)$/i.test(
									k,
								),
						),
					),
					BF_DEMO: demoKey,
					BF_ENDPOINT: endpoint,
					BF_TOKEN: token,
				},
			});
			const [addr] = await Promise.race([
				once(child, "message"),
				once(child, "exit").then(() => {
					throw Error("Demo stopped");
				}),
			]);
			demo = "http://" + host + ":" + addr.port;
		}
		return { url, endpoint, token, close };
	} catch (e) {
		await close();
		throw e;
	}
}
