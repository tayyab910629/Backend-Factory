import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import { request } from "../../dist/packages/receiver/src";
test("compare selects each real canvas, pins timeline and never replays HTTP", async ({
	page,
}) => {
	const s = await start();
	try {
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto(s.url);
		const click = (name: string) =>
			page.getByRole("button", { name, exact: true }).click();
		const snapshot = async () =>
			(await page.request.get(s.url + "/api/snapshot")).json();
		for (const n of [1, 2, 3]) {
			await click(n === 2 ? "Cold run" : "Load products");
			await expect(page.locator("nav")).toContainText("Requests " + n);
			await expect(page.locator("footer")).toContainText("settled");
		}
		const before = await snapshot();
		const [hit, cold, older] = before.traces.map((t) => t[0].traceId);
		await click("Compare");
		await page.getByLabel("Seek").fill("0.5");
		const inspect = async (
			i: number,
			view: string,
			id: string,
			label: string,
		) => {
			await page.getByLabel("Camera view").selectOption(view);
			const canvas = page.locator("canvas").nth(i);
			await page.waitForTimeout(350);
			const rect = (await canvas.boundingBox())!;
			await page.mouse.click(
				rect.x + rect.width * 0.5,
				rect.y + rect.height * 0.5,
			);
			const panel = page.locator("aside.right");
			await expect(panel).toContainText(id);
			await expect(panel).toContainText(i ? "Comparison" : "Baseline");
			await expect(
				panel.locator("button[aria-pressed=true]").first(),
			).toContainText(label);
			await expect(panel.locator("a[download]")).toHaveAttribute(
				"href",
				new RegExp(id),
			);
			await expect(page.locator(".view[data-active=true]")).toHaveAttribute(
				"data-trace",
				id,
			);
			await click("Inspector");
		};
		await inspect(0, "press", cold, "GET /products");
		await inspect(1, "press", hit, "GET /products");
		await inspect(0, "store", cold, "Catalogue read");
		await inspect(1, "cache", hit, "hit");
		await expect(page.locator("canvas").nth(1)).toHaveAttribute(
			"data-machine",
			/direct/,
		);
		await page.getByLabel("Baseline").selectOption(older);
		await inspect(0, "store", older, "Catalogue read");
		expect((await snapshot()).revision).toBe(before.revision);
		await click("Exit compare");
		await page.locator("footer .ops button").first().click();
		for (let i = 0; i < 2; i++)
			await page.request.post(s.url + "/api/demo/cold", {
				headers: { origin: s.url },
			});
		await expect(page.locator("nav")).toContainText("Requests 5");
		await expect(page.locator("aside.right")).toContainText(older);
		const op = before.traces[2].find((o) => o.kind === "SERVER");
		const body = request
			.encode({
				resourceSpans: [
					{
						scopeSpans: [
							{
								spans: [
									{
										traceId: Buffer.from(older, "hex"),
										spanId: Buffer.alloc(8, 42),
										parentSpanId: Buffer.from(op.spanId, "hex"),
										kind: 1,
										startTimeUnixNano: op.startNs,
										endTimeUnixNano: op.endNs,
									},
								],
							},
						],
					},
				],
			})
			.finish();
		await fetch(s.endpoint, {
			method: "POST",
			body,
			headers: {
				authorization: "Bearer " + s.token,
				"content-type": "application/x-protobuf",
			},
		});
		await expect(page.getByText(/New revision available/)).toBeVisible();
		await expect(page.locator("aside.right")).not.toContainText(
			"2a2a2a2a2a2a2a2a",
		);
		await page.getByText(/New revision available/).click();
		await expect(page.locator("aside.right")).toContainText("2a2a2a2a2a2a2a2a");
	} finally {
		await page.close();
		await s.close();
	}
});
test("mechanical poses and pixel changes on rewind", async ({ page }) => {
	const s = await start("serve");
	try {
		await page.emulateMedia({ reducedMotion: "reduce" });
		for (const [mode, expected] of [
			["cold", /miss.*warehouse.*gate/],
			["warm", /hit.*direct.*drawer/],
			["failure", /idle.*warehouse.*server.*database/],
		] as const) {
			await page.goto(
				s.url + "/?fixture=" + mode + "&p=" + (mode === "failure" ? 1 : 0.075),
			);
			const canvas = page.locator("canvas");
			await expect(canvas).toHaveAttribute("data-machine", expected);
			if (mode === "failure") continue;
			await page.getByLabel("Camera view").selectOption("cache");
			const pixels = async () => {
				await page.waitForTimeout(300);
				return canvas.evaluate((c: HTMLCanvasElement) => {
					const sample = document.createElement("canvas");
					sample.width = 100;
					sample.height = 80;
					const ctx = sample.getContext("2d")!;
					ctx.drawImage(c, 0, 0, 100, 80);
					return Array.from(ctx.getImageData(0, 0, 100, 80).data);
				});
			};
			const a = await pixels();
			const diff = (b: number[]) =>
				b.reduce((sum, v, i) => sum + Math.abs(a[i] - v), 0) / b.length;
			await page.getByLabel("Seek").fill(".9");
			expect(diff(await pixels())).toBeGreaterThan(0.2);
			await page.getByLabel("Seek").fill(".075");
			expect(diff(await pixels())).toBeLessThan(0.15);
		}
	} finally {
		await page.close();
		await s.close();
	}
});
