import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

test("agent pass renders every option, registers contact and fits text without changing the draft", async ({}, info) => {
	const folder = info.outputPath("private");
	fs.mkdirSync(folder, { recursive: true });
	const file = path.join(folder, "scene.svg");
	const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456">
 <style>@keyframes m1{from{transform:translate(-100px,0)}to{transform:translate(0,0)}}.m1{animation:m1 1s linear 0s 1 both}</style>
 <metadata id="experiment">${Buffer.from(
		JSON.stringify({
			prompt: "Direction",
			states: [
				{ label: "A", detail: "Left" },
				{ label: "B", detail: "Right" },
			],
		}),
 ).toString("base64")}</metadata>
 <text x="30" y="36" data-fit="100" font-family="monospace" font-size="20">Full width</text>
 <rect data-target="stop" x="292" y="192" width="16" height="16"/>
 ${Array.from({ length: 22 }, (_, i) => '<circle cx="' + (80 + i * 20) + '" cy="245" r="3"/>').join("")}
 ${[0, 1].map((i) => '<g data-option="' + i + '" display="' + (i ? "none" : "inline") + '"><g data-align=""><g class="m1"><circle data-tip="stop" data-at="1" cx="318" cy="200" r="5" fill="' + (i ? "red" : "blue") + '"/></g></g></g>').join("")}
 </svg>`;
	fs.writeFileSync(file, src);
	fs.writeFileSync(path.join(folder, "example.ts"), "function save(){}");
	fs.writeFileSync(
		path.join(folder, "draft.json"),
		JSON.stringify({
			project: "Test",
			summary: "Test",
			chapters: [
				{
					title: "Example",
					summary: "Check",
					steps: [
						{
							file: "example.ts",
							anchor: "function save()",
							title: "Test",
							detail: "Save",
							art: "scene.svg",
						},
					],
				},
			],
		}),
	);
	const run = spawnSync(
		process.execPath,
		[
			path.resolve("skills/backend-factory/scripts/finish.mjs"),
			"draft.json",
			"out",
		],
		{ cwd: folder, encoding: "utf8", timeout: 45000 },
	);
	expect(run.status, run.stderr + run.stdout).toBe(0);
	const report = JSON.parse(
		fs.readFileSync(path.join(folder, "out-review/review.json"), "utf8"),
	);
	expect(report.sheets).toHaveLength(2);
	expect(report.records[0].fixes).toHaveLength(3);
	expect(
		report.records[0].contacts.map((c: { miss: number }) => c.miss),
	).toEqual([0, 0]);
	expect(fs.readFileSync(file, "utf8")).toBe(src);
	expect(fs.existsSync(path.join(folder, "out/GEOMETRY-LICENSE.txt"))).toBe(
		true,
	);
});

test("agent reviews both variants, applies valid edits and retains a working guide on invalid edits", () => {
	const timeout = process.env.CI ? 360000 : 60000;
	test.setTimeout(timeout);
	const result = spawnSync(process.execPath, ["tests/agent-run.mjs"], {
		encoding: "utf8",
		timeout: timeout - 5000,
	});
	expect(
		result.status,
		result.error?.message || result.stderr || result.stdout,
	).toBe(0);
});

test("occluded controls are flagged for repair without adding captions", async ({
	page,
}) => {
	await page.setContent("<figure><img></figure>");
	await page.addScriptTag({ path: path.resolve("dist/ui/cinema.js") });
	const counts = await page.evaluate(() => {
		const draw = (window as any).createCinema(document.querySelector("img"));
		function sample(text: string, framing?: string) {
			const make = (z: number, label: string) => ({
				kind: "box",
				at: [0, 160, z],
				rot: [0, 0, 0],
				size: [210, 90, 15],
				color: "#24324b",
				text: label,
			});
			draw(
				{
					sky: "#667799",
					horizon: "#999999",
					floor: "#485668",
					light: "#fffcee",
					framing,
					camera: [0, 5, 650, 0, 160, 8],
					objects: [make(0, text), make(45, "")],
				},
				0.5,
			);
			const view = document.querySelector("canvas")!;
			const stage = document.createElement("canvas");
			stage.width = 620;
			stage.height = 456;
			const ctx = stage.getContext("2d")!;
			ctx.drawImage(view, 0, 0, 620, 456);
			const pixels = ctx.getImageData(0, 416, 620, 38).data;
			let bright = 0;
			for (let n = 0; n < pixels.length; n += 4)
				if (pixels[n] > 215 && pixels[n + 1] > 215) bright++;
			const scene = ctx.getImageData(0, 0, 620, 416).data;
			let lettering = 0;
			for (let n = 0; n < scene.length; n += 4)
				if (scene[n] > 235 && scene[n + 1] > 235 && scene[n + 2] > 235)
					lettering++;
			return {
				bright,
				lettering,
				issues: JSON.parse(view.dataset.issues || "[]"),
			};
		}
		return [
			sample(""),
			sample("Submit request"),
			sample("Submit request", "location"),
		];
	});
	expect(counts[2].issues).toEqual([]);
	expect(counts[2].lettering).toBeGreaterThan(counts[1].lettering + 80);
	expect(counts[1].bright).toBe(counts[0].bright);
	expect(counts[1].issues.join(" ")).toMatch(/Obstructed.*Submit request/);
});

test("interior variants animate a readable workstation independently of the repo", async ({
	page,
}) => {
	await page.setContent("<figure><img></figure>");
	await page.addScriptTag({ path: path.resolve("dist/ui/cinema.js") });
	const frames = await page.evaluate(() => {
		const draw = (window as any).createCinema(document.querySelector("img"));
		const canvas = document.querySelector("canvas")!;
		return ["archive", "server", "studio"].map((room) => {
			const spec = {
				room,
				framing: "mechanism",
				camera: [0, 12, 480, 0, 95, 0],
				sky: "#48627b",
				horizon: "#cdab66",
				floor: "#667782",
				light: "#fffafa",
				objects: [
					{
						kind: "workstation",
						color: "#159896",
						text: "Review draft",
						rot: [0, 0, 0],
						size: [250, 178, 132],
						at: [0, 89, 0],
					},
				],
			};
			const frame = (t: number) => {
				draw(spec, t);
				return {
					image: canvas
						.toDataURL()
						.split("")
						.reduce(
							(hash, ch) => (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0,
							0,
						),
					issues: JSON.parse(canvas.dataset.issues || "[]"),
				};
			};
			return [frame(0.5), frame(1)];
		});
	});
	expect(new Set(frames.map(([start]) => start.image)).size).toBe(3);
	for (const [start, end] of frames) {
		expect(start.image).not.toBe(end.image);
		expect([...start.issues, ...end.issues]).toEqual([]);
	}
});
