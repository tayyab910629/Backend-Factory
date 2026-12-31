import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
test("examine a real request from each camera and seek back to contact", async ({
	page,
}) => {
	const s = await start();
	try {
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(s.url);
		const load = () =>
			page.getByRole("button", { name: "Load products" }).click();
		await load();
		await expect(page.locator("footer")).toContainText("Cache miss");
		const frame = async (view: string, p: number, file: string) => {
			await page.getByLabel("Seek").fill(String(p));
			await page.getByLabel("Camera view").selectOption(view);
			await page.waitForTimeout(950);
			await page.screenshot({ path: "evidence/" + file + ".png" });
		};
		await frame("press", 0.25, "press");
		await frame("drive", 0.184, "drive");
		await frame("store", 0.62, "hoist");
		await frame("return", 1, "dial");
		await frame("press", 0.25, "press-repeat");
		await frame("", 0.725, "depot");
		await load();
		await expect(page.locator("footer")).toContainText("Cache hit");
		await frame("cache", 0.58, "drum");
		await page.keyboard.press("Tab");
		await page.getByRole("button", { name: "Fit", exact: true }).click();
		await expect(page.getByLabel("Camera view")).toHaveValue("");
		expect(errors).toEqual([]);
	} finally {
		await page.close();
		await s.close();
	}
});
