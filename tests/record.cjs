const { start } = require("../dist/apps/cli/src/server");
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
(async () => {
	const s = await start();
	const b = await chromium.launch({ channel: "chrome" });
	const size = { width: 1440, height: 900 };
	const page = await b.newPage({
		viewport: size,
		recordVideo: { dir: "evidence", size },
	});
	const video = page.video();
	try {
		await page.goto(s.url);
		const click = (name) =>
			page.getByRole("button", { name, exact: true }).click();
		await page.getByRole("button", { name: "Load products" }).waitFor();
		await page.waitForTimeout(900);
		const start = performance.now();
		const cue = async (seconds, text) => {
			await page.waitForTimeout(
				Math.max(0, start + seconds * 1000 - performance.now()),
			);
			await page.evaluate((text) => {
				let el = document.querySelector("#caption");
				if (!el) {
					el = document.createElement("div");
					el.id = "caption";
					el.style.cssText =
						"position:fixed;top:76px;left:50%;transform:translateX(-50%);padding:10px 24px;border-radius:10px;background:#18334a;color:white;font:bold 18px Segoe UI;z-index:5";
					document.body.appendChild(el);
				}
				el.textContent = text;
			}, text);
		};
		await cue(0, "npm run bf -- demo");
		await cue(1.35, "Cold request   /   Cache miss · one catalogue read");
		await click("Load products");
		await page.waitForTimeout(2900);
		await page.screenshot({ path: "evidence/hero.png" });
		await cue(5.55, "Same request   /   Cache hit · zero catalogue reads");
		await click("Load products");
		await cue(9.8, "Compare   /   Same endpoint, different paths");
		await click("Compare");
		await cue(13.5, "Controlled failure   /   Catalogue error · HTTP 503");
		await click("Exit compare");
		await click("Fail lookup");
		await page.waitForTimeout(4260);
		const elapsed = (performance.now() - start) / 1000;
		await page.close();
		const file = await video.path();
		const duration = Number(
			execFileSync("ffprobe", [
				"-v",
				"error",
				"-show_entries",
				"format=duration",
				"-of",
				"csv=p=0",
				file,
			]),
		);
		fs.mkdirSync("evidence/media", { recursive: true });
		execFileSync("ffmpeg", [
			"-loglevel",
			"error",
			"-y",
			"-ss",
			String(Math.max(0, duration - elapsed)),
			"-i",
			file,
			"-vf",
			"setpts=" + 15 / elapsed + "*PTS,fps=30",
			"-c:v",
			"libx264",
			"-pix_fmt",
			"yuv420p",
			"-crf",
			"17",
			"-movflags",
			"+faststart",
			"evidence/media/demo.mp4",
		]);
		console.log({ duration, elapsed });
	} finally {
		await b.close();
		await s.close();
	}
})();
