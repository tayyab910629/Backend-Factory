import { writeFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import {
	capture,
	projectTrace,
} from "../../skills/backend-factory/scripts/recording.mjs";
test("real HTTP and OTLP", async ({ page }) => {
	const s = await start();
	try {
		page.on("pageerror", (e) => console.error(e.message));
		await page.goto(s.url, { waitUntil: "domcontentloaded" });
		const response = page.waitForResponse((r) => r.url().endsWith("/cold"));
		await page.getByRole("button", { name: "Load products" }).click();
		expect((await response).status()).toBe(200);
		await expect(page.locator("body")).toContainText("Catalogue read");
		const { traces } = await (
			await page.request.get(s.url + "/api/snapshot")
		).json();
		expect(traces.length).toBe(1);
		const ops = traces[0],
			root = ops.find((o: any) => o.kind === "SERVER");
		expect(root.httpStatus).toBe(200);
		const entries = await capture(s.url);
		expect(entries).toHaveLength(1);
		expect(entries[0].traceId).toBe(root.traceId);
		const recording = projectTrace(await capture(s.url, root.traceId));
		expect(recording.source).toBe("demo");
		expect(recording.spans.length).toBe(ops.length);
		expect(recording.spans.some((span) => span.cacheOutcome === "miss")).toBe(
			true,
		);
		expect(JSON.stringify(recording)).not.toContain(root.traceId);
		expect(root.label).toBe("GET /products");
		expect(ops.find((o: any) => o.label === "Catalogue read").parentId).toBe(
			root.spanId,
		);
		expect(ops.every((o: any) => o.traceId === root.traceId)).toBeTruthy();
		expect(ops.some((o) => o.cacheOutcome === "miss")).toBe(true);
		expect(ops.some((o) => o.label === "SET")).toBe(true);
		await page.screenshot({ path: "evidence/request.png" });
		await page.getByRole("button", { name: "Load products" }).click();
		await expect(page.locator("footer")).toContainText("Cache hit");
		const both = (
			await (await page.request.get(s.url + "/api/snapshot")).json()
		).traces;
		expect(both[0].filter((o) => o.role === "database")).toHaveLength(0);
		writeFileSync(
			"evidence/comparison.json",
			JSON.stringify(
				both.map((t) =>
					t.map(
						({ label, cacheOutcome, status, httpStatus, startNs, endNs }) => ({
							label,
							cacheOutcome,
							status,
							httpStatus,
							durationMs: Number(BigInt(endNs) - BigInt(startNs)) / 1e6,
						}),
					),
				),
				null,
				2,
			),
		);
		await page.getByText("Fail lookup").click();
		await expect(page.locator("footer")).toContainText("503");
		const failed = (
			await (await page.request.get(s.url + "/api/snapshot")).json()
		).traces[0];
		expect(
			failed.some((o) => o.role === "database" && o.status === "ERROR"),
		).toBe(true);
	} finally {
		await page.close();
		await s.close();
	}
});
