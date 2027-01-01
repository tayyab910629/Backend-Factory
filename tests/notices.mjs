import fs from "node:fs";
import path from "node:path";
const lock = JSON.parse(fs.readFileSync("package-lock.json")).packages;
const lines = [
	"BackendFactory · Third-party notices",
	"Anatomy · https://github.com/wheresryan22/anatomy · MIT · Copyright (c) 2026 Ryan · selected geometry modules and references · see skills/backend-factory/vendor/anatomy/LICENSE",
	"OpenTelemetry Proto 1.7.0 · https://github.com/open-telemetry/opentelemetry-proto/tree/v1.7.0 · Apache-2.0 · unmodified subset · see proto/LICENSE",
	"Installed packages below include build and test tools. Libraries are used without source edits. Browser modules are bundled and minified. Preserve upstream notices and licence terms when redistributing.",
];
for (const [dir, pkg] of Object.entries(lock)) {
	if (!dir.startsWith("node_modules/") || pkg.link || !fs.existsSync(dir))
		continue;
	const info = JSON.parse(fs.readFileSync(path.join(dir, "package.json")));
	lines.push(
		"\n----------------\n" +
			info.name +
			" " +
			pkg.version +
			" · " +
			info.license +
			"\n" +
			pkg.resolved,
	);
	const files = fs
		.readdirSync(dir)
		.filter(
			(f) =>
				/^(license|licence|notice|copyright|copying)([.-]|$)/i.test(f) &&
				fs.statSync(path.join(dir, f)).isFile(),
		);
	for (const f of files)
		lines.push(fs.readFileSync(path.join(dir, f), "utf8").trim());
	if (!files.length) {
		const supplement = {
			"@react-three/fiber": "fiber",
			maath: "maath",
			"@esbuild/win32-x64": "esbuild",
		}[info.name];
		if (supplement)
			lines.push(fs.readFileSync("licenses/" + supplement + ".txt", "utf8"));
		else if (["pg-types", "pgpass"].includes(info.name)) {
			const text = fs.readFileSync(path.join(dir, "README.md"), "utf8");
			lines.push(text.slice(text.search(/copyright/i)));
		} else if (info.license === "MIT")
			lines.push(
				"Upstream author: " + (info.author?.name || info.author || info.name),
				fs
					.readFileSync("LICENSE", "utf8")
					.split("Permission is hereby")[1]
					.replace(/^ granted/, "Permission is hereby granted"),
			);
		else lines.push("Apache-2.0 text included in proto/LICENSE");
	}
}
fs.writeFileSync(
	"NOTICES.txt",
	lines
		.join("\n")
		.replace(/[ \t]+$/gm, "")
		.trim() + "\n",
);
