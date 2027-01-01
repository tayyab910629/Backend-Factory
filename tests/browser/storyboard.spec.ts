import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
	subjects,
	items,
	motions,
	settings,
} from "../../dist/apps/cli/src/answerGuide";

test("model-directed scenes play offline with isolated source inspection", async ({
	page,
}, info) => {
	const scenes = subjects.map((subject: string, i: number) => ({
		subject,
		item: items[i % items.length],
		motion: motions[i % motions.length],
		setting: settings[i % settings.length],
		inscription: "<unsafe>&",
	}));
	const nodes = scenes.map((_: unknown, i: number) => ({
		method: "run" + i,
		name: "Step " + i,
		file: "src/order.ts",
		line: i + 1,
		detail: "An inferred action",
	}));
	const args = [
		{
			title: "Order </script><script>window.injected=true</script>",
			nodes,
			ai: "test",
		},
		"Summary",
		scenes,
		false,
		nodes.map((n: object) => ({ ...n, calls: ["readRecord"] })),
	];
	const run = spawnSync(
		process.execPath,
		[
			"-e",
			`const {answerGuide}=require("./dist/apps/cli/src/answerGuide");process.stdout.write(answerGuide(...JSON.parse(require("node:fs").readFileSync(0,"utf8"))))`,
		],
		{ input: JSON.stringify(args), encoding: "utf8", maxBuffer: 8000000 },
	);
	expect(run.status, run.stderr).toBe(0);
	const html = run.stdout;
	const file = info.outputPath("illustrated.html");
	const fs = await import("node:fs");
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, html);
	await page.goto(pathToFileURL(file).href);
	expect(await page.evaluate(() => Object.hasOwn(window, "injected"))).toBe(
		false,
	);
	const img = page.locator("figure img");
	const frames = new Set<string>();
	for (const step of await page.locator("li button").all()) {
		await step.click();
		await img.evaluate((i: HTMLImageElement) => i.decode());
		const uri = await img.getAttribute("src");
		const svg = Buffer.from(uri!.split(",")[1], "base64").toString();
		expect(svg).toContain("@keyframes");
		frames.add(svg.replace(/<title>.*?<\/title>|<!--\d+-->/g, ""));
		await page.getByText("Close-up", { exact: true }).click();
		await img.evaluate((i: HTMLImageElement) => i.decode());
		await expect(page.locator("output")).toContainText("readRecord");
		await page.getByText("Scene", { exact: true }).click();
	}
	expect(frames.size).toBe(scenes.length);
	await page.setViewportSize({ width: 375, height: 810 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		375,
	);
});
