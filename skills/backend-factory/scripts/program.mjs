import { getQuickJS } from "quickjs-emscripten";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fragment, colors } from "./vector.mjs";
import { cinemaAsset } from "./cinema.mjs";
import { studio } from "./portrait.mjs";
import { finishGuide } from "./finish.mjs";

// Only expose pure drawing functions. The guest has no host callbacks.
const kit = readFileSync(
	new URL("../vendor/geometry/kit/iso-kit.mjs", import.meta.url),
	"utf8",
)
	.split("export function holdStill")[0]
	.replace(/^export /gm, "");
function library() {
	const R = (x, y, w, h, r, fill, extra = "") =>
		'<rect x="' +
		x +
		'" y="' +
		y +
		'" width="' +
		w +
		'" height="' +
		h +
		'" rx="' +
		r +
		'" fill="' +
		fill +
		'" ' +
		extra +
		"/>";
	const C = (x, y, r, fill, extra = "") =>
		'<circle cx="' +
		x +
		'" cy="' +
		y +
		'" r="' +
		r +
		'" fill="' +
		fill +
		'" ' +
		extra +
		"/>";
	const E = (x, y, rx, ry, fill, extra = "") =>
		'<ellipse cx="' +
		x +
		'" cy="' +
		y +
		'" rx="' +
		rx +
		'" ry="' +
		ry +
		'" fill="' +
		fill +
		'" ' +
		extra +
		"/>";
	const P = (d, fill, extra = "") =>
		'<path d="' + d + '" fill="' + fill + '" ' + extra + "/>";
	const L = (d, color, w = 2) =>
		P(
			d,
			"none",
			'stroke="' +
				color +
				'" stroke-width="' +
				w +
				'" stroke-linejoin="round" stroke-linecap="round"',
		);
	const G = (transform, body, extra = "") =>
		'<g transform="' + transform + '" ' + extra + ">" + body + "</g>";
	const T = (x, y, text, size, fill, max = 180) =>
		'<text x="' +
		x +
		'" y="' +
		y +
		'" font-size="' +
		size +
		'" font-weight="bold" text-anchor="middle" fill="' +
		fill +
		'" data-fit="' +
		max +
		'">' +
		String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
		"</text>";
	const motions = [];
	const A = (body, frames, px = 0, py = 0) =>
		'<g data-motion="' +
		(motions.push({ frames, px, py }) - 1) +
		'">' +
		body +
		"</g>";
	const slab = (cx, cy, w, d, h, top, edge, azimuth = 45, elevation = 28) => {
		const q = slabOf(
			{ x: -w / 2, y: -d / 2, w, d, r: Math.min(w / 4, d / 4, 15) },
			0,
			h,
			{ origin: [cx, cy], scale: 1, azimuth, elevation },
			8,
			2,
		);
		return (
			P(q.fill, edge) +
			q.shades
				.map((shape, j) =>
					shape ? P(shape, "#000", 'opacity="' + 0.07 * j + '"') : "",
				)
				.join("") +
			P(q.top, top) +
			L(q.bevel || q.crease, "#b9e9e3", 0.8)
		);
	};
	// Art is authored along the local x axis. Keep the hinge fixed during approach and release.
	const pivot = (x, y, tx, ty, paint, rest = 32, id = "hit") => {
		const length = Math.hypot(tx - x, ty - y),
			angle = (Math.atan2(ty - y, tx - x) * 180) / Math.PI;
		const tip = C(
			length,
			0,
			2,
			"transparent",
			'data-tip="' + id + '" data-at="0.5"',
		);
		const joint = A(paint(length) + tip, [
			[0, 0, 0, rest],
			[14, 0, 0, rest],
			[46],
			[55],
			[84, 0, 0, rest],
			[100, 0, 0, rest],
		]);
		return G("translate(" + x + " " + y + ") rotate(" + angle + ")", joint);
	};
	return { R, C, E, P, L, G, T, A, slab, motions, pivot };
}
const env =
	kit +
	"\nconst {R,C,E,P,L,G,T,A,slab,motions,pivot}=(" +
	library.toString() +
	")();\nconst {actor,enamel,lens,shadow}=(" +
	studio.toString() +
	")({A,C,E,G,L,P,R});\n";
export async function compile(program, counts) {
	if (typeof program !== "string" || program.length > 80000)
		throw Error("Invalid program size");
	const q = await getQuickJS(),
		vm = q.newContext();
	const deadline = Date.now() + 2400;
	vm.runtime.setMemoryLimit(48 * 1024 * 1024);
	vm.runtime.setMaxStackSize(600000);
	vm.runtime.setInterruptHandler(() => Date.now() > deadline);
	try {
		const source =
			env +
			"(function(){\n" +
			program +
			"\nreturn JSON.stringify(" +
			JSON.stringify(counts) +
			".map((count,i)=>Array.from({length:count},(_,alt)=>{motions.length=0;const body=draw(i,alt);return {body,motions:motions.slice()}})));})()";
		const result = vm.evalCode(source, "scene.js");
		if (result.error) {
			const message = vm.safeString
				? vm.safeString(result.error)
				: vm.typeof(result.error);
			result.error.dispose();
			throw Error(
				"Scene program did not finish (" +
					message +
					"). Check syntax and undefined names.",
			);
		}
		const raw = result.value.consume((handle) =>
			vm.typeof(handle) === "string" ? vm.getString(handle) : "",
		);
		if (!raw || raw.length > 2500000) throw Error("Invalid scene result");
		return JSON.parse(raw);
	} finally {
		vm.dispose();
	}
}
const gradients = Object.entries(colors)
	.map(
		([id, stops]) =>
			'<linearGradient id="' +
			id +
			'" x2=".52" y2="1">' +
			stops
				.map((s, i) => '<stop offset="' + i / 2 + '" stop-color="' + s + '"/>')
				.join("") +
			"</linearGradient>",
	)
	.join("");
const number = (v = 0, max = 2000) => {
	if (!Number.isFinite(v) || Math.abs(v) > max) throw Error("Invalid keyframe");
	return +v.toFixed(3);
};
function asset(variants, step) {
	if (typeof variants[0].body === "object") return cinemaAsset(variants, step);
	let css = "",
		serial = 0;
	const body = variants
		.map(({ body, motions }, opt) => {
			if (!Array.isArray(motions) || motions.length > 64)
				throw Error("Too many animations");
			let count = 0;
			const art = fragment(body).replace(/data-motion="(\d+)"/g, (_, key) => {
				const { frames, px, py } = motions[Number(key)] ?? {};
				if (!Array.isArray(frames) || frames.length < 2 || frames.length > 32)
					throw Error("Expected 2–32 keyframes");
				const id = "m" + serial++;
				const rule = frames
					.map(
						([t, x, y, deg, o = 1, s = 1]) =>
							number(t, 100) +
							"%{transform:translate(" +
							number(x) +
							"px," +
							number(y) +
							"px) rotate(" +
							number(deg) +
							"deg) scale(" +
							number(s, 8) +
							");opacity:" +
							number(o, 1) +
							"}",
					)
					.join("");
				css +=
					"@keyframes " +
					id +
					"{" +
					rule +
					"}." +
					id +
					"{transform-origin:" +
					number(px) +
					"px " +
					number(py) +
					"px;animation:" +
					id +
					" 3.6s ease-in-out 0s 1 both}";
				count++;
				return 'class="' + id + '"';
			});
			if (!count || !art.includes("<"))
				throw Error("Missing animation in " + step.title);
			return (
				'<g data-contain="1" data-option="' +
				opt +
				'" display="' +
				(opt ? "none" : "inline") +
				'">' +
				art +
				"</g>"
			);
		})
		.join("");
	const metadata =
		variants.length > 1
			? '<metadata id="experiment">' +
				Buffer.from(
					JSON.stringify({
						prompt: step.choice,
						states: [
							{ label: step.normal, detail: step.detail },
							{ label: step.other, detail: step.alternative },
						],
					}),
				).toString("base64") +
				"</metadata>"
			: "";
	const svg =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456" font-family="Arial,sans-serif">' +
		metadata +
		"<defs>" +
		gradients +
		"</defs><style>@media(prefers-reduced-motion:no-preference){" +
		css +
		'}</style><rect width="620" height="456" fill="#102939"/>' +
		body +
		"</svg>";
	return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
export async function proof(program, plan, journey, signal) {
	const counts = plan.steps.map((step) =>
		step.choice && step.normal && step.other && step.alternative ? 2 : 1,
	);
	const scenes = await compile(program, counts);
	if (plan.cinema && scenes.some((row) => row.some((v) => !v.body?.objects)))
		throw Error("Return 3D data objects with objects arrays in every scene");
	const steps = plan.steps.map((step, i) => ({
		title: step.title,
		detail: step.detail,
		file: journey.nodes[i].file,
		line: journey.nodes[i].line,
		image: asset(scenes[i], step),
	}));
	const doc = {
		project: journey.title,
		summary: plan.summary,
		chapters: [
			{
				title: "How it works",
				summary:
					journey.ai +
					" · Illustrated from selected source references. Outcomes are alternatives. No live transaction was performed.",
				steps,
			},
		],
	};
	const root = mkdtempSync(join(tmpdir(), "bf-proof-"));
	try {
		const { file, dir, report } = await finishGuide(
			doc,
			join(root, "guide"),
			signal,
		);
		const frames = report.sheets.map((name) =>
			readFileSync(join(dir, name)).toString("base64"),
		);
		return { html: readFileSync(file, "utf8"), frames, report };
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}
