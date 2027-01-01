import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { author, render } from "./render.mjs";
import { review } from "./review.mjs";

// Runs inside an isolated page. Repairs require explicit markers in the authoring file.
async function inspect(svgText) {
	const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
	if (doc.querySelector("parsererror"))
		throw Error(
			"Invalid SVG: " +
				doc.querySelector("parsererror").textContent.slice(0, 220),
		);
	const svg = document.importNode(doc.documentElement, true);
	document.body.replaceChildren(svg);
	const warnings = new Set(),
		fixes = [];
	const options = [...svg.querySelectorAll("[data-option]")];
	const original = options.map((el) => el.getAttribute("display"));
	const setOption = (i) =>
		options.forEach((el) =>
			el.setAttribute("display", +el.dataset.option === i ? "inline" : "none"),
		);
	const contacts = [];
	// A rigid, explicitly movable assembly may be registered against one control.
	// Keep animated transforms inside this wrapper so their timing is unchanged.
	const aligned = new Set();
	const bounds = (el) => el.getBoundingClientRect();
	const labels = [...svg.querySelectorAll("text")];
	for (const text of labels) {
		if (
			/(?:[$£€¥]\s*\d|\d\s*(?:USD|EUR|GBP)\b|\d{1,2}:\d\d\b)/i.test(
				text.textContent,
			)
		)
			warnings.add("Verify literal against source: " + text.textContent);
	}
	await document.fonts.ready;
	for (const opt of new Set([0, ...options.map((e) => +e.dataset.option)])) {
		setOption(opt);
		for (const label of labels) {
			const width = Number(label.dataset.fit);
			if (!width || width <= 0 || !bounds(label).width) continue;
			const before = label.getComputedTextLength();
			if (before > width + 0.2) {
				label.setAttribute("textLength", String(width));
				label.setAttribute("lengthAdjust", "spacingAndGlyphs");
				fixes.push({ text: label.textContent, before, after: width });
				if (width / before < 0.78)
					warnings.add("Shorten squeezed label: " + label.textContent);
			}
		}
		const animations = svg.getAnimations({ subtree: true });
		const end = Math.max(
			0,
			...animations
				.map((a) => a.effect.getComputedTiming().endTime)
				.filter(Number.isFinite),
		);
		// Fit the whole moving assembly once across the sampled poses, preserving relative positions.
		const assembly = options.find(
			(el) => +el.dataset.option === opt && el.dataset.contain === "1",
		);
		if (assembly) {
			let left = 0,
				top = 0,
				right = 620,
				bottom = 456;
			for (const t of [0, 0.25, 0.5, 0.75, 1]) {
				for (const a of animations) {
					a.pause();
					a.currentTime = t * end;
				}
				const box = assembly.getBBox();
				left = Math.min(left, box.x);
				top = Math.min(top, box.y);
				right = Math.max(right, box.x + box.width);
				bottom = Math.max(bottom, box.y + box.height);
			}
			const scale = Math.min(620 / (right - left), 456 / (bottom - top));
			if (scale < 0.998 && scale >= 0.68) {
				const k = scale * 0.985;
				assembly.setAttribute(
					"transform",
					"translate(" +
						(310 - (k * (left + right)) / 2) +
						" " +
						(228 - (k * (top + bottom)) / 2) +
						") scale(" +
						k +
						")",
				);
				fixes.push({ option: opt, scale: k });
			} else if (scale < 0.68)
				warnings.add("Excessively large scene bounds for option " + opt);
		}
		const tips = [...svg.querySelectorAll("[data-tip]")].filter(
			(el) => el.getClientRects().length,
		);
		const moment = (t) => Number(t.dataset.at ?? 0.5);
		for (const progress of new Set([0, 0.5, 1, ...tips.map(moment)])) {
			for (const a of animations) {
				a.pause();
				a.currentTime = progress * end;
			}
			const frame = bounds(svg);
			for (const tip of tips.filter((e) => moment(e) === progress)) {
				const target = [...svg.querySelectorAll("[data-target]")].find(
					(el) =>
						el.dataset.target === tip.dataset.tip && el.getClientRects().length,
				);
				if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
					warnings.add("Invalid contact time");
					continue;
				}
				if (!target) {
					warnings.add("Missing target: " + tip.dataset.tip);
					continue;
				}
				const t = bounds(target);
				const group = tip.closest("g[data-align]");
				if (
					group &&
					!aligned.has(group) &&
					!group.contains(target) &&
					group.querySelectorAll("[data-tip]").length === 1
				) {
					const current = bounds(tip),
						parent = group.parentElement.getScreenCTM().inverse();
					const goal = new DOMPoint(
						t.x + t.width / 2,
						t.y + t.height / 2,
					).matrixTransform(parent);
					const start = new DOMPoint(
						current.x + current.width / 2,
						current.y + current.height / 2,
					).matrixTransform(parent);
					const dx = goal.x - start.x,
						dy = goal.y - start.y,
						distance = Math.hypot(dx, dy);
					if (distance > 0.5 && distance <= 24) {
						group.setAttribute(
							"transform",
							"translate(" +
								dx +
								" " +
								dy +
								") " +
								(group.getAttribute("transform") || ""),
						);
						fixes.push({ target: tip.dataset.tip, dx, dy });
						aligned.add(group);
					}
				}
				const b = bounds(tip),
					x = b.x + b.width / 2,
					y = b.y + b.height / 2;
				const miss = Math.hypot(
					Math.max(t.left - x, x - t.right, 0),
					Math.max(t.top - y, y - t.bottom, 0),
				);
				contacts.push({ name: tip.dataset.tip, option: opt, progress, miss });
				if (miss > 1)
					warnings.add(
						"Missed " +
							tip.dataset.tip +
							" by " +
							Math.round(miss) +
							"px at " +
							progress,
					);
			}
			const visible = [];
			for (const label of labels) {
				const b = bounds(label);
				if (
					!b.width ||
					!b.height ||
					!label.checkVisibility({
						opacityProperty: true,
						visibilityProperty: true,
					})
				)
					continue;
				if (
					b.x < frame.x - 1 ||
					b.y < frame.y - 1 ||
					b.right > frame.right + 1 ||
					b.bottom > frame.bottom + 1
				)
					warnings.add("Text outside frame: " + label.textContent);
				if (progress === 1 && !label.closest("[data-overlap]")) {
					for (const [other, r] of visible) {
						const area =
							Math.max(
								0,
								Math.min(b.right, r.right) - Math.max(b.left, r.left),
							) *
							Math.max(
								0,
								Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top),
							);
						if (area > 0.32 * Math.min(b.width * b.height, r.width * r.height))
							warnings.add(
								"Check overlapping text: " + other + " / " + label.textContent,
							);
					}
					visible.push([label.textContent, b]);
				}
			}
		}
	}
	options.forEach((el, i) =>
		original[i] === null
			? el.removeAttribute("display")
			: el.setAttribute("display", original[i]),
	);
	return {
		svg: fixes.length ? new XMLSerializer().serializeToString(svg) : svgText,
		fixes,
		contacts,
		warnings: [...warnings],
	};
}
export async function finish(draft, destination, root = process.cwd()) {
	if (!draft || !destination)
		throw Error("Pass draft.json and a fresh output directory");
	return finishGuide(author(draft, root), destination);
}
export async function finishGuide(guide, destination, signal) {
	const out = path.resolve(destination),
		dir = out + "-review";
	if (fs.existsSync(out) || fs.existsSync(dir))
		throw Error("Choose a fresh output directory");
	const loader = process.env.BF_PLAYWRIGHT_ROOT
		? createRequire(
				path.join(path.resolve(process.env.BF_PLAYWRIGHT_ROOT), "package.json"),
			)
		: createRequire(import.meta.url);
	let chromium;
	try {
		({ chromium } = loader("playwright"));
	} catch {
		throw Error(
			"Install Playwright in a trusted tools directory and point BF_PLAYWRIGHT_ROOT there, or run npm ci in the BackendFactory checkout.",
		);
	}
	const browser = await chromium.launch({
		channel:
			process.platform === "win32" && !process.env.CI ? "chrome" : undefined,
		headless: true,
		args: ["--enable-unsafe-swiftshader", "--disable-gpu-watchdog"],
	});
	const cancel = () => {
		void browser.close().catch(() => {});
	};
	signal?.addEventListener("abort", cancel, { once: true });
	try {
		signal?.throwIfAborted();
		const ctx = await browser.newContext({
			viewport: { width: 1480, height: 1024 },
			reducedMotion: "no-preference",
			serviceWorkers: "block",
		});
		const page = await ctx.newPage();
		// The reviewer seeks every frame explicitly. Concurrent autoplay on a
		// software GPU can replace that pose before the pixel readback.
		await page.addInitScript(() => {
			window.__bfFrameReview = true;
		});
		page.setDefaultTimeout(60000);
		const stage = await ctx.newPage();
		await stage.route("**/*", (r) => r.abort());
		await stage.setContent(
			`<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';img-src data:"><body style="margin:0"></body>`,
		);
		const records = [];
		for (const [i, step] of guide.chapters.flatMap((c) => c.steps).entries()) {
			if (!step.image) throw Error("Missing artwork: " + step.title);
			const raw = Buffer.from(step.image.split(",")[1], "base64").toString();
			const { svg, ...record } = await stage
				.evaluate(inspect, raw)
				.catch((e) => {
					throw Error(step.title + ": " + e.message);
				});
			step.image =
				"data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
			records.push({ step: i + 1, title: step.title, ...record });
		}
		const report = {
			...review(guide),
			records,
			sheets: [],
			issuesFromBrowser: [],
		};
		const file = render(guide, out);
		fs.mkdirSync(dir);
		const license = new URL("../vendor/geometry/LICENSE", import.meta.url);
		fs.copyFileSync(license, path.join(out, "GEOMETRY-LICENSE.txt"));
		await page.route("**/*", (r) =>
			r.request().url() === pathToFileURL(file).href ? r.continue() : r.abort(),
		);
		page.on("pageerror", (e) => report.issuesFromBrowser.push(e.message));
		await page.goto(pathToFileURL(file).href);
		await page.bringToFront();
		await page.setViewportSize({ width: 390, height: 844 });
		if (await page.evaluate(() => document.documentElement.scrollWidth > 390))
			report.issuesFromBrowser.push("Mobile page overflow");
		await page.locator("figure").first().scrollIntoViewIfNeeded();
		await page.screenshot({ path: path.join(dir, "mobile.png") });
		await page.setViewportSize({ width: 1480, height: 1024 });
		let row = 0;
		for (const chapter of await page.locator("article").all()) {
			const img = chapter.locator("figure img"),
				slider = chapter.locator("input[type=range]");
			for (const step of await chapter.locator("li button").all()) {
				await step.click();
				const record = records[row++];
				const controls = chapter.locator(".control button");
				const count = await controls.count();
				for (let option = 0; option < Math.max(count, 1); option++) {
					if (count) await controls.nth(option).click();
					const frames = [];
					const seekable = await slider.isVisible();
					if (!seekable) record.warnings.push("No scrub-compatible animation");
					const contact = Number(
						(await slider.getAttribute("data-contact")) || 50,
					);
					for (const t of seekable
						? [...new Set([0, contact, 50, 100])]
						: [100]) {
						if (seekable)
							await slider.evaluate((el, t) => {
								el.value = String(t);
								el.dispatchEvent(new Event("input"));
							}, t);
						if (seekable)
							await slider.evaluate(async (el, t) => {
								const deadline = performance.now() + 15000;
								// Range inputs serialize fractional contact times with
								// browser-dependent precision. Compare normalized positions.
								while (el.dataset.rendered === undefined) {
									if (performance.now() > deadline)
										throw Error("Frame did not render at " + t + "%");
									await new Promise(requestAnimationFrame);
								}
								if (Math.abs(Number(el.dataset.rendered) - t / 100) > 1e-7)
									throw Error("Unexpected rendered position for " + t + "%");
							}, t);
						frames.push(
							await img.evaluate(async (el) => {
								await new Promise((done) =>
									requestAnimationFrame(() => requestAnimationFrame(done)),
								);
								const view = el.parentElement.querySelector("canvas");
								if (window.createCinema && !view)
									throw Error("Chromium needs WebGL 2 for visual review");
								if (!view) await el.decode();
								const canvas = document.createElement("canvas");
								canvas.width = 620;
								canvas.height = 456;
								canvas.getContext("2d").drawImage(view || el, 0, 0, 620, 456);
								return canvas.toDataURL();
							}),
						);
						if (t === 50 || t === 100) {
							const issues = await img.evaluate(
								(el) =>
									el.parentElement.querySelector("canvas")?.dataset.issues,
							);
							if (issues)
								for (const issue of JSON.parse(issues))
									record.warnings.push("option " + option + " · " + issue);
						}
						if (t === contact) {
							const miss = await img.evaluate(
								(el) => el.parentElement.querySelector("canvas")?.dataset.miss,
							);
							if (miss) {
								record.contacts.push({
									name: "reach",
									option,
									progress: contact / 100,
									miss: Number(miss),
								});
								if (Number(miss) > 1)
									record.warnings.push(
										"Unreachable target by " +
											Math.round(Number(miss)) +
											" units in option " +
											option,
									);
							}
						}
					}
					if (seekable && new Set(frames).size < 2)
						record.warnings.push("No visible motion in option " + (option + 1));
					const sheet = await stage.evaluate(async (frames) => {
						const c = document.createElement("canvas");
						c.width = frames.length * 620;
						c.height = 456;
						const g = c.getContext("2d");
						for (const [i, src] of frames.entries()) {
							const img = new Image();
							img.src = src;
							await img.decode();
							g.drawImage(img, i * 620, 0);
						}
						return c.toDataURL();
					}, frames);
					const name = "step-" + row + "-option-" + (option + 1) + ".png";
					fs.writeFileSync(
						path.join(dir, name),
						Buffer.from(sheet.split(",")[1], "base64"),
					);
					report.sheets.push(name);
				}
			}
		}
		fs.writeFileSync(
			path.join(dir, "review.json"),
			JSON.stringify(report, null, 2),
		);
		return { file, dir, report };
	} finally {
		signal?.removeEventListener("abort", cancel);
		await browser.close();
	}
}
if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	finish(process.argv[2], process.argv[3]).then(({ file, dir, report }) => {
		const warnings = [
			...report.issues,
			...report.issuesFromBrowser,
			...report.records.flatMap((r) =>
				r.warnings.map((w) => r.title + " · " + w),
			),
		];
		console.log({
			file,
			dir,
			frames: report.sheets.length + " sheets",
			repairs: report.records.flatMap((r) => r.fixes).length,
			warnings,
			suggestions: report.suggestions,
		});
		if (warnings.length) process.exitCode = 1;
	});
}
