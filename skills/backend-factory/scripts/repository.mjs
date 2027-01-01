import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const skip =
	/^(?:node_modules|vendor|target|dist|out|build|coverage|generated|tmp|venv|__pycache__|secrets?|credentials?|private[-_]keys?)$/i;
const source =
	/\.(?:[cm]?[jt]sx?|py|rb|php|go|rs|java|kt|cs|swift|vue|svelte|dart|exs?|scala|sql|prisma|graphql|proto|html|c|cpp|h|lua|clj|sh|fs|css|scss)$/i;
function safe(root, name) {
	assert(
		typeof name === "string" &&
			!path.isAbsolute(name) &&
			!name.includes(":") &&
			!name.split(/[\\/]/).some((s) => !s || s.startsWith(".") || skip.test(s)),
		"Use a relative source path",
	);
	const full = fs.realpathSync(path.join(root, name));
	assert(full.startsWith(root + path.sep), "Source outside checkout");
	return full;
}
function git(root, args) {
	return execFileSync(
		"git",
		["-c", "core.fsmonitor=false", "-C", root, ...args],
		{
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
			maxBuffer: 32 * 1024 * 1024,
			windowsHide: true,
		},
	);
}
function revision(root) {
	try {
		return git(root, ["rev-parse", "--short=12", "HEAD"]).trim();
	} catch {
		return null;
	}
}
function words(s) {
	return s
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
		.map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
}
export function discover(checkout, question) {
	const root = fs.realpathSync(checkout);
	const stop = new Set(
		"the and for why how what where when do does doe from our here work this repo code project are with show happen my in to me is it".split(
			" ",
		),
	);
	const terms = [
		...new Set(words(question).filter((t) => t.length > 1 && !stop.has(t))),
	].slice(0, 12);
	assert(terms.length, "Supply a feature name");
	const candidates = [],
		dirs = [""];
	let scanned = 0,
		skipped = 0;
	let tracked;
	try {
		tracked = new Set(
			git(root, [
				"ls-files",
				"--cached",
				"--others",
				"--exclude-standard",
				"-z",
			]).split("\0"),
		);
	} catch {}
	while (dirs.length && scanned < 30000) {
		const dir = dirs.shift();
		for (const e of fs.readdirSync(path.join(root, dir), {
			withFileTypes: true,
		})) {
			if (e.name.startsWith(".") || skip.test(e.name) || e.isSymbolicLink())
				continue;
			const file = dir ? dir + "/" + e.name : e.name;
			if (e.isDirectory()) {
				dirs.push(file);
				continue;
			}
			if (
				!e.isFile() ||
				!source.test(file) ||
				/\.min\.|\.generated\.|\.d\.ts$|(?:^|[.\-_])(?:secret|credentials?|passwords?|tokens?\.local)(?:[.\-_]|$)/i.test(
					e.name,
				) ||
				(tracked && !tracked.has(file))
			)
				continue;
			if (scanned >= 30000) break;
			const full = path.join(root, file);
			if (fs.statSync(full).size > 1024 * 1024) {
				skipped++;
				continue;
			}
			scanned++;
			const body = fs.readFileSync(full, "utf8"),
				name = words(file),
				base = words(e.name);
			const hits = terms.filter(
				(t) => name.includes(t) || body.toLowerCase().includes(t),
			);
			if (!hits.length) continue;
			const lines = [];
			let peak = 0;
			for (const [i, line] of body.split(/\r?\n/).entries()) {
				const lower = line.toLowerCase();
				const score = hits.filter((t) => lower.includes(t)).length;
				if (score > peak) {
					peak = score;
					lines.length = 0;
				}
				if (score && score === peak && lines.length < 5) lines.push(i + 1);
			}
			const score =
				hits.length * 4 +
				peak * 3 +
				terms.filter((t) => name.includes(t)).length * 4 +
				terms.filter((t) => base.includes(t)).length * 6;
			const kind = /(^|[./_-])(spec|test|tests|__tests__)([./_-]|$)/i.test(file)
				? "tests"
				: /controller|route|endpoint|handler/i.test(file)
					? "entry"
					: /\.(?:[jt]sx|vue|html|svelte|swift|dart)$|screen|component/i.test(
								file,
							)
						? "interface"
						: /schema|migration|\.sql$|repository/i.test(file)
							? "storage"
							: "logic";
			candidates.push({ file, kind, score, lines });
		}
	}
	candidates.sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
	const groups = {};
	for (const c of candidates) {
		const rows = (groups[c.kind] ??= []);
		if (rows.length < 12) rows.push(c);
	}
	return {
		revision: revision(root),
		terms,
		scanned,
		skipped,
		truncated: dirs.length > 0 || scanned >= 30000,
		matched: candidates.length,
		groups,
	};
}

export function validateJourney(journey, sources) {
	const text = (x) => typeof x === "string" && x.trim().length > 0;
	assert(
		text(journey.question) &&
			journey.paths?.length &&
			Array.isArray(journey.paths),
		"Missing question or paths",
	);
	for (const branch of journey.paths) {
		assert(
			[branch.name, branch.condition, branch.outcome].every(text) &&
				Array.isArray(branch.steps) &&
				branch.steps.length,
			"Incomplete path",
		);
		for (const step of branch.steps) {
			assert(
				text(step.action) &&
					text(step.effect) &&
					Array.isArray(step.refs) &&
					step.refs.length,
				"Missing action, effect or refs",
			);
			for (const ref of step.refs)
				assert(
					Number.isInteger(ref) && ref >= 0 && ref < sources.length,
					"Unknown source index " + ref,
				);
		}
	}
}

export function snapshot(checkout, sources, journey) {
	const root = fs.realpathSync(checkout);
	validateJourney(journey, sources);
	const files = {};
	for (const { file } of sources) {
		if (Object.hasOwn(files, file)) continue;
		const data = fs.readFileSync(safe(root, file));
		files[file] = createHash("sha256").update(data).digest("hex");
	}
	return { revision: revision(root), files };
}
export function impact(checkout, draft, base) {
	const root = fs.realpathSync(checkout);
	const read = (f) => JSON.parse(fs.readFileSync(path.join(draft, f), "utf8"));
	const sources = read("sources.json"),
		journey = read("journey.json"),
		prior = read("snapshot.json");
	validateJourney(journey, sources);
	let changed;
	if (base) {
		assert(/^[a-zA-Z0-9][\w./~^-]*$/.test(base), "Invalid revision");
		const sha = git(root, ["rev-parse", "--verify", base + "^{commit}"]).trim();
		changed = new Set(
			git(root, [
				"diff",
				"--no-ext-diff",
				"--no-textconv",
				"--no-renames",
				"--name-only",
				"--relative",
				"-z",
				sha,
				"--",
				".",
			])
				.split("\0")
				.filter(Boolean),
		);
	} else {
		changed = new Set();
		for (const [file, digest] of Object.entries(prior.files)) {
			try {
				const data = fs.readFileSync(safe(root, file));
				if (createHash("sha256").update(data).digest("hex") !== digest)
					changed.add(file);
			} catch {
				changed.add(file);
			}
		}
	}
	const paths = journey.paths
		.map((p) => ({
			name: p.name,
			steps: p.steps
				.filter((s) => s.refs.some((i) => changed.has(sources[i].file)))
				.map((s) => s.action),
		}))
		.filter((p) => p.steps.length);
	return {
		base: base || prior.revision,
		revision: revision(root),
		changed: [...changed].filter((f) => Object.hasOwn(prior.files, f)),
		paths,
	};
}
// Standalone review without executing code or embedding the source text.
export function report(checkout, draft, base) {
	const result = impact(checkout, draft, base);
	const read = (f) => JSON.parse(fs.readFileSync(path.join(draft, f), "utf8"));
	const journey = read("journey.json"),
		sources = read("sources.json");
	const esc = (v) =>
		String(v)
			.replaceAll("&", "&amp;")
			.replaceAll("<", "&lt;")
			.replaceAll(">", "&gt;");
	const changed = new Set(result.changed);
	return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Source review</title>
 <style>body{font:16px/1.5 system-ui;background:#f5f6f3;color:#192f36;max-width:900px;margin:5vh auto;padding:0 5vw;overflow-wrap:anywhere}h1{line-height:1.1}section{background:white;padding:1rem 1.5rem;margin:1rem 0;border-radius:16px}ol{padding:0;list-style:none;counter-reset:step}li{counter-increment:step;border-left:3px solid #b6c7ca;padding:10px 16px}li:before{content:counter(step) "  ";font-weight:bold}li.flag{background:#fff3d4;border-color:#b75200}strong{color:#944400}code{display:block;font-size:.85rem}a{color:#00675b}summary{cursor:pointer}</style>
 <a href="./index.html">Open walkthrough</a><h1>${esc(journey.question)}</h1>
 <p>Comparing ${esc(result.base || "the saved snapshot")} with the checkout. ${changed.size} cited files changed. Highlighted steps need review. Other code may also affect behavior.</p>
 ${journey.paths
		.map(
			(p) =>
				`<section><h2>${esc(p.name)}</h2><p>${esc(p.condition)}</p><ol>${p.steps
					.map((s) => {
						const rows = s.refs.map((i) => sources[i]),
							flag = rows.some((r) => changed.has(r.file));
						return `<li class="${flag ? "flag" : ""}"><b>${esc(s.action)}</b>${flag ? " <strong>Review</strong>" : ""}<br>${esc(s.effect)}<details ${flag ? "open" : ""}><summary>Saved locations</summary>${rows.map((r) => `<code>${changed.has(r.file) ? "Changed · " : ""}${esc(r.file)}#L${esc(r.line)}</code>`).join("")}</details></li>`;
					})
					.join("")}</ol><p>${esc(p.outcome)}</p></section>`,
		)
		.join("")}</html>`;
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const [, , mode, root, arg, base] = process.argv;
	assert(
		["scan", "impact", "report"].includes(mode) && root && arg,
		"Use scan <checkout> <question> or impact|report <checkout> <draft> [git-base]",
	);
	if (mode === "report") {
		const out = path.join(arg, "changes.html");
		const html = report(root, arg, base);
		fs.writeFileSync(out, html, { flag: "wx" });
		console.log(out);
	} else
		console.log(
			JSON.stringify(
				mode === "scan" ? discover(root, arg) : impact(root, arg, base),
				null,
				2,
			),
		);
}
