import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import type { Project, Station } from "../../../packages/core/src/map";
const kinds: Record<string, string> = {
	pg: "store",
	postgres: "store",
	mysql: "store",
	mysql2: "store",
	mongoose: "store",
	mongodb: "store",
	"@prisma/client": "store",
	sqlite3: "store",
	"better-sqlite3": "store",
	"node:sqlite": "store",
	redis: "cache",
	ioredis: "cache",
	bull: "queue",
	bullmq: "queue",
	kafkajs: "queue",
	amqplib: "queue",
	stripe: "external",
	axios: "external",
	undici: "external",
	express: "api",
	fastify: "api",
	"@nestjs/core": "api",
	"node:http": "api",
	http: "api",
	koa: "api",
	hono: "api",
};
const clean = (v: string) => v.replace(/[^a-zA-Z0-9._/-]/g, "-").slice(-60);
export function discover(root = process.cwd()): Project {
	const files = new Map<string, string>(),
		dirs = [""],
		packages = new Map<string, string>();
	let limited = false,
		total = 0,
		visited = 0;
	while (dirs.length && visited < 12000 && total < 12e6 && files.size < 600) {
		const dir = dirs.shift()!;
		try {
			for (const entry of fs
				.readdirSync(path.join(root, dir), { withFileTypes: true })
				.sort((a, b) => a.name.localeCompare(b.name))) {
				if (++visited > 12000 || total >= 12e6 || files.size >= 600) {
					limited = true;
					break;
				}
				const name = entry.name,
					file = path.posix.join(dir, name);
				if (name.startsWith(".") || entry.isSymbolicLink()) continue;
				if (entry.isDirectory()) {
					if (
						!/^(node_modules|build|dist|out|target|coverage|test-results|playwright-report|vendor|__tests__|tests?|fixtures|venv|evidence|examples|generated)$/i.test(
							name,
						)
					)
						dirs.push(file);
					continue;
				}
				if (
					!entry.isFile() ||
					(!/\.[mc]?[tj]sx?$/.test(name) && name !== "package.json") ||
					/\.(spec|test|min|d|config)\./.test(name)
				)
					continue;
				const full = path.join(root, file);
				const size = fs.statSync(full).size;
				if (size > 300000) {
					limited = true;
					continue;
				}
				total += size;
				const content = fs.readFileSync(full, "utf8");
				if (name === "package.json") {
					try {
						const pkg = JSON.parse(content);
						if (typeof pkg.name === "string") packages.set(dir, pkg.name);
					} catch {
						limited = true;
					}
				} else files.set(file, content);
			}
		} catch {
			limited = true;
		}
	}
	const nodes: Station[] = [],
		ids = new Map<string, number>();
	function add(id: string, node: Station) {
		if (!ids.has(id)) {
			ids.set(id, nodes.length);
			nodes.push(node);
		}
		return ids.get(id)!;
	}
	const resolve = (key: string) => {
		const stem = key.replace(/\.[cm]?js$/, "");
		return [
			key,
			...[".ts", ".tsx", ".js", ".cjs", ".mjs", ".jsx", ".mts", ".cts"].flatMap(
				(x) => [stem + x, stem + "/index" + x],
			),
		].find((f) => files.has(f));
	};
	const short = (file: string) =>
		clean(
			file
				.replace(/\.[^.]+$/, "")
				.replace(/(^|\/)src\//g, "$1")
				.replace(/\/index$/, ""),
		);
	function station(file: string) {
		return add(file, {
			name: short(file),
			detail: clean(file),
			tags: [],
			kind: "module",
			links: [],
		});
	}
	for (const [file, source] of files) {
		const i = station(file),
			node = nodes[i];
		const link = (j: number) => {
			if (i !== j && !node.links.includes(j) && node.links.length < 32)
				node.links.push(j);
		};
		function dependency(key: string) {
			const dir = path.posix.dirname(file);
			const workspace = [...packages].find(([, name]) => name === key)?.[0];
			if (key.startsWith(".") || workspace !== undefined) {
				const target =
					workspace !== undefined
						? resolve(workspace + "/src/index") || resolve(workspace + "/index")
						: resolve(path.posix.join(dir, key));
				if (target) link(station(target));
				return;
			}
			if (!Object.hasOwn(kinds, key)) return;
			const kind = kinds[key];
			if (kind === "api") {
				node.kind = "api";
				node.tags.push(key);
				return;
			}
			link(
				add("#" + key, {
					name: key,
					kind,
					detail: "Package import · " + key,
					links: [],
					tags: [],
				}),
			);
		}
		function visit(n: ts.Node) {
			if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) {
				if (
					n.moduleSpecifier &&
					ts.isStringLiteral(n.moduleSpecifier) &&
					!(ts.isImportDeclaration(n)
						? n.importClause?.isTypeOnly
						: n.isTypeOnly)
				)
					dependency(n.moduleSpecifier.text);
			}
			if (ts.isCallExpression(n)) {
				const arg = n.arguments[0],
					callee = n.expression;
				if (arg && ts.isStringLiteral(arg)) {
					if (
						(ts.isIdentifier(callee) && callee.text === "require") ||
						callee.kind === ts.SyntaxKind.ImportKeyword
					)
						dependency(arg.text);
					if (
						ts.isPropertyAccessExpression(callee) &&
						/^(get|post|patch|delete|put)$/i.test(callee.name.text) &&
						/^\/[a-z/:-]{0,70}$/.test(arg.text) &&
						node.tags.length < 12
					) {
						node.tags.push(callee.name.text.toUpperCase() + " " + arg.text);
						node.kind = "api";
					}
				}
			}
			ts.forEachChild(n, visit);
		}
		try {
			visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest));
		} catch {
			limited = true;
		}
		node.tags = node.tags.slice(0, 12);
		node.detail += [...new Set(node.tags)].map((x) => " · " + x).join("");
	}
	return {
		name: clean(packages.get("") || path.basename(root)),
		files: files.size,
		nodes,
		limited: limited || dirs.length > 0,
	};
}
