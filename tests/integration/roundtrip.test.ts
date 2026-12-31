import { test, expect } from "vitest";
import { start } from "../../dist/apps/cli/src/server";
import { save } from "../../packages/core/src/archive";
import { fixture } from "../../packages/contracts/src";
test("offline collecting fixtures keep provenance through HTTP export", async () => {
	const archive = save(fixture("cold"), "fixture", false, "collecting");
	const s = await start("saved", 0, 0, archive);
	try {
		const cookie = (await fetch(s.url)).headers
			.get("set-cookie")!
			.split(";")[0];
		const url =
			s.url + "/api/traces/" + archive.operations[0].traceId + "/export";
		expect(
			await (await fetch(url, { headers: { cookie } })).json(),
		).toMatchObject({
			source: "fixture",
			state: "collecting",
			truncated: false,
		});
		expect(
			(await fetch(url + "?revision=1-0", { headers: { cookie } })).status,
		).toBe(409);
	} finally {
		await s.close();
	}
});
