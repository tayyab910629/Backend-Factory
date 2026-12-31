const { start } = require("../dist/apps/cli/src/server");
const { assemble } = require("../dist/packages/core/src");
const fs = require("node:fs");
fs.mkdirSync("evidence", { recursive: true });
(async () => {
	const s = await start();
	const rows = [];
	try {
		const cookie = (await fetch(s.url)).headers.get("set-cookie").split(";")[0];
		for (let i = 0; i < 10; i++)
			for (const mode of ["cold", "warm", "failure"]) {
				const response = await fetch(s.url + "/api/demo/" + mode, {
					method: "POST",
					headers: { cookie, origin: s.url },
				});
				if (!response.ok) throw Error("scenario " + response.status);
				for (let k = 0; k < 40; k++) {
					await new Promise((r) => setTimeout(r, 40));
					const data = await (
						await fetch(s.url + "/api/snapshot?view=recent", {
							headers: { cookie },
						})
					).json();
					const ops = data.traces[0];
					if (
						ops &&
						ops.length === (mode === "cold" ? 4 : 2) &&
						ops.some((o) => o.kind === "SERVER") &&
						!rows.some((r) => r.id === ops[0].traceId)
					) {
						const r = assemble(ops);
						rows.push({
							id: r.id,
							mode,
							duration: r.duration,
							precision: r.precision,
							gaps: r.gaps,
							status: r.root.httpStatus,
						});
						break;
					}
				}
				if (
					rows.length !==
					3 * i + ["cold", "warm", "failure"].indexOf(mode) + 1
				)
					throw Error("missing " + mode);
			}
		fs.writeFileSync("evidence/timing.json", JSON.stringify(rows, null, 2));
		console.log(
			rows.length,
			rows.filter((r) => r.precision.length || r.gaps.length),
		);
	} finally {
		await s.close();
	}
})();
