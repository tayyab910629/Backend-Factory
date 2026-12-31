const { start } = require("../dist/apps/cli/src/server");
const fs = require("node:fs");
fs.mkdirSync("evidence", { recursive: true });
(async () => {
	const s = await start("serve");
	const b = await require("playwright").chromium.launch({
		channel: "chrome",
		args: ["--enable-unsafe-swiftshader"],
	});
	try {
		const page = await b.newPage({ viewport: { width: 1920, height: 1080 } });
		await page.goto(s.url + "/?fixture=parallel&stress");
		await page.waitForSelector("canvas");
		await page.waitForTimeout(1800);
		const result = await page.evaluate(async () => {
			const c = document.querySelector("canvas"),
				gl = c.getContext("webgl2");
			const ext = gl.getExtension("WEBGL_debug_renderer_info");
			const renderer = ext
				? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
				: "unknown";
			const times = [];
			const begin = performance.now();
			let last = begin;
			while (last - begin < 12000) {
				await new Promise((resolve) => requestAnimationFrame(resolve));
				const now = performance.now();
				times.push(now - last);
				last = now;
			}
			return {
				renderer,
				devicePixelRatio: window.devicePixelRatio,
				renderRatio: c.width / c.clientWidth,
				buffer: [c.width, c.height],
				frames: times.length,
				fps: (times.length * 1000) / (last - begin),
				p95: times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)],
			};
		});
		await page.screenshot({ path: "evidence/stress.png" });
		const data = {
			...result,
			browser: b.version(),
			cpu: require("os").cpus()[0].model,
		};
		console.log(data);
		fs.writeFileSync("evidence/render.json", JSON.stringify(data, null, 2));
	} finally {
		await b.close();
		await s.close();
	}
})();
