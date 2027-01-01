import assert from "node:assert/strict";
import { runAgent, patch } from "../skills/backend-factory/scripts/agent.mjs";
import { compile } from "../skills/backend-factory/scripts/program.mjs";
const isolated = await compile(
	'function draw(){return typeof process+" "+typeof require}',
	[1],
);
assert.equal(isolated[0][0].body, "undefined undefined");
assert.throws(() => patch("abab", [{ before: "ab", code: "x" }]));
assert.throws(() =>
	patch("abc", [
		{ before: "ab", code: "x" },
		{ before: "bc", code: "y" },
	]),
);
assert.throws(() => patch("abc", [{ before: "missing", code: "" }]));
const plan = {
	summary: "Example",
	steps: [
		{
			source: "run@0",
			title: "Choose",
			detail: "One",
			action: "input",
			scene: "Switch",
			choice: "Compare",
			normal: "A",
			other: "B",
			alternative: "Two",
		},
	],
};
const program = [
	"function draw(i,alt){",
	'const s=alt?"Test":"Start";',
	'return R(190,90,20,20,2,"white",\'data-target="hit"\')+pivot(100,100,200,100,n=>L("M0 0H"+n,"white",4))+slab(300,300,200,130,10,"red","blue")+A(C(100,100,30,"red"),[[0,0],[100,100]])+T(200,160,s,20,"white")',
	"}",
].join("\n");
for (const broken of [false, true]) {
	let calls = 0;
	const result = await runAgent({
		rows: [{ id: "run@0", file: "sample.ts", method: "run", line: 1 }],
		query: "Example",
		provider: "test",
		model: "test",
		generate: async (...args) => {
			if (++calls === 1) return JSON.stringify(plan);
			if (calls === 2) return JSON.stringify({ program });
			assert.equal(args[4].length, 2);
			for (const image of args[4]) assert.ok(image.startsWith("iVBOR"));
			return JSON.stringify({
				critique: "Adjust",
				edits:
					calls > 3 && !broken
						? []
						: [
								{
									before: "function draw(i,alt){",
									code: "function draw(!!",
								},
								{
									before: program.split("\n")[1],
									code: broken ? "(!!" : "const s=alt?'Test':'Ready';",
								},
							],
			});
		},
	});
	assert.equal(result.review.passes.at(-1).contacts.length, 2);
	assert.ok(result.review.passes.at(-1).contacts.every((c) => c.miss < 1));
	assert.equal(calls, broken ? 5 : 4);
	assert.equal(result.review.changes, broken ? 0 : 1);
	assert.equal(result.review.passes.length, broken ? 1 : 2);
	assert.ok(!result.html.includes("function draw(i,alt)"));
	const svg = Buffer.from(
		result.html.match(/svg\+xml;base64,([A-Za-z0-9+/=]+)/)[1],
		"base64",
	).toString();
	assert.ok(svg.includes(broken ? "Start" : "Ready"));
	assert.ok(!svg.includes("function draw(i,alt)"));
}
