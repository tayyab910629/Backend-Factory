import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import { fixture } from "../../packages/contracts/src";
test("distinct secondary services render on fixed transfer bays", async ({
	page,
}) => {
	const operations = fixture("parallel");
	operations[2].service = "inventory";
	operations[3].service = "shipping";
	const s = await start("saved", 0, 0, {
		schema: 1,
		source: "fixture",
		state: "settled",
		truncated: false,
		operations,
	});
	try {
		await page.goto(s.url);
		await page.getByLabel("Seek").fill("0.3");
		await page.waitForTimeout(900);
		await page.screenshot({ path: "evidence/services.png" });
		await page.getByText("Inspector").click();
		await expect(page.locator("aside")).toContainText("shipping");
		await expect(page.locator("aside")).toContainText("inventory");
	} finally {
		await page.close();
		await s.close();
	}
});
