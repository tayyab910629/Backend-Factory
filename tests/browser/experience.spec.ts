import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

test("the skill discovers local styles, verifies references and bundles an independent offline experience", async ({}, info) => {
	const repo = info.outputPath("sample checkout"),
		draft = info.outputPath("fresh guide");
	for (const folder of [repo, draft]) fs.mkdirSync(folder, { recursive: true });
	const run = (name: string, ...args: string[]) =>
		spawnSync(
			process.execPath,
			["skills/backend-factory/scripts/" + name + ".mjs", ...args],
			{
				encoding: "utf8",
				timeout: 45000,
				env: {
					...process.env,
					...(process.platform === "win32" ? { BF_CHANNEL: "chrome" } : {}),
				},
			},
		);
	const write = (name: string, content: string) =>
		fs.writeFileSync(path.join(draft, name), content);
	fs.writeFileSync(
		path.join(repo, "theme.css"),
		":root { --accent: #425fed; --space: 2px; }",
	);
	fs.writeFileSync(
		path.join(repo, "tailwind.config.js"),
		'throw Error("Do not execute");',
	);
	fs.mkdirSync(path.join(repo, "node_modules"));
	fs.writeFileSync(
		path.join(repo, "node_modules/theme.css"),
		"--accent: #123456;",
	);
	const scan = JSON.parse(run("theme", repo).stdout);
	expect(scan.candidates.map((c: { file: string }) => c.file)).toEqual([
		"theme.css",
	]);
	expect(scan.candidates[0].tokens).toContainEqual([1, "--accent", "#425fed"]);
	const source = {
		file: "theme.css",
		line: 1,
		anchor: scan.candidates[0].tokens[0][2],
	};
	write("sources.json", JSON.stringify([{ ...source, line: 2 }]));
	expect(run("experience", draft, repo).stderr).toContain("Stale source");
	write("sources.json", JSON.stringify([source]));
	write("page.html", "<button>Change</button><script>/*bundle*/</script>");
	write(
		"app.js",
		`import { WebGLRenderer } from "three";
 import refs from "./sources.json";
 const r=new WebGLRenderer(); r.setSize(220,160); document.body.append(r.domElement);
 const paint=c=>{r.setClearColor(c); r.clear()};paint(refs[0].anchor);
 document.querySelector("button").onclick=()=>{paint("red");document.title="Changed"};`,
	);
	write(
		"check.mjs",
		`export default async function(p,capture){await p.locator('button').click();if(await p.title()!=="Changed")throw Error("Control failed");await capture("changed")}`,
	);
	const result = run("experience", draft, repo);
	expect(result.status, result.stderr).toBe(0);
	for (const device of ["desktop", "phone"]) {
		const shot = (x: string) =>
			fs.readFileSync(path.join(draft, device + x + ".png"));
		expect(shot("").equals(shot("-changed"))).toBe(false);
	}
});
