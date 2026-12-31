const { chromium } = require("playwright");
const fs = require("node:fs");
fs.mkdirSync("evidence", { recursive: true });
const { start } = require("../dist/apps/cli/src/server");
(async () => {
	const s = await start();
	const browser = await chromium.launch({ channel: "chrome" });
	try {
		const page = await browser.newPage({
			viewport: { width: 1920, height: 1080 },
		});
		await page.goto(s.url);
		await page.getByRole("button", { name: "Load products" }).click();
		await page.getByText("Catalogue read", { exact: true }).waitFor();
		await page.getByLabel("Animation speed").selectOption("0.25");
		await page.getByLabel("Seek").fill("0");
		await page.getByLabel("Camera view").selectOption("press");
		await page.waitForTimeout(1200);
		await page.getByRole("button", { name: "Replay" }).click();
		const stats = await page.evaluate(async () => {
			const c = document.querySelector("canvas"),
				gl = c.getContext("webgl2");
			const info = gl.getExtension("WEBGL_debug_renderer_info");
			const driver = info
				? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
				: "unknown";
			const frames = [],
				begin = performance.now();
			let last = begin;
			while (last - begin < 12000) {
				await new Promise((r) => requestAnimationFrame(r));
				const now = performance.now();
				frames.push(now - last);
				last = now;
			}
			return {
				driver,
				viewport: [innerWidth, innerHeight],
				devicePixelRatio: window.devicePixelRatio,
				renderRatio: c.width / c.clientWidth,
				buffer: [c.width, c.height],
				frames: frames.length,
				fps: (frames.length * 1000) / (last - begin),
				p95: frames.sort((a, b) => a - b)[Math.floor(frames.length * 0.95)],
			};
		});
		console.log(stats);
		fs.writeFileSync(
			"evidence/live-render.json",
			JSON.stringify({ ...stats, chrome: browser.version() }, null, 2),
		);
	} finally {
		await browser.close();
		await s.close();
	}
})();
