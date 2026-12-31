const { start } = require("../dist/apps/cli/src/server");
const { chromium } = require("playwright");
const { assemble } = require("../dist/packages/core/src");
const fs = require("node:fs");
(async () => {
	const s = await start(),
		b = await chromium.launch({ channel: "chrome" });
	const page = await b.newPage({
		viewport: { width: 1440, height: 900 },
		reducedMotion: "reduce",
	});
	const folder = "evidence/review/";
	fs.mkdirSync(folder + "frames/", { recursive: true });
	const button = (name) =>
		page.getByRole("button", { name, exact: true }).click();
	const resize = (width, height) => page.setViewportSize({ width, height });
	const shot = async (name, t, view) => {
		if (view != null) await page.getByLabel("Camera view").selectOption(view);
		if (t != null) await page.getByLabel("Seek").fill(t.toFixed(4));
		await page.waitForTimeout(name.startsWith("frames/") ? 120 : 550);
		const layout = await page.evaluate(() => [
			innerWidth,
			innerHeight,
			document.body.scrollWidth,
			document.body.scrollHeight,
		]);
		if (layout[2] > layout[0] || layout[3] > layout[1])
			throw Error(name + " overflow " + layout);
		await page.screenshot({ path: folder + name + ".png" });
		console.log(name);
	};
	const series = async (name) => {
		for (let i = 0; i <= 8; i++) await shot("frames/" + name + i, i / 8, "");
	};
	const load = async (name) => {
		await button(name);
		await page.waitForTimeout(1700);
		const data = await (await page.request.get(s.url + "/api/snapshot")).json();
		const run = assemble(data.traces[0]);
		const mid = (role) => {
			const o = run.ops.find((o) => o.role === role);
			return (o.a + o.b) / (2 * run.duration);
		};
		return mid;
	};
	try {
		await page.goto(s.url);
		await page.waitForSelector("canvas");
		await shot("empty");
		const cold = await load("Load products");
		await resize(1920, 1080);
		await shot("cold", cold("database"));
		await resize(1440, 900);
		await shot("press", 0.07, "press");
		await shot("drive", 0.07, "drive");
		await shot("miss", cold("cache"), "cache");
		await shot("store", cold("database"), "store");
		await shot("dial", 1, "return");
		await shot("overview", 0.55, "");
		await button("Expand");
		await shot("waterfall");
		await page
			.locator(".operation")
			.filter({ hasText: "Catalogue read" })
			.click();
		await page.locator("summary").click();
		await shot("inspector");
		await button("Inspector");
		await button("Compact");
		await resize(390, 844);
		await shot("mobile", 0.62);
		await resize(1366, 768);
		await series("cold");
		const warm = await load("Load products");
		await shot("warm", 0.7);
		await shot("hit", warm("cache"), "cache");
		await series("warm");
		await resize(1280, 720);
		await button("Compare");
		await shot("compare", 0.52);
		await resize(360, 800);
		await shot("mobile-compare");
		await resize(768, 1024);
		await shot("tablet");
		await resize(1440, 900);
		await series("compare");
		await button("Exit compare");
		await load("Fail lookup");
		await shot("failure", 1);
		await series("failure");
		await page.getByText(/Requests 3/).click();
		await shot("history");
		for (const angle of ["front", "side"]) {
			await page.goto(s.url + "/?angle=" + angle);
			await page.waitForSelector("canvas");
			await shot(angle, 0.6);
		}
		await resize(960, 540);
		await shot("compact");
		await resize(1440, 900);
		for (const f of ["services", "parallel", "missing", "repeated"]) {
			await page.goto(s.url + "/?fixture=" + f + "&p=.42");
			await page.waitForSelector("canvas");
			await button("Expand");
			await shot(f);
			if (["parallel", "repeated"].includes(f)) await series(f);
		}
		await page.addInitScript(() => {
			HTMLCanvasElement.prototype.getContext = () => null;
		});
		await page.goto(s.url + "/?fixture=cold");
		await page.waitForSelector("aside");
		await shot("fallback");
	} finally {
		await b.close();
		await s.close();
	}
})();
