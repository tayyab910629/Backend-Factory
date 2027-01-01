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
	test.setTimeout(60000);
	const result = spawnSync(process.execPath, ["tests/agent-run.mjs"], {
		encoding: "utf8",
		timeout: 55000,
	});
	expect(result.status, result.stderr).toBe(0);
});
