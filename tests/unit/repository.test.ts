import { test, expect } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	discover,
	impact,
	snapshot,
	report,
	validateJourney,
} from "../../skills/backend-factory/scripts/repository.mjs";

test("local discovery and guide review distinguish affected paths without executing source", () => {
	const root = mkdtempSync(join(tmpdir(), "bf evidence ")),
		draft = mkdtempSync(join(tmpdir(), "bf draft "));
	const git = (...args: string[]) =>
		execFileSync("git", ["-C", root, ...args], { stdio: "pipe" });
	git("init");
	mkdirSync(join(root, "vendor"));
	for (const f of [
		"vendor/ignored.js",
		"session-controller.ts",
		"session.test.ts",
		"session.rb",
		"ignored.js",
		".secret.js",
	])
		writeFileSync(
			join(root, f),
			"throw Error('do not run')\n// refreshSession()",
		);
	writeFileSync(join(root, ".gitignore"), "ignored.js\n");
	git("add", ".");
	git(
		"-c",
		"user.name=Test",
		"-c",
		"user.email=test@example.invalid",
		"-c",
		"commit.gpgsign=false",
		"commit",
		"-m",
		"baseline",
	);
	const scan = discover(root, "How do sessions work?");
	expect(scan.terms).toEqual(["session"]);
	expect(scan.scanned).toBe(3);
	expect(scan.groups.entry[0].lines).toEqual([2]);
	expect(scan.groups.tests[0].file).toBe("session.test.ts");
	const sources = ["session-controller.ts", "session.rb"].map((file) => ({
		file,
		anchor: "refreshSession",
		line: 2,
	}));
	const journey = {
		question: "<script>alert()</script>",
		paths: sources.map(({ file }, i) => ({
			name: file,
			condition: "active",
			outcome: "done",
			steps: [{ action: "Refresh", effect: "Stored", refs: [i] }],
		})),
	};
	const first = snapshot(root, sources, journey);
	for (const [f, x] of Object.entries({ sources, journey, snapshot: first }))
		writeFileSync(join(draft, f + ".json"), JSON.stringify(x));
	expect(impact(root, draft).changed).toEqual([]);
	writeFileSync(join(root, sources[1].file), "// updated\n// refreshSession()");
	expect(impact(root, draft).paths).toEqual([
		{ name: "session.rb", steps: ["Refresh"] },
	]);
	expect(impact(root, draft, "HEAD").changed).toEqual(["session.rb"]);
	const html = report(root, draft);
	expect(html).not.toContain("<script>");
	expect(html).toContain("Changed · session.rb#L2");
	unlinkSync(join(root, sources[0].file));
	expect(impact(root, draft).paths.length).toBe(2);
	expect(() => impact(root, draft, "--bad")).toThrow();
	expect(() =>
		snapshot(root, [{ file: "../bad" }, sources[1]], journey),
	).toThrow();
	journey.paths[0].steps[0].refs = [99];
	expect(() => validateJourney(journey, sources)).toThrow();
});
