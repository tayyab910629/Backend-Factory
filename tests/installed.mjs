import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
export async function smoke(cwd) {
	const bin = path.resolve(cwd, "node_modules/.bin/backend-factory");
	assert(existsSync(bin + (process.platform === "win32" ? ".cmd" : "")));
	const pkg = path.resolve(cwd, "node_modules/backend-factory");
	const cli = path.join(pkg, "dist/apps/cli/src/index.js");
	for (const file of [
		"NOTICES.txt",
		"proto/LICENSE",
		"fixtures/example.bf.json",
		"dist/ui/index.html",
		"dist/packages/instrument/src/index.js",
		"dist/apps/demo/src/index.js",
		"LICENSE",
	])
		assert(existsSync(path.join(pkg, file)), file);
	for (const args of [
		["demo"],
		["open", path.join(pkg, "fixtures/example.bf.json")],
	]) {
		const child =
			process.platform === "win32"
				? spawn(process.execPath, [cli, ...args, "--no-open"], { cwd })
				: spawn(bin, [...args, "--no-open"], { cwd });
		const exit = once(child, "exit");
		let output = "";
		child.stdout.on("data", (d) => {
			output += d;
		});
		child.stderr.pipe(process.stderr);
		try {
			for (let i = 0; i < 150 && !output.includes("OTLP"); i++) await wait(100);
			const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)[0];
			const html = await fetch(url);
			const headers = {
				origin: url,
				cookie: html.headers.get("set-cookie").split(";")[0],
			};
			const asset = (await html.text()).match(/src="([^"]+.js)"/)[1];
			assert.equal((await fetch(url + asset)).status, 200);
			if (args[0] === "demo") {
				const result = await (
					await fetch(url + "/api/demo/cold", { method: "POST", headers })
				).json();
				assert.equal(result.status, 200);
				await wait(900);
			} else assert(output.includes("OTLP offline"));
			const data = await (
				await fetch(url + "/api/snapshot", { headers })
			).json();
			assert.equal(
				data.traces[0].filter((x) => x.label === "Catalogue read").length,
				1,
			);
			console.log(
				process.platform,
				args[0],
				"pass",
				data.traces[0].length,
				"operations",
			);
		} finally {
			child.kill();
			await exit;
		}
	}
}
if (process.argv[2] === "standalone") await smoke(process.cwd());
