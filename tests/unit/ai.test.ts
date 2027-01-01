import { afterEach, expect, test, vi } from "vitest";
import { answer, evidence, cloudModels } from "../../apps/cli/src/ai";
test.each(["openai", "claude"])(
	"%s model discovery sends no question or source",
	async (provider) => {
		const api = vi
			.fn()
			.mockResolvedValueOnce(
				Response.json({ data: [{ id: "text-model" }, { id: "image-model" }] }),
			);
		vi.stubGlobal("fetch", api);
		await expect(
			cloudModels({ provider, key: "test-key", query: "private" }),
		).rejects.toThrow();
		expect(api).not.toHaveBeenCalled();
		expect(await cloudModels({ provider, key: "test-key" })).toEqual([
			"text-model",
		]);
		const [url, options] = api.mock.calls[0];
		expect(new URL(url).host).toBe(
			provider === "openai" ? "api.openai.com" : "api.anthropic.com",
		);
		expect(url).not.toContain("test-key");
		expect(options.body).toBeUndefined();
		expect(options.redirect).toBe("error");
		expect(
			options.headers[provider === "openai" ? "authorization" : "x-api-key"],
		).toContain("test-key");
	},
);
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
		const wrap = (text: string) =>
			Response.json(
				provider === "claude"
					? { content: [{ type: "text", text }] }
					: { output: [{ content: [{ type: "output_text", text }] }] },
			);
		const result = (source: string) => {
			const text = JSON.stringify({
				summary: "Order flow",
				steps: [
					{
						title: "Create",
						detail: "Submit the order",
						action: "input",
						scene: "A piece of mail drops into a tray, ringing a bell",
						source,
					},
				],
			});
			return wrap(text);
		};
		const data = evidence(project, query);
		expect(data[0].conditional).toEqual(["saveOrder"]);
		api.mockResolvedValueOnce(result(data[0].id)).mockResolvedValueOnce(
			wrap(
				JSON.stringify({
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
			),
		);
		const reply = await answer(project, { ...request, consent: true });
		expect(api.mock.calls[1][1].body).not.toContain("src/orders.ts");
		expect(reply.storyboard[0]).toContain("Q40 65 85 40");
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

test("nested UI handlers expose constrained actions without arbitrary argument text", async () => {
	const { discover } = await import("../../apps/cli/src/discover");
	const fs = await import("node:fs");
	const dir = fs.mkdtempSync(
		(await import("node:os")).tmpdir() + "/bf-ui-test-",
	);
	const file = dir + "/order.tsx";
	try {
		fs.writeFileSync(
			file,
			`export function Delivery({address,choice}){
 const hasAddress=Boolean(address);
 const handleDelivery=()=>{if(!hasAddress && choice==="save-new"){onCreateAddress();return;}onDelivery();}
 return hasAddress ? <button onClick={()=>setRoute("existing")}/> :
 <><button onClick={()=>setRoute("save-new")}/><button onClick={()=>setRoute("temporary")}/></>;
}
export function Orders(){
 return useMemo(()=>{
 const selectOrder=(item)=>{
 if(!item.hasSpace) return setWarning("confidential text");
 setMethod("pickup");
 const submit=item.deliveryStatus==="order_failed"?retryOrder:startOrder;
 fetchOrderQuote(item.id);
 if(item.provider==="example" && item.reviewUrl)window.location.href=item.reviewUrl;
 window.location.assign("https://example.test/confidential");
 }
 return <button onClick={selectOrder}>Review</button>;
 },[])
}`,
		);
		const records = evidence(discover(dir, true), "select order");
		const ui = evidence(discover(dir, true), "delivery address");
		expect(ui.find((r) => r.method === "Delivery")?.uiSignals).toEqual(
			expect.arrayContaining([
				"hasAddress means truthy(address)",
				"requires hasAddress -> setRoute(existing)",
				"requires NOT (hasAddress) -> setRoute(save-new)",
				"requires NOT (hasAddress) -> setRoute(temporary)",
			]),
		);
		expect(ui.find((r) => r.method === "handleDelivery")?.uiSignals).toContain(
			"requires (NOT (hasAddress) AND choice=save-new) -> onCreateAddress",
		);
		const handler = records.find((r) => r.method === "selectOrder");
		expect(handler?.uiSignals).toEqual(
			expect.arrayContaining([
				"hasSpace",
				"setMethod(pickup)",
				"bound tap handler",
				"fetchOrderQuote",
				"when deliveryStatus=order_failed -> retryOrder else startOrder",
				"requires (provider=example AND reviewUrl) -> browser redirect via reviewUrl",
			]),
		);
		expect(JSON.stringify(records)).not.toContain("confidential");
	} finally {
		fs.unlinkSync(file);
		fs.rmdirSync(dir);
	}
});
