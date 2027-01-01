import { expect, test } from "@playwright/test";
import { start } from "../../dist/apps/cli/src/server";
test("cloud preview stays local and keys clear between providers", async ({
	page,
}) => {
	const s = await start("serve", 0, 0, undefined, {
		name: "example",
		limited: false,
		ai: true,
		files: 1,
		nodes: [
			{
				name: "orders",
				kind: "api",
				detail: "orders.ts",
				tags: [],
				links: [],
				methods: [{ name: "createOrder", line: 5, endpoint: true, calls: [] }],
			},
		],
	});
	try {
		await page.route("**/api/ai/models", (r) =>
			r.fulfill({
				json: {
					models:
						r.request().method() === "POST" ? ["text-1", "text-2"] : ["local"],
				},
			}),
		);
		let sends = 0;
		await page.route("**/api/ai/ask", (r) => {
			sends++;
			return r.fulfill({ status: 401, json: { error: "Key rejected" } });
		});
		await page.goto(s.url);
		await page.getByText("Ask AI", { exact: true }).click();
		const dialog = page.locator("dialog.askPanel");
		await dialog.getByLabel("Provider", { exact: true }).selectOption("claude");
		await dialog.getByLabel("API key").fill("test-key");
		await dialog.getByText("Load models").click();
		await dialog
			.getByRole("combobox", { name: "Model", exact: true })
			.selectOption("text-2");
		await expect(dialog.getByLabel("Model", { exact: true })).toHaveValue(
			"text-2",
		);
		await dialog.getByText("Enter model ID").click();
		await dialog.getByLabel("Model", { exact: true }).fill("test");
		await dialog.locator("textarea").fill("how do orders work?");
		await dialog.getByText("Review request").click();
		await expect(dialog.locator("pre")).toContainText("createOrder");
		await expect(dialog.locator("pre")).not.toContainText("test-key");
		expect(sends).toBe(0);
		const send = dialog.getByText("Send question", { exact: true });
		await expect(send).toBeDisabled();
		await dialog.getByRole("checkbox").check();
		await send.click();
		await expect(dialog.getByRole("alert")).toHaveText("Key rejected");
		await expect(send).toBeDisabled();
		expect(sends).toBe(1);
		await dialog.getByLabel("Provider", { exact: true }).selectOption("openai");
		await expect(dialog.getByLabel("API key")).toHaveValue("");
		await dialog.getByLabel("API key").fill("temporary");
		await page.keyboard.press("Escape");
		await page.getByText("Ask AI", { exact: true }).click();
		await expect(dialog.getByLabel("API key")).toHaveValue("");
		await page.setViewportSize({ width: 390, height: 844 });
		expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
			true,
		);
	} finally {
		await page.close();
		await s.close();
	}
});
