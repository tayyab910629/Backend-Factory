import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import { request } from "../../dist/packages/receiver/src";
test("untrusted labels never appear in browser history, DOM or SSE", async ({
	page,
}) => {
	const s = await start("serve");
	try {
		const sentinel = "PRIVATE-PAYLOAD-4092";
		const logs: string[] = [];
		page.on("console", (m) => logs.push(m.text()));
		await page.goto(s.url);
		await expect(page.locator("header")).toContainText("serve");
		const events = await page.request.get(s.url + "/api/health");
		expect(events.status()).toBe(200);
		const event = page.evaluate(
			() =>
				new Promise<string>((resolve) => {
					const stream = new EventSource("/api/events");
					stream.onmessage = (e) => {
						if (e.data !== "0") {
							resolve(e.data);
							stream.close();
						}
					};
				}),
		);
		const span = {
			traceId: Buffer.alloc(16, 2),
			spanId: Buffer.alloc(8, 1),
			name: sentinel,
			kind: 2,
			startTimeUnixNano: 1,
			endTimeUnixNano: 5000,
			attributes: [
				"http.url",
				"http.route",
				"db.statement",
				"http.request.header.authorization",
			].map((key) => ({
				key,
				value: { stringValue: "<script>" + sentinel + "</script>" },
			})),
		};
		await fetch(s.endpoint, {
			method: "POST",
			headers: {
				authorization: "Bearer " + s.token,
				"content-type": "application/x-protobuf",
			},
			body: request
				.encode({ resourceSpans: [{ scopeSpans: [{ spans: [span] }] }] })
				.finish(),
		});
		await expect(page.locator("footer")).toContainText("Request");
		await page.getByText("Inspector").click();
		await page.waitForTimeout(900);
		await page.screenshot({ path: "evidence/privacy.png" });
		const values = [
			...logs,
			await event,
			page.url(),
			await page.content(),
			await page.evaluate(() => JSON.stringify(history.state)),
		];
		for (const value of values) {
			expect(value).not.toContain(sentinel);
			expect(value).not.toContain(s.token);
		}
	} finally {
		await page.close();
		await s.close();
	}
});
