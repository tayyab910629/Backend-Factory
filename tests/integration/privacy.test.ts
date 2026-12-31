import { test, expect } from "vitest";
import { start } from "../../dist/apps/cli/src/server";
import { request, response } from "../../dist/packages/receiver/src";
test("loopback, privacy, malformed and oversized requests", async () => {
	const s = await start("serve");
	try {
		const cookie = (await fetch(s.url)).headers
			.get("set-cookie")!
			.split(";")[0];
		const url = s.url + "/api/snapshot";
		expect((await fetch(url)).status).toBe(401);
		expect(
			(
				await fetch(url, {
					headers: { cookie, origin: "https://example.invalid" },
				})
			).status,
		).toBe(403);
		await expect(start("serve", Number(new URL(s.url).port))).rejects.toThrow();
		const send = (body: Buffer, headers = {}) =>
			fetch(s.endpoint, {
				method: "POST",
				body,
				headers: {
					"content-type": "application/x-protobuf",
					authorization: "Bearer " + s.token,
					...headers,
				},
			});
		expect(
			(await send(Buffer.alloc(1), { authorization: "wrong" })).status,
		).toBe(403);
		expect(
			(await send(Buffer.alloc(1), { "content-encoding": "gzip" })).status,
		).toBe(415);
		expect((await send(Buffer.alloc(4194305))).status).toBe(413);
		expect((await send(Buffer.from([0xff]))).status).toBe(400);
		const privateName = "<b>privateSecret</b>";
		const attributes = [
			"http.route",
			"http.url",
			"db.statement",
			"authorization",
			"http.request.header.cookie",
			"exception.message",
			"service.name",
		].map((key) => ({ key, value: { stringValue: privateName } }));
		const valid = {
			name: privateName,
			traceId: Buffer.alloc(16, 1),
			spanId: Buffer.alloc(8, 2),
			kind: 3,
			startTimeUnixNano: 2,
			endTimeUnixNano: 3,
			attributes: [
				...attributes,
				{ key: "db.system", value: { stringValue: "redis" } },
				{ key: "db.operation", value: { stringValue: "GET" } },
			],
		};
		const bytes = Buffer.from(
			request
				.encode({
					resourceSpans: [
						{
							resource: { attributes },
							scopeSpans: [
								{ spans: [valid, { ...valid, spanId: Buffer.alloc(8) }] },
							],
						},
					],
				})
				.finish(),
		);
		for (let i = 0; i < 3; i++) {
			const res = await send(bytes);
			expect(res.status).toBe(200);
			expect(
				Number(
					response.decode(new Uint8Array(await res.arrayBuffer()))
						.partialSuccess.rejectedSpans,
				),
			).toBe(1);
		}
		const data = await (await fetch(url, { headers: { cookie } })).json();
		expect(data.traces[0]).toHaveLength(1);
		expect(data.traces[0][0].label).toBe("GET");
		expect(data.traces[0][0].cacheOutcome).toBeUndefined();
		expect(JSON.stringify(data)).not.toContain("privateSecret");
		for (const route of [
			"health",
			"traces/" + valid.traceId.toString("hex") + "/export",
		]) {
			const log = await (
				await fetch(s.url + "/api/" + route, { headers: { cookie } })
			).text();
			expect(log).not.toContain("privateSecret");
		}
	} finally {
		await s.close();
	}
});
