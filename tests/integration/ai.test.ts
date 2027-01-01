import { test, expect, vi } from "vitest";
import { start } from "../../dist/apps/cli/src/server";

test("server keys stay private during model selection and streamed guide creation", async () => {
	const key = "private-test-only";
	const http = globalThis.fetch;
	const s = await start("serve", 0, 0, undefined, {
		name: "shop",
		ai: true,
		files: 1,
		limited: false,
		nodes: [
			{
				name: "order",
				detail: "orders.ts",
				kind: "api",
				links: [],
				tags: [],
				methods: [{ name: "createOrder", line: 8, endpoint: true, calls: [] }],
			},
		],
	});
	try {
		const cookie = (await http(s.url)).headers.get("set-cookie")!.split(";")[0];
		const headers = {
			cookie,
			origin: s.url,
			"content-type": "application/json",
			accept: "application/x-ndjson",
		};
		const post = (route: string, payload: unknown) =>
			http(s.url + "/api/ai/" + route, {
				method: "POST",
				headers,
				body: JSON.stringify(payload),
			});
		vi.stubEnv("OPENAI_API_KEY", key);
		const fs = (await import("node:fs")).default;
		const stat = fs.lstatSync;
		vi.spyOn(fs, "lstatSync").mockImplementation(((
			file: string,
			...opts: unknown[]
		) => {
			if (String(file).endsWith(".env")) throw Error("No local overrides");
			return Reflect.apply(stat, fs, [file, ...opts]);
		}) as typeof stat);
		const wrap = (obj: unknown) =>
			Response.json({
				output: [
					{ content: [{ type: "output_text", text: JSON.stringify(obj) }] },
				],
			});
		const provider = vi
			.fn()
			.mockResolvedValueOnce(Response.json({ data: [{ id: "example" }] }))
			.mockResolvedValueOnce(
				wrap({
					summary: "Order",
					steps: [
						{
							source: "createOrder@0",
							title: "Open",
							detail: "Create an order",
							action: "input",
							scene: "Basket fills",
						},
					],
				}),
			)
			.mockResolvedValueOnce(
				wrap({
					layers: [
						{
							svg: '<rect width="100" height="70" fill="url(#ivory)"/>',
							motion: "still",
							dx: 0,
							dy: 0,
							delay: 0,
							duration: 0,
						},
						{
							svg: '<path d="M20 40 Q40 65 85 40" stroke="#204065"/>',
							motion: "reach",
							dx: 35,
							dy: 40,
							delay: 0,
							duration: 1.5,
						},
						{
							svg: '<circle cx="60" cy="60" r="12"/>',
							motion: "pulse",
							dx: 0,
							dy: 0,
							delay: 0.5,
							duration: 0.6,
						},
						{
							svg: '<text x="30" y="60">Done</text>',
							motion: "reveal",
							dx: 0,
							dy: 0,
							delay: 0.6,
							duration: 0.8,
						},
					],
				}),
			);
		vi.stubGlobal("fetch", provider);
		const config = await (
			await http(s.url + "/api/ai/config", { headers })
		).json();
		expect(config.openai).toBe(true);
		expect(JSON.stringify(config)).not.toContain(key);
		expect(
			await (await post("models", { provider: "openai", key: "" })).json(),
		).toEqual({ models: ["example"] });
		const input = {
			provider: "openai",
			model: "example",
			query: "create order",
		};
		expect(await (await post("ask", input)).text()).toMatch(/confirm/);
		expect(provider).toHaveBeenCalledTimes(1);
		const output = await (
			await post("ask", { ...input, consent: true })
		).text();
		expect(output).not.toContain(key);
		expect(output).toContain("Drawing 1 of 1");
		expect(output).toContain("orders.ts:8");
		expect(provider).toHaveBeenCalledTimes(3);
		expect(
			provider.mock.calls.every(
				([, o]) => o.headers.authorization === "Bearer " + key,
			),
		).toBe(true);
	} finally {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		await s.close();
	}
});
