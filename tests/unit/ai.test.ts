import { afterEach, expect, test, vi } from "vitest";
import { answer, evidence } from "../../apps/cli/src/ai";
const project = {
	name: "Test",
	files: 1,
	limited: false,
	nodes: [
		{
			name: "Orders",
			detail: "src/orders.ts",
			tags: [],
			links: [],
			kind: "api",
			methods: [
				{
					name: "createOrder",
					line: 15,
					endpoint: true,
					calls: [
						{ name: "saveOrder", line: 18, branch: "Conditional" },
						{ name: "loadSecret", line: 19 },
					],
				},
			],
		},
	],
};
const query = "how do orders work?";
const model = "test",
	key = "fake-key";
afterEach(() => vi.unstubAllGlobals());
test.each(["claude", "openai"] as const)(
	"opt-in %s answers use local citations",
	async (provider) => {
		const request = { provider, model, key, query };
		const api = vi.fn();
		vi.stubGlobal("fetch", api);
		await expect(answer(project, request)).rejects.toThrow(/confirm/);
		expect(api).not.toHaveBeenCalled();
		const result = (source: string) => {
			const text = JSON.stringify({
				summary: "Order flow",
				steps: [
					{
						title: "Create",
						detail: "Submit the order",
						action: "input",
						scene: {
							setting: "warehouse",
							subject: "parcel",alternative:"printer",
							item: "letter",
							motion: "issue",
							inscription: "Pickup",
						},
						source,
					},
				],
			});
			return Response.json(
				provider === "claude"
					? { content: [{ type: "text", text }] }
					: { output: [{ content: [{ type: "output_text", text }] }] },
			);
		};
		const data = evidence(project, query);
		expect(data[0].conditional).toEqual(["saveOrder"]);
		api.mockResolvedValueOnce(result(data[0].id));
		const reply = await answer(project, { ...request, consent: true });
		expect(reply.html).toContain("src/orders.ts:15");
		expect(JSON.stringify(reply)).not.toContain(key);
		const [url, opts] = api.mock.calls[0];
		expect(url).toBe(
			provider === "claude"
				? "https://api.anthropic.com/v1/messages"
				: "https://api.openai.com/v1/responses",
		);
		expect(
			opts.headers[provider === "claude" ? "x-api-key" : "authorization"],
		).toContain(key);
		expect(opts.body).not.toContain(key);
		expect(opts.body).not.toContain("loadSecret");
		expect(opts.redirect).toBe("error");
		api.mockResolvedValueOnce(result("unknown"));
		await expect(
			answer(project, { ...request, consent: true }),
		).rejects.toThrow(/unknown source/);
	},
);
test("unrelated questions and remote Ollama aliases cannot send metadata", async () => {
	const api = vi
		.fn()
		.mockResolvedValueOnce(Response.json({ models: [{ name: model }] }))
		.mockResolvedValueOnce(Response.json({ remote_host: "example" }));
	vi.stubGlobal("fetch", api);
	await expect(
		answer(project, { query: "unrelated", provider: "ollama", model }),
	).rejects.toThrow(/No matching/);
	expect(api).not.toHaveBeenCalled();
	await expect(
		answer(project, { query, provider: "ollama", model }),
	).rejects.toThrow(/Remote/);
	expect(api).toHaveBeenCalledTimes(2);
	expect(api.mock.calls[1][1].body).not.toContain("orders");
});
