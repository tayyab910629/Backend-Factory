#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { program, InvalidArgumentError } from "commander";
import { readArchive } from "../../../packages/core/src/archive";
import { start } from "./server";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { alias } from "../../../packages/contracts/src";
const port = (v: string) => {
	if (!/^\d+$/.test(v) || +v > 65535)
		throw new InvalidArgumentError("Use 0–65535");
	return +v;
};
const existing =
	Object.keys(process.env).some((k) =>
		/^OTEL_(EXPORTER|TRACES_EXPORTER|TRACES_SAMPLER|SDK_DISABLED)/.test(k),
	) || /opentelemetry/i.test(process.env.NODE_OPTIONS || "");
async function launch(
	mode: string,
	opts: {
		open: boolean;
		uiPort?: number;
		otlpPort?: number;
		file?: string;
		service?: string;
		provider?: string;
		ai?: boolean;
		map?: boolean;
		journeys?: string;
	},
	args: string[] = [],
) {
	if (Number(process.versions.node.split(".")[0]) < 24)
		throw Error("Install Node 24 or newer before starting BackendFactory.");
	if (mode === "run") {
		if (existing)
			throw Error(
				"Existing telemetry detected. Use serve to avoid double registration.",
			);
		if (
			!/^node(?:\.exe)?$/i.test(args[0]) ||
			!args[1] ||
			args[1].startsWith("-") ||
			!/[.]c?js$/.test(args[1])
		)
			throw Error(
				"Use -- node path/to/compiled.cjs. ESM and wrappers are unverified.",
			);
		if (!fs.existsSync(args[1]) || !fs.statSync(args[1]).isFile())
			throw Error(
				"Node entry missing. Build your app and check the path after -- node.",
			);
		if (!alias.safeParse(opts.service).success)
			throw Error("Use a short service alias with letters, digits, _ or -");
	}
	if (opts.file && fs.statSync(opts.file).size > 8388608)
		throw Error("File exceeds 8 MiB");
	const project =
		opts.map || mode === "run"
			? (await import("./discover")).discover(process.cwd(), opts.ai)
			: undefined;
	if (project && opts.ai) project.ai = true;
	if (project && opts.journeys)
		project.journeys = (await import("./journeys")).journeys(opts.journeys);
	if (project && opts.provider) {
		if (
			!["claude", "openai"].includes(opts.provider) ||
			!process.env.BF_MODEL ||
			!process.env[
				opts.provider === "claude" ? "BF_ANTHROPIC_KEY" : "BF_OPENAI_KEY"
			]
		)
			throw Error(
				"Set BF_MODEL and BF_OPENAI_KEY or BF_ANTHROPIC_KEY. Choose openai or claude.",
			);
		project.provider = opts.provider;
	}
	if (project)
		console.log(
			project.name +
				" · " +
				project.files +
				" source file(s) · " +
				project.nodes.length +
				" station(s). Static imports are not traffic.",
		);
	const s = await start(
		mode,
		opts.uiPort,
		opts.otlpPort,
		opts.file ? readArchive(fs.readFileSync(opts.file)) : undefined,
		project,
	);
	let target: ChildProcess | undefined,
		tokenPath = "",
		closed = false;
	async function close() {
		if (closed) return;
		closed = true;
		if (tokenPath) {
			try {
				fs.rmSync(tokenPath, { force: true });
				fs.rmdirSync(path.dirname(tokenPath));
			} catch {
				console.warn(
					"Could not remove session file or directory. Check the printed path.",
				);
			}
		}
		await s.close();
	}
	try {
		console.log("BackendFactory " + s.url + "\nOTLP " + s.endpoint);
		if (mode === "serve") {
			tokenPath = path.join(
				fs.mkdtempSync(path.join(os.tmpdir(), "bf-")),
				"session",
			);
			fs.writeFileSync(tokenPath, s.token, { mode: 0o600, flag: "wx" });
			console.log(
				"Token file for this session (keep private): " +
					tokenPath +
					"\nUse OTLP HTTP/protobuf, uncompressed. See README for bearer header configuration.",
			);
		}
		for (const sig of ["SIGINT", "SIGTERM"] as const)
			process.once(sig, () => {
				if (target && target.exitCode === null) {
					target.kill(sig);
					setTimeout(() => {
						if (target?.exitCode === null) target.kill("SIGKILL");
					}, 3000).unref();
				} else void close();
			});
		if (opts.open) {
			const warn = () =>
				console.warn(
					"Could not open a browser. Open the printed viewer URL manually or pass --no-open.",
				);
			try {
				const browser = await (await import("open")).default(s.url);
				browser.once("error", warn);
			} catch {
				warn();
			}
		}
		if (closed) return;
		if (mode === "run") {
			target = spawn(
				process.execPath,
				[
					"--require",
					require.resolve("../../../packages/instrument/src"),
					...args.slice(1),
				],
				{
					stdio: "inherit",
					env: {
						...Object.fromEntries(
							Object.entries(process.env).filter(
								([k]) => !/^BF_(OPENAI_KEY|ANTHROPIC_KEY)$/i.test(k),
							),
						),
						BF_ENDPOINT: s.endpoint,
						BF_TOKEN: s.token,
						BF_SERVICE: opts.service,
					},
				},
			);
			target.once("error", () => {
				process.exitCode = 1;
				void close();
			});
			target.once("exit", (code, signal) => {
				process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
				void close();
			});
		}
	} catch (err) {
		await close();
		throw err;
	}
}
program
	.name("backend-factory")
	.version("0.1.0")
	.description("Watch your backend come to life");
const command = (name: string, info: string) =>
	program
		.command(name)
		.description(info)
		.option("--no-open", "Skip opening the browser");
program
	.command("inspect", { isDefault: true })
	.description("Map this repository and listen for traces")
	.option("--no-open")
	.option("--ui-port <number>", "Viewer port", port, 0)
	.option("--start <entry>", "Launch a trusted Node CommonJS file")
	.option(
		"--journeys <file>",
		"Load local source walkthroughs from a trusted JSON file",
	)
	.option("--scan-only", "Skip the launch prompt")
	.option("--ai", "Ask about scanned code with local Ollama, OpenAI or Claude")
	.option(
		"--provider <name>",
		"Enable opt-in question matching with openai or claude",
	)
	.action(async (opts) => {
		let entry = opts.start;
		let pkg: any = {};
		try {
			const stat = fs.lstatSync("package.json");
			if (stat.isFile() && stat.size < 300000)
				pkg = JSON.parse(fs.readFileSync("package.json", "utf8")) || {};
		} catch {}
		const candidate =
			String(pkg.scripts?.start ?? "").match(
				/^node +([a-zA-Z0-9_./-]+\.c?js)$/,
			)?.[1] ??
			[
				"server.cjs",
				"server.js",
				"dist/main.js",
				"src/server.js",
				"index.cjs",
				"index.js",
			].find((f) => fs.existsSync(f));
		if (
			!entry &&
			!existing &&
			!opts.scanOnly &&
			!opts.ai &&
			process.stdin.isTTY &&
			candidate &&
			fs.existsSync(candidate) &&
			!path.isAbsolute(candidate) &&
			!candidate.includes("..") &&
			fs.realpathSync(candidate).startsWith(process.cwd() + path.sep) &&
			(pkg.type !== "module" || candidate.endsWith(".cjs"))
		) {
			const rl = createInterface({
				input: process.stdin,
				output: process.stdout,
			});
			try {
				if (
					/^y(es)?$/i.test(
						(
							await rl.question(
								"Start and instrument node " +
									candidate +
									"? Only run trusted code [y/N] ",
							)
						).trim(),
					)
				)
					entry = candidate;
			} finally {
				rl.close();
			}
		}
		if (entry && !fs.existsSync(entry)) throw Error("Entry file not found");
		const raw = String(pkg.name || path.basename(process.cwd()))
			.split("/")
			.pop()!;
		const service = alias.safeParse(raw).success ? raw : "app";
		return launch(
			entry ? "run" : "serve",
			{ ...opts, map: true, service },
			entry ? ["node", entry] : [],
		);
	});
command("demo", "Trace the bundled local catalogue").action((opts) =>
	launch("demo", opts),
);
command("serve", "Listen for an existing exporter")
	.option("--map", "Discover the current repository")
	.option("--ui-port <number>", "Viewer port", port, 4190)
	.option("--otlp-port <number>", "Receiver port", port, 4318)
	.action((opts) => launch("serve", opts));
command("run", "Instrument a CommonJS Node entry point")
	.requiredOption("--service <alias>")
	.argument("<args...>")
	.action((args, opts) => launch("run", opts, args));
command("open", "Replay a saved trace offline")
	.argument("<file>")
	.action((file, opts) => launch("saved", { ...opts, file }));
program
	.command("doctor")
	.description("Report local compatibility and ports")
	.action(async () => {
		console.log(
			"Node",
			process.version,
			Number(process.versions.node.split(".")[0]) >= 24
				? "supported"
				: "requires Node 24",
			"HTTP/protobuf · loopback only",
			existing
				? "Existing exporter. Use serve."
				: "No exporter override detected",
		);
		for (const n of [4190, 4318])
			await new Promise<void>((done) => {
				const probe = createServer().once("error", () => {
					console.log(n, "in use or unavailable");
					done();
				});
				probe.listen(n, "127.0.0.1", () => {
					console.log(n, "available");
					probe.close(() => done());
				});
			});
	});
program
	.command("docs")
	.description("Build a portable illustrated HTML and Markdown guide")
	.option("--out <directory>", "New output folder", "backend-guide")
	.option("--ask <question>", "Focus on a feature, route or method")
	.option(
		"--story <file>",
		"Render an agent-authored guide with verified source anchors",
	)
	.action(async (opts) => {
		const { documentation } = await import("./docs");
		console.log("Open " + documentation(opts));
	});
program.parseAsync().catch((e) => {
	console.error(
		e.code === "EADDRINUSE"
			? "Port already in use. Choose another --ui-port or --otlp-port."
			: e.message,
	);
	process.exitCode = 1;
});
