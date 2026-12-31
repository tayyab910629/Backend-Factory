import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import { readArchive } from "../../dist/packages/core/src/archive";
import fs from "node:fs";
test("compare, export and reopen without traffic", async ({ page }) => {
	const s = await start();
	let offline;
	try {
		await page.goto(s.url);
		const click = (name: string) =>
			page.getByRole("button", { name, exact: true }).click();
		for (const result of ["miss", "hit"]) {
			await click("Load products");
			await expect(page.locator("footer")).toContainText("Cache " + result);
			await expect(page.locator("footer")).toContainText("settled");
		}
		const before = await (
			await page.request.get(s.url + "/api/snapshot")
		).json();
		await click("Compare");
		await expect(page.locator("footer")).toContainText("Store calls 1 → 0");
		await click("Pause");
		await page.getByLabel("Seek").fill("0.72");
		await page.waitForTimeout(300);
		await page.screenshot({ path: "evidence/compare.png" });
		await click("Normalised");
		await click("Exit compare");
		const after = await (
			await page.request.get(s.url + "/api/snapshot")
		).json();
		expect(after.revision).toBe(before.revision);
		const original = before.traces[1][0].traceId;
		const bytes = await (
			await page.request.get(s.url + "/api/traces/" + original + "/export")
		).body();
		expect(bytes.toString()).not.toContain(original);
		fs.writeFileSync("evidence/cold.bf.json", bytes);
		offline = await start("saved", 0, 0, readArchive(bytes));
		expect(offline.endpoint).toBe("offline");
		await page.goto(offline.url);
		await expect(page.locator("footer")).toContainText("Cache miss");
		await click("Follow");
		await page.getByLabel("Seek").fill("0.45");
		await expect(page.getByLabel("Seek")).toHaveValue("0.45");
	} finally {
		await page.close();
		await s.close();
		await offline?.close();
	}
});
