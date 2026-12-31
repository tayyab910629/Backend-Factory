import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
test("offline, reduced motion, reconnect, keyboard and clear", async ({
	page,
}) => {
	const s = await start();
	const unexpected: string[] = [];
	try {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.route("**/*", (route) => {
			if (
				route
					.request()
					.url()
					.startsWith(s.url + "/")
			)
				return route.continue();
			unexpected.push(route.request().url());
			return route.abort();
		});
		await page.goto(s.url);
		await page.getByRole("button", { name: "Load products" }).click();
		await expect(page.locator("footer")).toContainText("Cache miss");
		await page.reload();
		await expect(page.locator("footer")).toContainText("Cache miss");
		await expect(page.getByLabel("Seek")).toHaveValue("0");
		await page.keyboard.press("ArrowRight");
		expect(Number(await page.getByLabel("Seek").inputValue())).toBeGreaterThan(
			0,
		);
		await page.keyboard.press("Space");
		await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
		await page.getByText(/Requests 1/).click();
		await page.getByText("Clear session").click();
		await expect(page.locator("footer")).toContainText("Waiting");
		expect(unexpected).toEqual([]);
	} finally {
		await page.close();
		await s.close();
	}
});
