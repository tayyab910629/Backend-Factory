import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
	capture,
	projectTrace,
} from "../../skills/backend-factory/scripts/recording.mjs";

const archive = path.resolve("fixtures/example.bf.json");
test("recording projections preserve overlaps and reject unsupported evidence", async () => {
	const raw = JSON.parse(fs.readFileSync(archive, "utf8"));
	const trace = projectTrace(raw);
	expect(trace.durationMs).toBe(138.8758);
	expect(trace.spans[1].parent).toBe(trace.spans[0].number);
	expect(JSON.stringify(trace)).not.toContain(raw.operations[0].spanId);
	expect(() => projectTrace({ ...raw, source: "fixture" })).toThrow();
	raw.operations[0].parentId = raw.operations[1].spanId;
	raw.operations[1].parentId = raw.operations[0].spanId;
	expect(() => projectTrace(raw)).toThrow(/Cyclic/);
	await expect(capture("https://example.com")).rejects.toThrow(/local/);
});

for (const mode of ["concept", "trace"]) {
	test("standalone " + mode + " needs no checkout", async ({}, info) => {
		const draft = info.outputPath("isolated draft");
		fs.mkdirSync(draft, { recursive: true });
		const run = (script: string, ...args: string[]) =>
			spawnSync(
				process.execPath,
				["skills/backend-factory/scripts/" + script + ".mjs", draft, ...args],
				{
					encoding: "utf8",
					timeout: 45000,
					env: {
						...process.env,
						...(process.platform === "win32" && !process.env.CI
							? { BF_CHANNEL: "chrome" }
							: {}),
					},
				},
			);
		const write = (name: string, content: string) =>
			fs.writeFileSync(path.join(draft, name), content);
		const args = mode === "trace" ? ["--trace", archive] : ["--concept"];
		if (mode === "trace") {
			const prep = run("trace", archive);
			expect(prep.status, prep.stderr).toBe(0);
		} else
			write(
				"model.json",
				JSON.stringify({
					subject: "Rotation",
					principles: ["Rotation preserves length"],
					assumptions: ["Rigid"],
					checks: ["Position moves"],
				}),
			);
		write("page.html", "<button>Move</button><script>/*bundle*/</script>");
		write(
			"app.js",
			`import { WebGLRenderer } from "three";
 import data from "./${mode === "trace" ? "trace" : "model"}.json";
 const r=new WebGLRenderer();r.setSize(240,180);document.body.append(r.domElement);
 document.title=data.subject||data.source;r.clear();
 document.querySelector("button").onclick=()=>{r.setClearColor("blue");r.clear()};`,
		);
		write(
			"check.mjs",
			`export default async function(p,shot){await shot("${mode}-initial");await p.click("button");await shot("${mode}-changed")}`,
		);
		const result = run("experience", ...args);
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout).toContain(
			mode === "trace" ? "4 verified spans" : "concept model",
		);
		write(mode === "trace" ? "trace.json" : "model.json", "{}");
		expect(run("experience", ...args).stderr).toContain(
			mode === "trace" ? "Stale trace" : "Missing subject",
		);
	});
}
