// Capture deterministic replays from a fresh local demo, with no external assets.
const { start } = require("../dist/apps/cli/src/server");
const { assemble } = require("../dist/packages/core/src");
const { plan } = require("../dist/packages/core/src/playback");
const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
	fs.mkdirSync("evidence/media", { recursive: true });
	const s = await start(),
		b = await chromium.launch({ channel: "chrome" });
	const page = await b.newPage({
		viewport: { width: 1600, height: 900 },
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
			"24",
			"-vcodec",
			"mjpeg",
			"-i",
			"-",
			"-an",
			"-c:v",
			"libx264",
			"-preset",
			"fast",
			"-crf",
			"16",
			"-pix_fmt",
			"yuv420p",
			"-movflags",
			"+faststart",
			"evidence/media/launch.mp4",
		],
		{ stdio: ["pipe", "ignore", "inherit"] },
	);
	const exit = once(ff, "exit");
	const click = (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const load = async (name) => {
		await click(name);
		await page.waitForTimeout(1450);
		const { traces } = await (
			await page.request.get(s.url + "/api/snapshot")
		).json();
		return assemble(traces[0]);
	};
	async function clip(view, a, z, n, title, subtitle) {
		if (view !== null) await page.getByLabel("Camera view").selectOption(view);
		await page.evaluate(
			([title, subtitle]) => {
				document.querySelector("#caption b").textContent = title;
				document.querySelector("#caption span").textContent = subtitle;
			},
			[title, subtitle],
		);
		await page.waitForTimeout(240);
		for (let i = 0; i < n; i++) {
			await page
				.getByLabel("Seek")
				.fill((a + ((z - a) * i) / (n - 1)).toFixed(4));
			await page.evaluate(
				() =>
					new Promise((resolve) =>
						requestAnimationFrame(() =>
							requestAnimationFrame(() => resolve(true)),
						),
					),
			);
			const bytes = await page.screenshot({ type: "jpeg", quality: 94 });
			if (!ff.stdin.write(bytes)) await once(ff.stdin, "drain");
		}
		console.log(n, title);
	}
	try {
		await page.goto(s.url);
		await page.waitForSelector("canvas");
		const cold = await load("Load products");
		assert.equal(cold.calls, 1);
		await page.addStyleTag({
			content: `main.console nav{opacity:0}main.console section{padding-top:68px} #caption{background:#123047;color:white;position:fixed;top:53px;left:0;right:0;height:68px;padding:0 34px;display:flex;align-items:center;justify-content:space-between;z-index:5} #caption b{font:650 32px Segoe UI}#caption span{font:22px Segoe UI;color:#9de8d6}`,
		});
		await page.evaluate(() => {
			const d = document.createElement("div");
			d.id = "caption";
			d.innerHTML = "<b></b><span></span>";
			document.body.append(d);
		});
		const cache = plan(cold).cache[0],
			db = plan(cold).stores[0];
		assert.equal(cache.cacheOutcome, "miss");
		const from = cache.a / cold.duration,
			to = cache.b / cold.duration;
		await clip(
			"",
			0,
			from * 0.27,
			48,
			"npm run bf -- demo",
			"Local HTTP trace   /   Replay slowed for clarity",
		);
		await clip(
			"press",
			from * 0.27,
			from,
			39,
			"01    Follow GET /products",
			"API press   /   Local demo with simulated delays",
		);
		await clip(
			"cache",
			from,
			to,
			33,
			"02    Cache miss",
			"The item is absent from the local Map",
		);
		await clip(
			"store",
			db.a / cold.duration,
			db.b / cold.duration,
			48,
			"03    One catalogue read",
			(db.b - db.a).toFixed(2) + " ms recorded",
		);
		const warm = await load("Load products"),
			hit = plan(warm).cache[0];
		assert.equal(hit.cacheOutcome, "hit");
		assert.equal(warm.calls, 0);
		await clip(
			"cache",
			hit.a / warm.duration,
			hit.b / warm.duration,
			39,
			"04    Same request, cache hit",
			"The local cache returns the item",
		);
		await clip(
			"",
			hit.b / warm.duration,
			1,
			33,
			"05    Skip the warehouse",
			"Zero catalogue reads in this trace",
		);
		await click("Compare");
		await clip(
			"",
			0,
			1,
			96,
			"Catalogue reads     1  →  0",
			cold.duration.toFixed(2) +
				" ms   →   " +
				warm.duration.toFixed(2) +
				" ms   /   One pair, normalised replay",
		);
		await click("Exit compare");
		const failure = await load("Fail lookup");
		assert.equal(failure.root.httpStatus, 503);
		await clip(
			"store",
			0.3,
			1,
			48,
			"06    Controlled failure",
			"The catalogue operation reports an error",
		);
		await page.getByLabel("Camera view").selectOption("return");
		await page
			.locator(".operation")
			.filter({ hasText: "Catalogue read" })
			.click();
		await clip(
			null,
			0.985,
			1,
			48,
			"HTTP 503    /    Service unavailable",
			"Select the failed operation to inspect its timing",
		);
	} catch (e) {
		console.error(e);
		throw e;
	} finally {
		ff.stdin.end();
		await b.close();
		await s.close();
		assert.equal((await exit)[0], 0);
	}
})();
