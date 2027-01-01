import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { snapshot } from "./repository.mjs";
const [folder, repo, recording] = process.argv.slice(2);
assert(
	folder && repo,
	"Usage: node experience.mjs <draft-folder> <checkout> | --concept | --trace <archive>",
);
const dir = path.resolve(folder);
const mode =
	repo === "--concept" ? "concept" : repo === "--trace" ? "trace" : "source";
const read = (name) => fs.readFileSync(path.join(dir, name), "utf8");
const dependency = (name) => {
	for (const req of [
		createRequire(path.join(dir, "app.js")),
		createRequire(import.meta.url),
	]) {
		try {
			return req.resolve(name);
		} catch {}
	}
	throw Error("Install " + name + " in the isolated draft directory");
};
const { build } = createRequire(import.meta.url)(dependency("esbuild"));
const { chromium } = createRequire(import.meta.url)(dependency("playwright"));
const three = path.resolve(dependency("three"), "../../..");
let verification, evidence;
if (mode === "concept") {
	const model = JSON.parse(read("model.json"));
	assert(
		typeof model.subject === "string" && model.subject.trim(),
		"Missing subject",
	);
	for (const field of ["principles", "assumptions", "checks"]) {
		assert(
			Array.isArray(model[field]) &&
				model[field].length &&
				model[field].every((x) => typeof x === "string" && x.trim()),
			"Missing model " + field,
		);
	}
	verification = "concept model • " + model.checks.length + " declared checks";
} else if (mode === "trace") {
	assert(recording, "Missing trace archive");
	const { readTrace } = await import("./recording.mjs");
	const trace = readTrace(recording);
	assert.deepEqual(
		JSON.parse(read("trace.json")),
		trace,
		"Stale trace. Regenerate trace.json from the recording.",
	);
	verification = trace.source + " • " + trace.spans.length + " verified spans";
} else {
	const root = fs.realpathSync(repo);
	const sources = JSON.parse(read("sources.json"));
	assert(Array.isArray(sources) && sources.length, "Missing source references");
	for (const row of sources) {
		assert(
			!path.isAbsolute(row.file) &&
				!row.file.split(/[\\/]/).some((p) => p.startsWith(".")),
			"Use relative source paths",
		);
		const real = fs.realpathSync(path.resolve(root, row.file));
		assert(real.startsWith(root + path.sep), "Source outside checkout");
		const lines = fs.readFileSync(real, "utf8").split(/\r?\n/);
		assert(
			Number.isInteger(row.line) &&
				row.anchor?.trim() &&
				lines[row.line - 1]?.includes(row.anchor),
			"Stale source " + row.file + "#" + row.line,
		);
	}
	verification = sources.length + " verified anchors";
	if (fs.existsSync(path.join(dir, "journey.json"))) {
		const journey = JSON.parse(read("journey.json"));
		evidence = snapshot(root, sources, journey);
		verification += " • " + journey.paths.length + " source-linked paths";
	}
}
if (mode !== "source" || evidence)
	assert(
		fs.existsSync(path.join(dir, "check.mjs")),
		"Missing interaction checks",
	);
const page = read("page.html");
assert.equal(
	page.split("/*bundle*/").length,
	2,
	"Need one inline script with /*bundle*/",
);
const result = await build({
	entryPoints: [path.join(dir, "app.js")],
	bundle: true,
	write: false,
	minify: true,
	format: "iife",
	metafile: true,
	nodePaths: [three],
	loader: {
		".png": "dataurl",
		".jpg": "dataurl",
		".jpeg": "dataurl",
		".webp": "dataurl",
	},
	alias: {
		"backend-factory/mechanics": fileURLToPath(
			new URL("./mechanics.mjs", import.meta.url),
		),
		"backend-factory/artwork": fileURLToPath(
			new URL("./artwork.mjs", import.meta.url),
		),
		"backend-factory/portrait": fileURLToPath(
			new URL("./figure3d.mjs", import.meta.url),
		),
		"backend-factory/spatial": fileURLToPath(
			new URL("./spatial.mjs", import.meta.url),
		),
	},
	legalComments: "inline",
});
if (evidence) {
	for (const required of ["journey.json", "sources.json"])
		assert(
			Object.keys(result.metafile.inputs).some(
				(file) => path.resolve(file) === path.join(dir, required),
			),
			"Import " + required + " into the scene",
		);
}
if (mode !== "source") {
	const required = mode === "concept" ? "model.json" : "trace.json";
	assert(
		Object.keys(result.metafile.inputs).some(
			(file) => path.resolve(file) === path.join(dir, required),
		),
		"Import " + required + " into the scene",
	);
}
const license = fs.readFileSync(
	path.resolve(dependency("three"), "../../LICENSE"),
	"utf8",
);
const file = path.join(dir, "index.html");
fs.writeFileSync(
	file,
	page.replace(
		"/*bundle*/",
		() =>
			"/*! " +
			license +
			" */\n" +
			result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
	),
);
const browser = await chromium.launch({
	headless: true,
	args: ["--enable-unsafe-swiftshader"],
	...(process.env.BF_CHANNEL ? { channel: process.env.BF_CHANNEL } : {}),
});
try {
	const errors = [];
	for (const [name, width, height] of [
		["desktop", 1440, 960],
		["phone", 390, 844],
	]) {
		const p = await browser.newPage({
			viewport: { width, height },
			offline: true,
		});
		p.on("pageerror", (err) => errors.push(err.message));
		p.on("request", (r) => {
			if (
				![pathToFileURL(file).href].includes(r.url()) &&
				!/^(data|blob):/.test(r.url())
			)
				errors.push("External resource " + r.url().split("?")[0]);
		});
		await p.goto(pathToFileURL(file).href);
		const art = p.locator("[data-artwork]:visible");
		const capture = async (label) => {
			await p.waitForTimeout(450);
			if (await art.count()) {
				await art
					.locator("img")
					.evaluateAll((images) =>
						Promise.all(images.map((img) => img.decode())),
					);
				const clipped = await art.evaluateAll((layers) =>
					layers.some((layer) => {
						const outer = layer.getBoundingClientRect();
						return [...layer.querySelectorAll("[data-art-panel]")].some(
							(node) => {
								const r = node.getBoundingClientRect();
								return (
									r.width > 0 &&
									(r.left < outer.left - 1 ||
										r.top < outer.top - 1 ||
										r.right > outer.right + 1 ||
										r.bottom > outer.bottom + 1 ||
										node.scrollWidth > node.clientWidth + 1 ||
										node.scrollHeight > node.clientHeight + 1)
								);
							},
						);
					}),
				);
				if (clipped) errors.push(label + " interactive image panel clipped");
			}
			const ok = await p.evaluate(
				() =>
					document.documentElement.scrollWidth <= innerWidth + 1 &&
					Array.from(
						document.querySelectorAll("canvas,[data-artwork] img"),
					).some((c) => c.clientWidth > 100 && c.clientHeight > 100),
			);
			if (!ok) errors.push(label + " overflow or missing canvas");
			await p.screenshot({
				path: path.join(dir, label + ".png"),
				fullPage: true,
			});
		};
		const frames = new Map();
		await capture(name);
		if (fs.existsSync(path.join(dir, "check.mjs"))) {
			const check = await import(pathToFileURL(path.join(dir, "check.mjs")));
			await check.default(
				p,
				async (label) => {
					assert(/^[\w-]+$/.test(label));
					await capture(name + "-" + label);
					if (
						!(await art.count()) &&
						/^(machine|subject|backend|outcome|concept|trace)-/.test(label)
					) {
						const canvas = await p
							.locator("canvas:visible")
							.first()
							.screenshot();
						for (const [other, bytes] of frames)
							if (canvas.equals(bytes))
								errors.push(
									name + " identical 3D viewport in " + other + " and " + label,
								);
						frames.set(label, canvas);
					}
				},
				name,
			);
		}
		if (mode !== "source" || evidence)
			assert(
				frames.size >= 2,
				"Capture two distinct 3D poses using " + mode + "- labels",
			);
		await p.close();
	}
	assert.deepEqual(errors, []);
	if (evidence) {
		assert.deepEqual(
			snapshot(
				repo,
				JSON.parse(read("sources.json")),
				JSON.parse(read("journey.json")),
			),
			evidence,
			"Sources changed during verification",
		);
		fs.writeFileSync(
			path.join(dir, "snapshot.json"),
			JSON.stringify(evidence, null, 2),
		);
	}
	console.log("Offline checks passed", file, verification);
} finally {
	await browser.close();
}
