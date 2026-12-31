import { test, expect } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discover } from "../../apps/cli/src/discover";
import { tour, match, recorded } from "../../packages/core/src/map";
import { assemble } from "../../packages/core/src";
import { fixture } from "../../packages/contracts/src";
test("static discovery follows real imports, avoids source bodies and handles cycles", () => {
	const dir = mkdtempSync(join(tmpdir(), "bf-source-"));
	writeFileSync(
		join(dir, "index.ts"),
		'import "./payments.js";import type {User} from "./types"; // require("mysql")',
	);
	writeFileSync(
		join(dir, "payments.ts"),
		'import "./index";import Redis from "ioredis";import {Client} from "pg";throw Error("SECRET")',
	);
	writeFileSync(join(dir, ".env"), "PRIVATE");
	const map = discover(dir);
	expect(map.files).toBe(2);
	const view = tour(
		map,
		map.nodes.findIndex((n) => match(n.name, "How does payment work?") > 0),
	);
	expect(view.nodes.map((n) => n.kind)).toEqual([
		"module",
		"module",
		"cache",
		"store",
	]);
	expect(view.nodes[1].links).toEqual([0, 2, 3]);
	expect(JSON.stringify(map)).not.toMatch(/SECRET|PRIVATE|mysql|types/);
});
test("recordings keep span parent links instead of inferring dependencies from order", () => {
	const m = recorded(assemble(fixture("cold")));
	expect(m.nodes[0].links).toEqual([1, 2, 3]);
	expect(m.nodes[1].links).toEqual([]);
	expect(
		recorded(assemble(fixture("warm"))).nodes.map((n) => n.kind),
	).not.toContain("store");
});
