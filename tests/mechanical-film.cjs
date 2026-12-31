// Offline camera study: seek a real captured request, one animation frame at a time.
const { start } = require("../dist/apps/cli/src/server");
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
(async () => {
	require("node:fs").mkdirSync("evidence/media", { recursive: true });
	const s = await start();
	const b = await chromium.launch({ channel: "chrome" });
	const page = await b.newPage({
		viewport: { width: 1440, height: 900 },
		reducedMotion: "reduce",
	});
	const ff = spawn(
		"ffmpeg",
		[
			"-v",
			"error",
			"-y",
			"-f",
			"image2pipe",
			"-framerate",
			"30",
			"-vcodec",
			"mjpeg",
			"-i",
			"-",
			"-an",
			"-c:v",
			"libx264",
			"-crf",
			"16",
			"-pix_fmt",
			"yuv420p",
			"-movflags",
			"+faststart",
			"evidence/media/mechanisms.mp4",
		],
		{ stdio: ["pipe", "ignore", "inherit"] },
	);
	const exit = once(ff, "exit");
	try {
		await page.goto(s.url);
		const load = async (outcome) => {
			await page.getByRole("button", { name: "Load products" }).click();
			await page
				.locator("footer")
				.getByText("Cache " + outcome, { exact: false })
				.waitFor();
			await page.waitForTimeout(900);
		};
		const shot = async (view, from, to, count) => {
			await page.getByLabel("Camera view").selectOption(view);
			await page.waitForTimeout(200);
			const seek = page.getByLabel("Seek");
			for (let i = 0; i < count; i++) {
				const t = from + ((to - from) * i) / (count - 1);
				await seek.fill(t.toFixed(4));
				await page.evaluate(
					() =>
						new Promise((done) =>
							requestAnimationFrame(() =>
								requestAnimationFrame(() => done(true)),
							),
						),
				);
				const bytes = await page.screenshot({ type: "jpeg", quality: 93 });
				if (!ff.stdin.write(bytes)) await once(ff.stdin, "drain");
			}
			console.log("Rendered", view, count);
		};
		await load("miss");
		await shot("press", 0, 0.035, 50);
		await shot("drive", 0.035, 0.09, 80);
		await shot("cache", 0.09, 0.31, 40);
		await shot("store", 0.31, 0.88, 85);
		await shot("return", 0.88, 1, 45);
		await load("hit");
		await shot("cache", 0.25, 0.79, 120);
		await shot("", 0.79, 1, 30);
	} finally {
		ff.stdin.end();
		await b.close();
		await s.close();
		assert.equal((await exit)[0], 0);
	}
})();
