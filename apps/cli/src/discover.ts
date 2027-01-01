import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import type { Project, Station } from "../../../packages/core/src/map";
// Optional structural evidence stays on the server, separate from the public map.
export const interactions = new WeakMap<object, string[]>();
export const signals = new WeakMap<object, string[]>();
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
export function discover(root = process.cwd(), explain = false): Project {
	const files = new Map<string, string>(),
		dirs = [""],
		packages = new Map<string, string>();
	let limited = false,
		total = 0,
		visited = 0;
	while (dirs.length && visited < 12000 && total < 20e6 && files.size < 1000) {
		// Give backend packages a fair share of the scan budget in monorepos.
		const priority = (dir: string) =>
			/(^|\/)(presentation|controllers|routes|components\/dashboard)$/.test(dir)
				? -1
				: /(^|\/)(web-public|frontend|client)(\/src(\/components)?)?$/.test(dir)
					? 0
					: /(^|\/)(api|backend|server|services)(\/|$)/i.test(dir)
						? 0
						: 1;
		dirs.sort((a, b) => priority(a) - priority(b));
		const dir = dirs.shift()!;
		try {
			for (const entry of fs
				.readdirSync(path.join(root, dir), { withFileTypes: true })
				.sort((a, b) => a.name.localeCompare(b.name))) {
				if (++visited > 12000 || total >= 20e6 || files.size >= 1000) {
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
				if (size > 800000) {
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
			detail: file.replace(/[^a-zA-Z0-9._/-]/g, "-").slice(-240),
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
		const buttonHandlers = new Set<string>();
		function visit(n: ts.Node) {
			if (
				explain &&
				ts.isJsxAttribute(n) &&
				ts.isIdentifier(n.name) &&
				/^(onClick|onPress|onTap)$/.test(n.name.text) &&
				n.initializer &&
				ts.isJsxExpression(n.initializer)
			) {
				const fn = n.initializer.expression;
				if (fn && ts.isIdentifier(fn)) buttonHandlers.add(fn.text);
			}
			if (
				ts.isIdentifier(n) &&
				/^(hasSquadSpace|fetchPlayerContributionQuote|setConfirmPayment|setCommitmentAccepted|setPaymentChoice|startPlayerContributionPayment|checkoutUrl)$/.test(
					n.text,
				)
			) {
				const parent = n.parent;
				if (
					n.text === "setPaymentChoice" &&
					!(
						ts.isCallExpression(parent) &&
						parent.arguments[0] &&
						ts.isStringLiteral(parent.arguments[0]) &&
						parent.arguments[0].text === "one-off"
					)
				)
					return;
				if (
					n.text === "checkoutUrl" &&
					(!ts.isPropertyAccessExpression(parent) ||
						parent.expression.getText() !== "checkout" ||
						!ts.isBinaryExpression(parent.parent) ||
						parent.parent.operatorToken.kind !== ts.SyntaxKind.EqualsToken)
				)
					return;
				if (
					(ts.isCallExpression(parent) && parent.expression === n) ||
					(ts.isPropertyAccessExpression(parent) && parent.name === n) ||
					ts.isConditionalExpression(parent)
				) {
					const actions = (node.actions ??= []);
					if (actions.length < 60)
						actions.push({
							name: n.text,
							line:
								n.getSourceFile().getLineAndCharacterOfPosition(n.getStart())
									.line + 1,
						});
				}
			}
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
			const tree = ts.createSourceFile(
				file,
				source,
				ts.ScriptTarget.Latest,
				true,
			);
			visit(tree);
			const line = (n: ts.Node) =>
				tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1;
			function inspect(n: ts.Node) {
				if (
					(ts.isMethodDeclaration(n) ||
						ts.isFunctionDeclaration(n) ||
						ts.isArrowFunction(n) ||
						ts.isFunctionExpression(n)) &&
					n.body
				) {
					const parent = n.parent;
					const id = ts.isVariableDeclaration(parent) ? parent.name : n.name;
					const route =
						ts.isCallExpression(parent) &&
						parent.arguments.at(-1) === n &&
						ts.isPropertyAccessExpression(parent.expression) &&
						/^(get|post|put|patch|delete)$/i.test(
							parent.expression.name.text,
						) &&
						parent.arguments[0] &&
						ts.isStringLiteral(parent.arguments[0]) &&
						/^\/[a-z/:-]{0,70}$/.test(parent.arguments[0].text)
							? parent.expression.name.text.toUpperCase() +
								" " +
								parent.arguments[0].text
							: undefined;
					const identifier =
						route || (id && ts.isIdentifier(id) ? clean(id.text) : undefined);
					const ui = explain && /\.[jt]sx$/.test(file);
					if (!identifier) {
						if (ui) ts.forEachChild(n.body, inspect);
						return;
					}
					const methods = (node.methods ??= []);
					if (methods.length >= 300) return;
					const calls: { name: string; line: number; branch?: string }[] = [];
					const facts: { tag: string; line: number; table: string }[] = [];
					const hints = new Set<string>();
					function collect(c: ts.Node) {
						if (
							explain &&
							hints.size < 40 &&
							ts.isPropertyAssignment(c) &&
							ts.isIdentifier(c.name)
						) {
							const value = c.initializer;
							const field = c.name.text;
							if (
								/^(?:[a-z]*Status|status|state|type|kind|entryType|sourceType)$/i.test(
									field,
								) &&
								ts.isStringLiteral(value) &&
								/^[a-z_]{2,45}$/.test(value.text)
							)
								hints.add(field + "=" + value.text);
							else if (ts.isIdentifier(value) && field !== value.text)
								hints.add(field + "=" + value.text);
							else if (
								ts.isPropertyAccessExpression(value) &&
								ts.isIdentifier(value.expression) &&
								ts.isIdentifier(value.name)
							)
								hints.add(
									field + "=" + value.expression.text + "." + value.name.text,
								);
						}
						if (
							(ts.isFunctionLike(c) &&
								!(
									ts.isArrowFunction(c) &&
									ts.isCallExpression(c.parent) &&
									ts.isCallExpression(c.body) &&
									c.body.expression.getText(tree).startsWith("this.")
								)) ||
							calls.length >= 160
						)
							return;
						// Argument expressions are evaluated before the enclosing call.
						ts.forEachChild(c, collect);
						if (calls.length >= 160) return;
						if (ts.isCallExpression(c)) {
							const e = c.expression;
							if (ts.isPropertyAccessExpression(e) || ts.isIdentifier(e)) {
								const name = e
									.getText(tree)
									.replaceAll("?.", ".")
									.replace(/\s/g, "");
								if (
									name.length <= 100 &&
									/^(this\.)?[a-zA-Z_]\w*(\.\w+){0,4}$/.test(name) &&
									!/^(console|logger|Math|JSON|Object|Array|Promise)\./.test(
										name,
									)
								) {
									let branch: string | undefined;
									if (
										ts.isArrowFunction(
											ts.findAncestor(c, (a) => ts.isFunctionLike(a)) ?? c,
										) &&
										ts.findAncestor(c, (a) => ts.isFunctionLike(a)) !== n
									)
										branch = "Callback";
									for (
										let parent = c.parent;
										parent && !ts.isFunctionLike(parent);
										parent = parent.parent
									) {
										if (ts.isCatchClause(parent)) {
											branch = "Error handler";
											break;
										}
										if (
											ts.isIfStatement(parent) ||
											ts.isConditionalExpression(parent) ||
											ts.isCaseClause(parent)
										)
											branch = "Conditional";
									}
									calls.push({ name, line: line(e), branch });
									if (
										/\.(insert|update)$/.test(name) &&
										c.arguments[0] &&
										ts.isIdentifier(c.arguments[0])
									) {
										const table = c.arguments[0].text;
										const chain = c.parent.parent;
										if (
											ts.isCallExpression(chain) &&
											chain.arguments[0] &&
											ts.isObjectLiteralExpression(chain.arguments[0])
										) {
											const props = chain.arguments[0].properties;
											const fields = props
												.filter(ts.isPropertyAssignment)
												.map((p) =>
													[
														p.name.getText(tree),
														p.initializer.getText(tree),
													].join("="),
												)
												.join(" ");
											const tag =
												/entryType=["']player_fixture_contribution["']/.test(
													fields,
												)
													? "contribution"
													: /entryType=["']player_transaction_fee["']/.test(
																fields,
															)
														? "fee"
														: /responseStatus=["']confirmed["']/.test(fields)
															? "confirmation"
															: "";
											if (tag || /reconciliation/i.test(table))
												facts.push({
													tag: tag || "reconciliation",
													line: line(e),
													table: clean(table),
												});
										}
									}
								}
							}
						}
					}
					collect(n.body);
					if (ui) {
						const events = new Set<string>();
						if (buttonHandlers.has(identifier)) events.add("bound tap handler");
						// Serialize a bounded vocabulary of predicates. Never forward source slices or arbitrary literals.
						function predicate(expr: ts.Expression): string | undefined {
							if (ts.isParenthesizedExpression(expr))
								return predicate(expr.expression);
							if (
								ts.isIdentifier(expr) &&
								/^[A-Za-z_]\w{0,42}$/.test(expr.text)
							)
								return expr.text;
							if (
								ts.isPropertyAccessExpression(expr) &&
								/^(?:(?:has|is|can|should|allow|show)[A-Z]|provider$|(?:[a-zA-Z]+S|s)tatus$|[a-zA-Z]+Url$)/.test(
									expr.name.text,
								)
							)
								return expr.name.text;
							if (
								ts.isPrefixUnaryExpression(expr) &&
								expr.operator === ts.SyntaxKind.ExclamationToken
							) {
								const inner = predicate(expr.operand);
								if (inner) return "NOT (" + inner + ")";
							}
							if (ts.isBinaryExpression(expr)) {
								const l = predicate(expr.left);
								if (!l) return;
								const op = expr.operatorToken.kind;
								if (
									op === ts.SyntaxKind.EqualsEqualsEqualsToken &&
									ts.isStringLiteral(expr.right) &&
									/^[a-z_-]{1,28}$/.test(expr.right.text)
								)
									return l + "=" + expr.right.text;
								if (
									op === ts.SyntaxKind.AmpersandAmpersandToken ||
									op === ts.SyntaxKind.BarBarToken
								) {
									const r = predicate(expr.right);
									if (r)
										return (
											"(" +
											l +
											(op === ts.SyntaxKind.AmpersandAmpersandToken
												? " AND "
												: " OR ") +
											r +
											")"
										);
								}
							}
						}
						function guard(call: ts.Node) {
							const tests: string[] = [];
							for (
								let node: ts.Node = call;
								node !== n && node.parent;
								node = node.parent
							) {
								const p = node.parent;
								if (ts.isIfStatement(p) || ts.isConditionalExpression(p)) {
									const cond = predicate(
										ts.isIfStatement(p) ? p.expression : p.condition,
									);
									if (!cond) continue;
									const yes = ts.isIfStatement(p)
										? p.thenStatement
										: p.whenTrue;
									const no = ts.isIfStatement(p)
										? p.elseStatement
										: p.whenFalse;
									if (node === yes) tests.push(cond);
									if (node === no) tests.push("NOT (" + cond + ")");
								}
								if (
									ts.isBinaryExpression(p) &&
									p.right === node &&
									p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
								) {
									const test = predicate(p.left);
									if (test) tests.push(test);
								}
							}
							return tests.reverse().join(" AND ").slice(0, 180);
						}
						function scanUI(c: ts.Node) {
							if (events.size >= 45) return;
							// Record the destination field and its condition, never the URL or query parameters.
							const redirect =
								ts.isBinaryExpression(c) &&
								c.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
								/^(?:(?:window|document)\.)?location(?:\.href)?$/.test(
									c.left.getText(),
								)
									? c.right
									: ts.isCallExpression(c) &&
											/^(?:window\.)?location\.(?:assign|replace)$/.test(
												c.expression.getText(),
											)
										? c.arguments[0]
										: undefined;
							if (
								redirect &&
								ts.isPropertyAccessExpression(redirect) &&
								/^[a-zA-Z]\w{0,35}Url$/.test(redirect.name.text)
							) {
								const condition = guard(c);
								events.add(
									(condition ? "requires " + condition + " -> " : "") +
										"browser redirect via " +
										redirect.name.text,
								);
							}
							if (
								ts.isVariableDeclaration(c) &&
								ts.isIdentifier(c.name) &&
								c.initializer &&
								ts.isCallExpression(c.initializer) &&
								ts.isIdentifier(c.initializer.expression) &&
								c.initializer.expression.text === "Boolean" &&
								c.initializer.arguments.length === 1
							) {
								const alias = predicate(c.initializer.arguments[0]);
								if (alias)
									events.add(c.name.text + " means truthy(" + alias + ")");
							}
							if (
								ts.isFunctionLike(c) &&
								(c.name || ts.isVariableDeclaration(c.parent))
							)
								return;
							if (
								ts.isCallExpression(c) &&
								ts.isIdentifier(c.expression) &&
								/^(set|on|fetch|start|submit|confirm|retry|handle|select|open)[A-Z]/.test(
									c.expression.text,
								)
							) {
								const arg = c.arguments[0];
								const when = guard(c);
								if (when && when.length < 180)
									events.add(
										"requires " +
											when +
											" -> " +
											c.expression.text +
											(arg &&
											ts.isStringLiteral(arg) &&
											/^[a-z-]{1,20}$/.test(arg.text)
												? "(" + arg.text + ")"
												: ""),
									);
								events.add(
									c.expression.text +
										(arg &&
										ts.isStringLiteral(arg) &&
										/^[a-z-]{1,20}$/.test(arg.text)
											? "(" + arg.text + ")"
											: ""),
								);
							}
							if (
								ts.isConditionalExpression(c) &&
								ts.isIdentifier(c.whenTrue) &&
								ts.isIdentifier(c.whenFalse)
							) {
								const condition = predicate(c.condition);
								if (
									condition &&
									condition.length < 100 &&
									[c.whenTrue, c.whenFalse].every((v) =>
										/^[a-zA-Z_]\w{0,55}$/.test(v.text),
									)
								)
									events.add(
										"when " +
											condition +
											" -> " +
											c.whenTrue.text +
											" else " +
											c.whenFalse.text,
									);
							}
							if (ts.isConditionalExpression(c))
								for (const side of [c.whenTrue, c.whenFalse])
									if (ts.isIdentifier(side)) events.add(side.text);
							if (
								ts.isPropertyAccessExpression(c) &&
								/^(has|is|can|selected|active|checkout|payment|response)[A-Z]/.test(
									c.name.text,
								)
							)
								events.add(c.name.text);
							if (
								ts.isBinaryExpression(c) &&
								c.operatorToken.kind ===
									ts.SyntaxKind.EqualsEqualsEqualsToken &&
								ts.isIdentifier(c.left) &&
								ts.isStringLiteral(c.right) &&
								/^[a-z-]{1,20}$/.test(c.right.text)
							)
								events.add(c.left.text + "=" + c.right.text);
							ts.forEachChild(c, scanUI);
						}
						scanUI(n.body);
						if (events.size) interactions.set(calls, [...events]);
						ts.forEachChild(n.body, inspect);
					}
					const endpoint =
						!!route ||
						(ts.canHaveDecorators(n) &&
							!!ts
								.getDecorators(n)
								?.some(
									(d) =>
										ts.isCallExpression(d.expression) &&
										/^(Get|Post|Patch|Put|Delete)$/.test(
											d.expression.expression.getText(tree),
										),
								));
					if (endpoint) node.kind = "api";
					if (explain) signals.set(calls, [...hints]);
					methods.push({
						name: identifier,
						line: line(route ? parent : id!),
						calls,
						facts: facts.length ? facts : undefined,
						endpoint,
					});
					return;
				}
				ts.forEachChild(n, inspect);
			}
			inspect(tree);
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
