import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
test("factory paths and camera", async ({ page }) => {
	const s = await start();
	try {
		for (const [width, height, fixture] of [
			[1440, 900, "cold"],
			[960, 540, "warm"],
			[390, 844, "failure"],
		] as const) {
			await page.setViewportSize({ width, height });
			await page.goto(s.url + "/?fixture=" + fixture + "&p=.72");
			await expect(page.locator("header")).toContainText("fixture");
			await expect(page.locator("footer")).toContainText(
				fixture === "warm"
					? "0 observed"
					: fixture === "failure"
						? "503"
						: "1 observed",
			);
			await page.waitForTimeout(1100);
			await page.screenshot({ path: "evidence/" + fixture + ".png" });
			expect(
				await page
					.locator("canvas")
					.evaluate((c: HTMLCanvasElement) => !!c.getContext("webgl2")),
			).toBe(true);
		}
	} finally {
		await page.close();
		await s.close();
	}
});
test("accessible fallback", async ({ page }) => {
	const s = await start();
	try {
		await page.addInitScript(() => {
			HTMLCanvasElement.prototype.getContext = () => null;
		});
		await page.goto(s.url + "/?fixture=cold");
		await expect(page.getByText(/WebGL unavailable/)).toBeVisible();
		await expect(page.locator("aside")).toContainText("Catalogue read");
	} finally {
		await page.close();
		await s.close();
	}
});
