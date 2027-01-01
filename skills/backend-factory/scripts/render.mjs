import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const esc = (v) =>
	String(v)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
const md = (v) => esc(v).replace(/([\\`*_{}[\]()#+!|~])/g, "\\$1");
const clean = (s, n) => {
	if (
		typeof s !== "string" ||
		!s.trim() ||
		s.length > n ||
		/[\x00-\x1f]/.test(s)
	)
		throw Error(
			"Expected non-empty single-line text up to " + n + " characters",
		);
	return s.trim();
};
function read(base, name, max = 2000000) {
	if (
		path.isAbsolute(name) ||
		name.includes("\\") ||
		name.split("/").some((x) => !x || x.startsWith(".") || x === "node_modules")
	)
		throw Error("Use visible relative paths");
	const full = fs.realpathSync(path.join(base, name));
	const stat = fs.statSync(full);
	if (
		!full.startsWith(fs.realpathSync(base) + path.sep) ||
		!stat.isFile() ||
		stat.size > max
	)
		throw Error("Invalid or oversized file");
	return fs.readFileSync(full, "utf8");
}
export function author(file, root = process.cwd()) {
	if (fs.statSync(file).size > 1000000) throw Error("Draft exceeds 1 MB");
	const draft = JSON.parse(fs.readFileSync(file, "utf8"));
	const base = path.dirname(file);
	if (
		!Array.isArray(draft.chapters) ||
		!draft.chapters.length ||
		draft.chapters.length > 30
	)
		throw Error("Use 1–30 chapters");
	let bytes = 0;
	return {
		project: clean(draft.project, 100),
		summary: clean(draft.summary, 640),
		chapters: draft.chapters.map((ch) => {
			if (!Array.isArray(ch.steps) || !ch.steps.length || ch.steps.length > 40)
				throw Error("Use 1–40 steps");
			return {
				title: clean(ch.title, 130),
				summary: clean(ch.summary, 600),
				steps: ch.steps.map((s) => {
					const file = clean(s.file, 320),
						anchor = clean(s.anchor, 360);
					const source = read(root, file);
					const pos = source.indexOf(anchor);
					if (pos < 0 || source.lastIndexOf(anchor) !== pos)
						throw Error(
							"Missing or ambiguous anchor in " + file + " for " + s.title,
						);
					const step = {
						file,
						line: source.slice(0, pos).split("\n").length,
						title: clean(s.title, 110),
						detail: clean(s.detail, 900),
					};
					if (s.art) {
						const svg = read(base, clean(s.art, 200), 400000);
						if (
							!/^\s*<svg\s/i.test(svg) ||
							/<(?:script|foreignObject|image|iframe)\b|\bon\w+\s*=|\bhref\s*=\s*["'](?!#)|@import|<!DOCTYPE/i.test(
								svg,
							)
						)
							throw Error("Use self-contained, script-free SVG artwork");
						if ((bytes += Buffer.byteLength(svg)) > 8000000)
							throw Error("Artwork exceeds 8 MB");
						step.image =
							"data:image/svg+xml;base64," +
							Buffer.from(svg).toString("base64");
					}
					return step;
				}),
			};
		}),
	};
}
function diagram(ch, i) {
	const start = Math.max(0, Math.min(i - 2, ch.steps.length - 5)),
		shown = ch.steps.slice(start, start + 5);
	const cards = shown
		.map((s, k) => {
			const on = k + start === i,
				x = 33 + k * 22,
				y = 61 + k * 72 + (5 - shown.length) * 34;
			const short = (v, n) => esc(v.length > n ? v.slice(0, n - 1) + "…" : v);
			return (
				'<g transform="translate(' +
				x +
				" " +
				y +
				')"><rect x="4" y="6" rx="10" width="463" height="61" fill="#081b29"/><rect rx="10" width="463" height="61" fill="' +
				(on ? "#c5fa80" : "#1e3d4d") +
				'" stroke="' +
				(on ? "#dcffa8" : "#315363") +
				'"/><circle cx="31" cy="30" r="17" fill="#0c2230"/><text x="31" y="35" fill="#aeebbe" text-anchor="middle" font-size="14">' +
				String(start + k + 1).padStart(2, "0") +
				'</text><text x="63" y="26" font-weight="bold" font-size="17" fill="' +
				(on ? "#102b36" : "#f3f9fb") +
				'">' +
				short(s.title, 38) +
				'</text><text x="63" y="46" font-size="13" fill="' +
				(on ? "#275248" : "#abd0d4") +
				'">' +
				short(s.file.split("/").pop(), 40) +
				(s.line ? " · L" + s.line : "") +
				"</text></g>"
			);
		})
		.join("");
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456" font-family="Arial,sans-serif"><defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#345160"/></pattern></defs><rect width="620" height="456" rx="18" fill="#0e2635"/><rect width="620" height="456" rx="18" fill="url(#grid)"/><text x="34" y="34" font-size="13" letter-spacing="2" fill="#a4eac2">SOURCE WALKTHROUGH</text>' +
		cards +
		"</svg>"
	);
}
export function buildGuide(guide) {
	const { project, summary, chapters } = guide;
	if (!chapters.length)
		throw Error(
			"No matching source found. Try another feature or use the agent skill.",
		);
	const fig = (ch, i) =>
		ch.steps[i].image ||
		"data:image/svg+xml;base64," +
			Buffer.from(diagram(ch, i)).toString("base64");
	const files = new Map();
	const text = [
		"# " + md(project),
		"",
		md(summary),
		"",
		"_Source walkthrough · Inferred from code_",
		"",
	];
	const nav = [],
		body = [];
	chapters.forEach((ch, j) => {
		const id = "flow-" + (j + 1);
		nav.push(
			'<a href="#' +
				id +
				'"><span>' +
				String(j + 1).padStart(2, "0") +
				"</span>" +
				esc(ch.title) +
				"</a>",
		);
		text.push("## " + md(ch.title), "", md(ch.summary), "");
		const art = ch.steps[0].image;
		const cover = id + ".svg";
		files.set(
			cover,
			art ? Buffer.from(art.split(",")[1], "base64") : diagram(ch, 0),
		);
		text.push("![" + md(ch.title) + "](" + cover + ")", "");
		const steps = ch.steps
			.map((s, i) => {
				const ref = s.file + (s.line ? ":" + s.line : "");
				text.push(
					i +
						1 +
						". **" +
						md(s.title) +
						"** — " +
						md(s.detail) +
						" (" +
						md(ref) +
						")",
				);
				return (
					'<li><button data-step="' +
					i +
					'"><span>' +
					String(i + 1).padStart(2, "0") +
					"</span>" +
					esc(s.title) +
					'</button><div class="note"><p>' +
					esc(s.detail) +
					"</p><code>" +
					esc(ref) +
					"</code></div></li>"
				);
			})
			.join("");
		text.push("");
		body.push(
			'<article id="' +
				id +
				'"><small>CHAPTER ' +
				String(j + 1).padStart(2, "0") +
				" &nbsp; / &nbsp; " +
				ch.steps.length +
				" STEPS</small><h2>" +
				esc(ch.title) +
				"</h2><p>" +
				esc(ch.summary) +
				'</p><section><figure><img alt="' +
				esc(ch.title) +
				'" src="' +
				fig(ch, 0) +
				'"><div><button class="back">← Back</button><button class="play">Play</button><button class="next">Next →</button></div></figure><ol>' +
				steps +
				"</ol></section></article>",
		);
	});
	const assets = chapters.map((ch) => ch.steps.map((_, i) => fig(ch, i)));
	let shell = fs.readFileSync(new URL("guide.html", import.meta.url), "utf8");
	if (
		chapters.some((c) =>
			c.steps.some(
				(s) =>
					s.image &&
					Buffer.from(s.image.split(",")[1], "base64")
						.toString()
						.includes('<metadata id="cinema">'),
			),
		)
	) {
		const js = fs.readFileSync(
			new URL("../../../dist/ui/cinema.js", import.meta.url),
			"utf8",
		);
		shell = shell.replace(
			"<script>",
			() =>
				"<script>" +
				js.replace(/<\/script/gi, "<\\/script") +
				"<\/script><script>",
		);
	}
	const data = {
		project: esc(project),
		summary: esc(summary),
		nav: nav.join(""),
		body: body.join(""),
		assets: JSON.stringify(assets),
	};
	files.set(
		"index.html",
		shell.replace(/@@(\w+)@@/g, (_, k) => data[k]),
	);
	files.set("README.md", text.join("\n"));
	return files;
}
export function render(guide, out) {
	const folder = path.resolve(out);
	const files = buildGuide(guide);
	if (fs.existsSync(folder))
		throw Error("Output already exists. Choose a new folder.");
	fs.mkdirSync(folder, { recursive: true });
	for (const [name, content] of files)
		fs.writeFileSync(path.join(folder, name), content, { flag: "wx" });
	return path.join(folder, "index.html");
}
if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	try {
		console.log(
			render(author(process.argv[2]), process.argv[3] || "backend-guide"),
		);
	} catch (e) {
		console.error(e.message);
		process.exitCode = 1;
	}
}
