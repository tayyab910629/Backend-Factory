import { test, expect } from "vitest";
import { start } from "../../dist/apps/cli/src/server";
test("no exports means no traffic", async () => {
	process.env.BF_DISABLE = "1";
	const s = await start();
	delete process.env.BF_DISABLE;
	try {
		const cookie = (await fetch(s.url)).headers
			.get("set-cookie")!
			.split(";")[0];
		const headers = { cookie, origin: s.url };
		expect(
			(
				await (
					await fetch(s.url + "/api/demo/cold", { headers, method: "POST" })
				).json()
			).status,
		).toBe(200);
		await new Promise((r) => setTimeout(r, 500));
		expect(
			(await (await fetch(s.url + "/api/snapshot", { headers })).json()).traces,
		).toEqual([]);
	} finally {
		await s.close();
	}
});
