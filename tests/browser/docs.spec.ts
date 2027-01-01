import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

test("offline guide follows source references in another checkout", async ({
	page,
}, info) => {
	const cwd = info.outputPath("another checkout");
	mkdirSync(cwd, { recursive: true });
	const write = (file: string, data: string) =>
		writeFileSync(path.join(cwd, file), data);
	const run = (...args: string[]) =>
		spawnSync(
			process.execPath,
			[path.resolve("dist/apps/cli/src/index.js"), "docs", ...args],
			{ cwd, encoding: "utf8" },
		);
	write(
		"orders.js",
		'// private-marker\napp.post("/orders",()=>orders.save())',
	);
	const auto = run("--out", "local");
	expect(auto.status, auto.stderr).toBe(0);
	expect(run("--out", "local").status).not.toBe(0);
	write("billing.rb", "def charge\n  record_result # private-marker\nend");
	const steps = ["def charge", "record_result"].map((anchor, i) => ({
		title: ["Charge", "Record"][i],
		detail: "Follow this operation",
		file: "billing.rb",
		anchor,
	}));
	const draft = () =>
		write(
			"draft.json",
			JSON.stringify({
				project: "Orders",
				summary: "Billing overview",
				chapters: [
					{
						title: "How does billing work?",
						summary: "Charge and record",
						steps,
					},
				],
			}),
		);
	draft();
	const build = () => run("--story", "draft.json", "--out", "guide");
	const result = build();
	expect(result.status, result.stderr).toBe(0);
	for (const file of ["index.html", "README.md", "flow-1.svg"]) {
		const data = readFileSync(path.join(cwd, "guide", file), "utf8");
		expect(data).not.toContain("private-marker");
		expect(data).not.toContain("record_result");
	}
	await page.goto(pathToFileURL(path.join(cwd, "guide", "index.html")).href);
	await expect(page.locator(".active code")).toHaveText("billing.rb:1");
	await page.locator(".next").click();
	await expect(page.locator(".active code")).toHaveText("billing.rb:2");
	await page.getByRole("searchbox").fill("unmatched");
	await expect(page.locator("article")).toBeHidden();
	await page.getByRole("searchbox").fill("");
	await expect(page.locator("article")).toBeVisible();
	steps[0].anchor = "missing";
	draft();
	expect(run("--story", "draft.json", "--out", "stale").status).not.toBe(0);
});

test("standalone studio animates, respects reduced motion and spots repeated drawings", async ({
	page,
}, info) => {
	const cwd = info.outputPath("studio");
	mkdirSync(cwd, { recursive: true });
	const script = (name: string) =>
		path.resolve("skills/backend-factory/scripts", name + ".mjs");
	const run = (...args: string[]) =>
		spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
	const write = (file: string, body: string) =>
		writeFileSync(path.join(cwd, file), body);
	write("subject.rb", "def fetch\n  read_file\nend");
	write(
		"draw.mjs",
		`
 import {studio,palette} from ${JSON.stringify(pathToFileURL(script("studio")).href)};
 import fs from "node:fs";
 for(const i of [0,1]){
  const {shell,vent,box,bolt,disc,label,motion,svg,choice,travel,lamp,orb,tube,shadow}=studio();
  shell(-110,-60,0,220,120,16,palette.steel);
 vent(-70,-22,16,35,8);
  for(const x of [-98,98])for(const y of [-48,48])bolt(x,y,16);
  motion([0,0,120],()=>disc(0,0,16,25+i,12,palette.sea,18),{duration:1,loop:true});
  label(0,60,8,"A & B <test>",11,palette.ink);
  choice("Inspect the assembly",[
   {label:"Base",detail:"Closed",draw(){lamp(80,0,16,6,palette.sea)}},
   {label:"Open",detail:"Lifted ✓",draw(){
    tube([[-70,0,16],[-70,0,80],[0,0,80]],5,palette.steel);
    shadow(0,0,30,25);
    travel([-50,0,0],()=>orb(0,0,80,16,palette.brass),{lift:20,bounce:2});
   }}
  ]);
  fs.writeFileSync(i+".svg",svg({title:"Move"}));
 }`,
	);
	const drawing = run("draw.mjs");
	expect(drawing.status, drawing.stderr).toBe(0);
	const steps = ["def fetch", "read_file"].map((anchor, i) => ({
		file: "subject.rb",
		anchor,
		detail: "Inspect the result",
		title: anchor,
		art: i + ".svg",
	}));
	const review = () => {
		write(
			"story.json",
			JSON.stringify({
				project: "Reader",
				summary: "Overview",
				chapters: [{ title: "Reading", summary: "Read the file", steps }],
			}),
		);
		return run(script("review"), "story.json");
	};
	const report = review();
	expect(report.status, report.stdout + report.stderr).toBe(0);
	const result = run(script("render"), "story.json", "out");
	expect(result.status, result.stderr).toBe(0);
	await page.goto(pathToFileURL(path.join(cwd, "out", "index.html")).href);
	const img = page.locator("figure img");
	await img.evaluate((el: HTMLImageElement) => el.decode());
	// Chrome's gradient dithering can change individual channels by one level.
	const changed = async (before: Buffer) => {
		const after = await img.screenshot();
		return page.evaluate(
			async (sources) => {
				const [a, b] = await Promise.all(
					sources.map(async (src) => {
						const image = new Image();
						image.src = src;
						await image.decode();
						const canvas = document.createElement("canvas");
						canvas.width = image.width;
						canvas.height = image.height;
						const ctx = canvas.getContext("2d")!;
						ctx.drawImage(image, 0, 0);
						return ctx.getImageData(0, 0, image.width, image.height).data;
					}),
				);
				return a.some((v, i) => Math.abs(v - b[i]) > 4);
			},
			[before, after].map(
				(buffer) => "data:image/png;base64," + buffer.toString("base64"),
			),
		);
	};
	await img.scrollIntoViewIfNeeded();
	const first = await img.screenshot();
	await page.locator(".tools button").first().click();
	await expect.poll(async () => changed(first)).toBe(true);
	const slider = page.getByRole("slider");
	await expect(slider).toBeVisible();
	await slider.fill("25");
	await expect(page.locator(".seek span")).toHaveText("25%");
	await page.waitForTimeout(180);
	const paused = await img.screenshot();
	await page.waitForTimeout(350);
	expect(await changed(paused)).toBe(false);
	await slider.fill("90");
	await expect.poll(async () => changed(paused)).toBe(true);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.reload();
	await img.evaluate((el: HTMLImageElement) => el.decode());
	const still = await img.screenshot();
	await page.waitForTimeout(400);
	expect(await changed(still)).toBe(false);
	await page.getByRole("button", { name: "Open", exact: true }).click();
	await expect(page.locator("output")).toHaveText("Lifted ✓");
	await img.evaluate((el: HTMLImageElement) => el.decode());
	expect(await changed(still)).toBe(true);
	await page.locator(".tools button").first().click();
	await expect(page.locator("output")).toHaveText("Lifted ✓");
	await page.locator(".next").click();
	await expect(page.locator("output")).toHaveText("Closed");
	await page.setViewportSize({ width: 375, height: 812 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		375,
	);
	steps[1].art = steps[0].art;
	const duplicate = review();
	expect(duplicate.status).toBe(1);
	expect(JSON.parse(duplicate.stdout).distinctDrawings).toBe(1);
});
