import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const cwd = mkdtempSync(path.join(os.tmpdir(), "Factory test "));
const npm = (args, dir) =>
	execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
		cwd: dir,
		encoding: "utf8",
		timeout: 90000,
	});
const name = npm(
	["pack", "--silent", "--pack-destination", cwd],
	process.cwd(),
).trim();
npm(
	["install", "--no-audit", "--no-fund", "--ignore-scripts", "./" + name],
	cwd,
);
const root = path.join(cwd, "node_modules/backend-factory");
const cli = path.join(root, "dist/apps/cli/src/index.js");
for (const file of [
	"docs",
	"evidence",
	"tests",
	"dist/apps/viewer",
	"dist/packages/factory",
	".env",
])
	assert(!existsSync(path.join(root, file)), file);

for (const file of [
	"dist/ui/index.html",
	".env.example",
	"skills/backend-factory/scripts/drawing.mjs",
	"skills/backend-factory/scripts/vector.mjs",
	"skills/backend-factory/SKILL.md",
	"skills/backend-factory/agents/openai.yaml",
	"skills/backend-factory/references/experience.md",
	"skills/backend-factory/references/concept.md",
	"skills/backend-factory/references/trace.md",
	"skills/backend-factory/scripts/trace.mjs",
	"skills/backend-factory/scripts/recording.mjs",
	"skills/backend-factory/references/artwork.md",
	"skills/backend-factory/scripts/artwork.mjs",
	"skills/backend-factory/scripts/mechanics.mjs",
	"skills/backend-factory/scripts/finishes.mjs",
	"skills/backend-factory/references/spatial.md",
	"skills/backend-factory/scripts/spatial.mjs",
	"skills/backend-factory/scripts/figure3d.mjs",
	"skills/backend-factory/references/storyboard.md",
	"skills/backend-factory/references/svg.md",
	"skills/backend-factory/scripts/theme.mjs",
	"skills/backend-factory/scripts/experience.mjs",
	"skills/backend-factory/scripts/repository.mjs",
	"skills/backend-factory/scripts/render.mjs",
	"skills/backend-factory/scripts/finish.mjs",
	"skills/backend-factory/scripts/agent.mjs",
	"skills/backend-factory/scripts/route.mjs",
	"dist/ui/cinema.js",
	"skills/backend-factory/scripts/cinema.mjs",
	"skills/backend-factory/scripts/program.mjs",
	"skills/backend-factory/scripts/studio.mjs",
	"skills/backend-factory/scripts/portrait.mjs",
	"skills/backend-factory/references/agent.md",
	"skills/backend-factory/vendor/geometry/kit/iso-kit.mjs",
	"skills/backend-factory/vendor/geometry/LICENSE",
	"skills/backend-factory/scripts/guide.html",
	"dist/packages/instrument/src/index.js",
	"dist/apps/demo/src/index.js",
	"proto/LICENSE",
	"LICENSE",
])
	assert(existsSync(path.join(root, file)), file);
writeFileSync(
	path.join(cwd, "sample app.cjs"),
	`const http=require('node:http')
const s=http.createServer((req,res)=>res.end(process.argv[2]))
s.listen(0,'127.0.0.1',()=>console.log('Target http://127.0.0.1:'+s.address().port))
process.stdin.once('data',()=>{process.stdin.pause();s.close();process.exitCode=7})`,
);
execFileSync(process.execPath, [cli, "docs"], { cwd });
assert(existsSync(path.join(cwd, "backend-guide", "index.html")));
assert(existsSync(path.join(cwd, "backend-guide", "README.md")));
const child = spawn(
	process.execPath,
	[
		cli,
		"run",
		"--no-open",
		"--service",
		"outside",
		"--",
		"node",
		"sample app.cjs",
		"two words",
	],
	{ cwd, stdio: ["pipe", "pipe", "inherit"] },
);
let output = "";
child.stdout.on("data", (d) => {
	output += d;
});
const exit = once(child, "exit");
setTimeout(() => child.kill(), 20000).unref();
try {
	for (let i = 0; i < 100 && !output.includes("Target "); i++) await wait(100);
	const [ui, , target] = output.match(/http:\/\/127\.0\.0\.1:\d+/g);
	const cookie = (await fetch(ui)).headers.get("set-cookie").split(";")[0];
	assert.equal(await (await fetch(target)).text(), "two words");
	await wait(1000);
	const { traces } = await (
		await fetch(ui + "/api/snapshot", { headers: { cookie } })
	).json();
	assert.equal(traces.length, 1);
	assert.equal(traces[0][0].service, "outside");
	child.stdin.end("end\n");
	assert.equal((await exit)[0], 7);
	await assert.rejects(fetch(ui));
	console.log("Packed CLI verified", cwd);
} finally {
	if (child.exitCode === null) child.kill();
}
await (await import("./installed.mjs")).smoke(cwd);
if (process.env.BF_TEST_DRIVERS === "1") {
	const { devDependencies: versions } = JSON.parse(
		(await import("node:fs")).readFileSync("package.json", "utf8"),
	);
	npm(
		[
			"install",
			"--no-audit",
			"--no-fund",
			"--ignore-scripts",
			...[
				"@nestjs/core",
				"@nestjs/platform-express",
				"@nestjs/common",
				"pg",
				"ioredis",
				"reflect-metadata",
				"rxjs",
			].map((n) => n + "@" + versions[n]),
		],
		cwd,
	);
	execFileSync(process.execPath, ["tests/drivers.cjs", cwd], {
		stdio: "inherit",
	});
}
