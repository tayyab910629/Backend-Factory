import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("model-directed scenes play offline with isolated source inspection", async ({
	page,
}, info) => {
	const scenes = [
		JSON.stringify({
			layers: [
				{
					svg: '<rect width="450" height="220" fill="url(#ivory)" onclick="attack()"/>',
					motion: "still",
					dx: 0,
					dy: 0,
					delay: 0,
					duration: 0,
				},
				{
					svg: '<g><path d="M0 30 Q40 150 200 240" stroke="url(https://invalid.example)" fill="#3fc"/></g>',
					motion: "reach",
					dx: 90,
					dy: 24,
					delay: 0.1,
					duration: 1.6,
				},
				{
					svg: '<text x="80" y="45">A &amp; B</text>',
					motion: "reveal",
					dx: 0,
					dy: 0,
					delay: 0.9,
					duration: 1,
				},
			],
		}),
		"B 0 0 0 170 100 20 #256455; M 50 40 0 30 0; S 0 0 45 25 #3311aa; T 0 0 70 12 #ffffee <unsafe>&",
		"D 0 0 0 110 14 #ffcc77; M 0 -45 20 0 0.1; L -80 10 14 80 10 14 10 #223344; M 0 10 15 10 0.6; B 0 0 24 90 30 6 #339966",
	];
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
		expect(svg).not.toMatch(/attack\(|invalid\.example/);
		if (svg.includes("Q40 150")) {
			await page.getByRole("slider").fill("50");
			await expect
				.poll(async () =>
					Buffer.from(
						(await img.getAttribute("src"))!.split(",")[1],
						"base64",
					).toString(),
				)
				.toContain("animation-play-state:paused");
		}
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
