// Read only design candidates. Never evaluate a checkout's configuration.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(process.argv[2] || ".");
const files = [],
	dirs = [root];
const skip =
	/^(?:node_modules|vendor|coverage|dist|build|out|target|public-assets|__pycache__|generated|tmp|venv)$/i;
let visited = 0;
while (dirs.length && visited++ < 5000) {
	const dir = dirs.shift();
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		if (e.name.startsWith(".") || e.isSymbolicLink() || skip.test(e.name))
			continue;
		const p = path.join(dir, e.name);
		if (e.isDirectory()) {
			dirs.push(p);
			continue;
		}
		if (
			!e.isFile() ||
			!/(?:\.(?:css|scss|less)|(?:theme|palette|tokens|colors|tailwind.config|design-system)[\w.-]*\.(?:[cm]?[tj]sx?|json))$/i.test(
				e.name,
			) ||
			/\.min\./.test(e.name) ||
			fs.statSync(p).size > 400000
		)
			continue;
		files.push(p);
	}
}
const rank = (p) =>
	Number(
		/globals?|theme|tokens|tailwind|palette|colors|variables|index\.css|app\.css/i.test(
			path.basename(p),
		),
	);
const report = [];
for (const f of files
	.sort((a, b) => rank(b) - rank(a) || a.localeCompare(b))
	.slice(0, 150)) {
	const tokens = [];
	for (const [i, line] of fs.readFileSync(f, "utf8").split(/\r?\n/).entries()) {
		const declarations = line.matchAll(
			/(?:^|[\s{;,])["']?([\w-]+)["']?\s*:\s*["']?([^;}"'\n]{1,100})/g,
		);
		for (const [, key, value] of declarations) {
			if (
				!/^(?:--|color|background|accent|primary|secondary|brand|surface|font|radius|border|text|ink|muted|neutral|[0-9])/i.test(
					key,
				) ||
				/url\(|https?:|secret|password|token|key\b/i.test(value + key)
			)
				continue;
			if (
				!/^(?:#[\da-f]{3,8}\b|(?:oklch|hsl[a]?|rgb[a]?|var|color)\(|[.\d]+(?:px|rem|\s)|[a-z]+(?:[ ,\-]|$))/i.test(
					value,
				)
			)
				continue;
			tokens.push([i + 1, key, value.trim()]);
		}
		if (tokens.length >= 42) break;
	}
	if (tokens.length)
		report.push({
			file: path.relative(root, f).split(path.sep).join("/"),
			tokens: tokens.slice(0, 42),
		});
	if (report.length >= 12) break;
}
console.log(
	JSON.stringify({
		candidates: report,
		limited: dirs.length > 0 || files.length > 150 || report.length === 12,
	}),
);
