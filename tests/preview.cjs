const { start } = require("../dist/apps/cli/src/server");
(async () => {
	const s = await start();
	const b = await require("playwright").chromium.launch({
		channel: "chrome",
		args: ["--enable-unsafe-swiftshader"],
	});
	try {
		const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
		p.on("pageerror", (e) => console.log(e.message));
		p.on("console", (m) => {
			if (m.type() === "error") console.log(m.text());
		});
		for (const angle of ["iso", "front", "close", "side"]) {
			await p.goto(
				s.url +
					"/?preview&angle=" +
					angle +
					"&p=" +
					(angle === "side" ? 0.54 : 0.25),
			);
			await p.waitForTimeout(1100);
			await p.screenshot({ path: "evidence/" + angle + ".png" });
		}
	} finally {
		await b.close();
		await s.close();
	}
})();
