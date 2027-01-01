import { test, expect } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
import { journeys } from "../../dist/apps/cli/src/journeys";
import { writeFileSync, mkdirSync } from "node:fs";
test("guided question selects a validated source branch and a seekable conveyor", async ({
	page,
}, info) => {
	const root = info.outputPath("sample");
	mkdirSync(root, { recursive: true });
	const config = info.outputPath("guide.json");
	const op = (name: string, kind: string, anchor: string) => ({
		name,
		kind,
		detail: "Explain " + name,
		file: "order.ts",
		method: "run",
		anchor,
	});
	writeFileSync(
		root + "/order.ts",
		"class Order { run(){\nthis.checkCart()\nthis.sendOrder()\n} }",
	);
	writeFileSync(
		config,
		JSON.stringify([
			{
				title: "Orders",
				terms: ["order"],
				steps: [
					op("Review cart", "gate", "this.checkCart("),
					op("Send order", "stamp", "this.sendOrder("),
				],
			},
		]),
	);
	const routes = journeys(config, root);
	expect(routes[0].nodes[1].line).toBe(3);
	expect(JSON.stringify(routes)).not.toContain("checkCart");
	writeFileSync(root + "/order.ts", "class Order {}");
	expect(() => journeys(config, root)).toThrow(/needs review/);
	const s = await start("serve", 0, 0, undefined, {
		name: "test",
		files: 1,
		limited: false,
		nodes: [],
		journeys: routes,
	});
	try {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto(s.url);
		await page.getByLabel("Ask about your project").fill("how do orders work?");
		await page.getByText("Find journey").click();
		await expect(page.locator("h2")).toHaveText("Review cart");
		await expect(page.locator(".story canvas")).toBeVisible();
		await page.getByRole("button", { name: "Next", exact: true }).click();
		await expect(page.locator(".reading")).toContainText("order.ts:3");
		await page.getByLabel("Seek").fill("0.1");
		await expect(page.locator("h2")).toHaveText("Review cart");
		await page.reload();
		await expect(page.locator("h2")).toHaveText("Review cart");
		await page.getByText("Source map", { exact: true }).click();
		await expect(page.locator(".story")).toHaveCount(0);
	} finally {
		await page.close();
		await s.close();
	}
});
