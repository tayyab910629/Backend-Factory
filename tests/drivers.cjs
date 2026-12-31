const { execFileSync, fork } = require("node:child_process");
const { once } = require("node:events");
const { randomBytes } = require("node:crypto");
const assert = require("node:assert/strict");
const path = require("node:path");
const base = process.argv[2]
	? path.resolve(process.argv[2], "node_modules/backend-factory")
	: path.resolve(__dirname, "..");
const { start } = require(path.join(base, "dist/apps/cli/src/server"));
const { setTimeout: wait } = require("node:timers/promises");
const env = { ...process.env, BF_DB_PASS: randomBytes(20).toString("hex") };
const project = "bf-" + randomBytes(6).toString("hex");
const compose = (...args) =>
	execFileSync(
		"docker",
		["compose", "-p", project, "-f", "examples/compose.yaml", ...args],
		{ env, encoding: "utf8" },
	).trim();
(async () => {
	const s = await start("serve");
	let child;
	try {
		compose("up", "-d", "--wait");
		const port = (name, n) => compose("port", name, n).split(":").pop();
		child = fork(path.join(base, "examples/nest-api/main.cjs"), [], {
			execArgv: [
				"--require",
				require.resolve(path.join(base, "dist/packages/instrument/src")),
			],
			env: {
				...env,
				BF_SERVICE: "shop",
				BF_ENDPOINT: s.endpoint,
				BF_TOKEN: s.token,
				BF_DB: port("db", "5432"),
				BF_REDIS: port("cache", "6379"),
			},
		});
		const [url] = await Promise.race([
			once(child, "message"),
			once(child, "exit").then(() => {
				throw Error("Nest exited");
			}),
		]);
		const cookie = (await fetch(s.url)).headers.get("set-cookie").split(";")[0];
		for (const outcome of ["miss", "hit"]) {
			const res = await fetch(url + "/products");
			assert.equal((await res.json())[0].name, "Bearing");
			await wait(900);
			const { traces } = await (
				await fetch(s.url + "/api/snapshot", { headers: { cookie } })
			).json();
			const ops = traces.find((t) => t.some((o) => o.cacheOutcome === outcome));
			console.log(
				outcome,
				ops?.map((o) => [o.scope, o.role, o.label]),
			);
			assert(ops.some((o) => o.scope === "redis"));
			assert.equal(
				ops.filter((o) => o.scope === "pg" && o.role === "database").length,
				outcome === "miss" ? 1 : 0,
			);
		}
	} finally {
		if (child?.connected) child.disconnect();
		await s.close();
		compose("down", "-v");
	}
})();
