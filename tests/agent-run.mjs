import assert from "node:assert/strict";
import { runAgent, patch } from "../skills/backend-factory/scripts/agent.mjs";
import { compile, proof } from "../skills/backend-factory/scripts/program.mjs";
import { cleanScene } from "../skills/backend-factory/scripts/cinema.mjs";
import { furnish } from "../apps/viewer/src/workspace.mjs";
for (const kind of ["laptop", "workstation"]) {
	const raw = cleanScene({
		camera: [10, 20, 510, 0, 120, 6],
		objects: [
			{ kind, size: [206, 140, 110], at: [0, 95, 0], rot: [0, 13, 0] },
			{
				kind: "document",
				at: [900, 400, 200],
				size: [70, 98, 2],
				rot: [0, 11, 30],
				move: [90, 90, 70, 20, 0, 1, 0.1],
			},
			{ kind: "mug", at: [0, 170, 0], size: [40, 42, 40] },
			{ kind: "plant", at: [0, 170, 0], size: [57, 86, 57] },
		],
	});
	assert.equal(furnish({ ...raw, framing: "location" }).desk, undefined);
	const arranged = furnish({ ...raw, framing: "detail" });
	assert.equal(arranged.objects.length, 4);
	const { width, depth, surface } = arranged.desk;
	for (const t of [0, 0.5, 1]) {
		const used = [];
		for (const p of arranged.objects) {
			const [x, y, z0] = p.at,
				z = z0 + (p.move?.[2] || 0) * t;
			const [w, d] = p.footprint;
			assert.ok(
				Math.abs(x) + w / 2 <= width / 2 && Math.abs(z) + d / 2 <= depth / 2,
			);
			assert.ok(
				Math.abs(y - p.size[p.rot[0] === -90 ? 2 : 1] / 2 - surface) < 0.001,
			);
			for (const prev of used)
				assert.ok(
					Math.abs(prev.x - x) >= (prev.w + w) / 2 - 0.001 ||
						Math.abs(prev.z - z) >= (prev.d + d) / 2 - 0.001,
				);
			used.push({ x, z, w, d });
		}
	}
}
const signalScene = cleanScene({
	objects: [
		{ kind: "rack", size: [90, 170, 80], at: [0, 90, -100] },
		{ kind: "orb", material: "lit", size: [40, 40, 40], at: [0, 92, -40] },
		{ kind: "ring", size: [88, 4, 1], at: [0, 92, -40] },
	],
});
const signalRoom = furnish({ ...signalScene, framing: "location" });
assert.equal(signalRoom.room, "server");
assert.deepEqual(
	signalRoom.objects.map((o) => o.kind),
	["rack", "indicator"],
);
for (const item of signalRoom.objects)
	assert.equal(item.at[1], item.size[1] / 2);
assert.ok(
	signalRoom.objects[1].at[2] - signalRoom.objects[1].size[2] / 2 > -60,
);
const proxy = { kind: "box", size: [210, 130, 84], at: [0, 65, 0] };
const base = { ...proxy, size: [210, 6, 84] };
const computer = { ...proxy, kind: "workstation", text: "Ready" };
assert.deepEqual(
	cleanScene({ objects: [proxy, computer, base] }).objects.map((o) => o.kind),
	["workstation", "box"],
);
assert.equal(
	cleanScene({ objects: [{ ...proxy, text: "Door" }, computer] }).objects
		.length,
	2,
);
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
// A non-payment branch must keep input buttons paired with their two endpoints.
const route = await proof(
	'function draw(){return {objects:[{kind:"rack"}]}}',
	{
		cinema: true,
		summary: "Access",
		steps: [
			{
				...plan.steps[0],
				framing: "decision",
				choice: "Account found?",
				normal: "Member",
				other: "Visitor",
				routeA: "Load profile",
				routeB: "Open sign-up",
				visualA: "database",
				visualB: "browser",
			},
		],
	},
	{ title: "Access", ai: "local", nodes: [{ file: "member.ts", line: 1 }] },
);
assert.equal(route.frames.length, 2);
assert.notEqual(route.frames[0], route.frames[1]);
assert.deepEqual(route.report.records[0].warnings, []);
const routeSvg = Buffer.from(
	route.html.match(/svg\+xml;base64,([A-Za-z0-9+/=]+)/)[1],
	"base64",
).toString();
const routes = JSON.parse(
	Buffer.from(routeSvg.match(/cinema">([^<]+)/)[1], "base64").toString(),
);
assert.deepEqual(
	routes.map(({ decision: d }) => [
		d.states[d.selected],
		d.actions[d.selected],
	]),
	[
		["Member", "Load profile"],
		["Visitor", "Open sign-up"],
	],
);
const rig = await proof(
	`function draw(i,alt){
 const x=alt?410:355,y=alt?240:271;
 return lens(enamel(x-47,y-64,100,130,18,"url(#frost)")+
 R(x-3,y-3,6,6,2,"white",'data-target="press"')+
 actor(x,y,{style:alt?"curl":"wave",scale:alt?1.1:.75}));
}`,
	plan,
	{ title: "Rig", ai: "local", nodes: [{ file: "sample.ts", line: 1 }] },
);
assert.equal(rig.frames.length, 2);
assert.deepEqual(
	rig.report.records[0].contacts.map((c) => c.miss),
	[0, 0],
);
assert.deepEqual(rig.report.records[0].warnings, []);
const postures = await compile(
	'function draw(i){return actor(410,260,{pose:i?"lift":"lower",mood:i?"happy":"sad"})}',
	[1, 1],
);
assert.notEqual(postures[0][0].body, postures[1][0].body);
for (const [pose] of postures) {
	assert.ok(!pose.body.includes("data-tip"));
	assert.ok(pose.motions.length >= 6);
}
const film = await proof(
	`function draw(i,alt){return {
 actor:{x:-150,pose:alt?"cheer":"touch",target:[12,190,42]},
 objects:[{at:[55,190,32],size:[100,60,20],color:"#257394"},
 {kind:"label",text:"</script><script>bad()</script>",at:[60,190,44],size:[70,20,1]}]
}}`,
	{ ...plan, cinema: true },
	{ title: "Animation", ai: "local", nodes: [{ file: "sample.ts", line: 1 }] },
);
assert.equal(film.frames.length, 2);
assert.equal(film.report.records[0].contacts.length, 1);
assert.ok(film.report.records[0].contacts[0].miss < 0.1);
assert.deepEqual(film.report.issuesFromBrowser, []);
assert.deepEqual(film.report.records[0].warnings, []);
assert.ok(!film.html.includes("<script>bad()"));
assert.ok(film.html.includes("three.js authors"));
const detached = await proof(
	`function draw(){return {actor:{x:-150,pose:"touch",target:[12,190,42]},
 objects:[{at:[55,190,-70],size:[100,60,20],color:"#257394"}]}}`,
	{ ...plan, cinema: true },
	{
		title: "Detached target",
		ai: "test",
		nodes: [{ file: "sample.ts", line: 1 }],
	},
);
assert.ok(detached.report.records[0].contacts.every((c) => c.miss < 0.1));
assert.ok(
	detached.report.records[0].warnings.some((w) =>
		w.includes("No surface at touch"),
	),
);
// Even contradictory freehand coordinates must not move a mounted touch off its pad.
const mounted = await proof(
	`function draw(i,alt){return {actor:{x:alt?-123:-170,pose:"touch",target:[980,-600,3]},
 display:{title:"Choose access",action:alt?"Cancel":"Request access",result:"Registered",accent:alt?"#283244":"#e9d382"},
 objects:[{at:[70,130,55],size:[80,90,25],color:"#23578b"}]}}`,
	{ ...plan, cinema: true },
	{
		title: "Mounted controls",
		ai: "test",
		nodes: [{ file: "sample.ts", line: 1 }],
	},
);
assert.equal(mounted.report.records[0].contacts.length, 2);
assert.ok(mounted.report.records[0].contacts.every((c) => c.miss < 0.01));
assert.deepEqual(mounted.report.records[0].warnings, []);
assert.deepEqual(mounted.report.issuesFromBrowser, []);
assert.notEqual(mounted.frames[0], mounted.frames[1]);
let invocation = 0;
const phone = await runAgent({
	rows: [
		{
			id: "run@0",
			file: "door.tsx",
			method: "handleUnlockDoor",
			line: 1,
			uiSignals: ["bound tap handler"],
		},
	],
	query: "How does access work?",
	provider: "test",
	model: "test",
	cinema: true,
	generate: async () => {
		if (++invocation === 1)
			return JSON.stringify({
				...plan,
				steps: [
					{
						...plan.steps[0],
						heading: "Door access",
						control: "",
						setting: "Lobby",
						framing: "detail",
					},
				],
			});
		if (invocation === 2)
			return JSON.stringify({
				program:
					'function draw(i,alt){return {actor:{},display:{action:"Go",context:alt?"Other":"Main",result:alt?"A":"B"},objects:[{kind:"box",at:[10,20,-180],size:[140,50,44],color:"#257394"}]}}',
			});
		return JSON.stringify({ critique: "Checked", edits: [] });
	},
});
const encoded = Buffer.from(
	phone.html.match(/svg\+xml;base64,([A-Za-z0-9+/=]+)/)[1],
	"base64",
).toString();
const experiment = JSON.parse(
	Buffer.from(encoded.match(/experiment">([^<]+)/)[1], "base64").toString(),
);
assert.deepEqual(
	experiment.states.map((s) => s.label),
	["B", "A"],
);
const [shot] = JSON.parse(
	Buffer.from(encoded.match(/cinema">([^<]+)/)[1], "base64").toString(),
);
assert.equal(shot.framing, "handheld");
assert.equal(shot.display.action, "Unlock Door");
assert.equal(phone.review.passes[0].contacts.length, 2);
assert.ok(phone.review.passes[0].contacts.every((c) => c.miss < 0.01));
async function checkoutTest(uiSignals) {
	let calls = 0;
	return runAgent({
		rows: [
			{
				id: "run@0",
				method: "submitOrder",
				file: "order.tsx",
				line: 1,
				uiSignals,
			},
		],
		query: "How do orders work?",
		provider: "test",
		model: "test",
		cinema: true,
		generate: async () => {
			if (++calls === 1)
				return JSON.stringify({
					...plan,
					steps: [
						{
							...plan.steps[0],
							heading: "Hosted Example",
							title: "Example Checkout",
							control: "Submit",
							framing: "hosted",
							setting: "Store",
						},
						{
							...plan.steps[0],
							heading: "Account",
							title: "Account Details",
							setting: "Shop",
							control: "",
							framing: "decision",
							routeA: "",
							routeB: "",
							visualA: "",
							visualB: "",
						},
					],
				});
			if (calls === 2)
				return JSON.stringify({
					program:
						'function draw(){return {objects:[{kind:"box",at:[0,40,-240]}]}}',
				});
			return JSON.stringify({ critique: "fine", edits: [] });
		},
	});
}
await assert.rejects(checkoutTest(["returnUrl"]), /cited redirect/);
const hosted = await checkoutTest([
	"requires (provider=example AND returnUrl) -> browser redirect via returnUrl",
]);
const hostedSvg = Buffer.from(
	hosted.html.match(/svg\+xml;base64,([A-Za-z0-9+/=]+)/)[1],
	"base64",
).toString();
const [external] = JSON.parse(
	Buffer.from(hostedSvg.match(/cinema">([^<]+)/)[1], "base64").toString(),
);
assert.equal(external.hosted.provider, "Example");
assert.equal(external.hosted.title, "Example Checkout");
const secondSlide = Buffer.from(
	JSON.parse(hosted.html.match(/const assets=(.+);/)[1])[0][1].split(",")[1],
	"base64",
).toString();
assert.equal(
	JSON.parse(
		Buffer.from(secondSlide.match(/cinema">([^<]+)/)[1], "base64").toString(),
	)[0].framing,
	"location",
);
assert.equal(external.display.action, "Submit");
assert.equal(hosted.review.passes[0].contacts.length, 1);
assert.ok(hosted.review.passes[0].contacts[0].miss < 0.01);
const outcomes = await proof(
	'function draw(){return {actor:{},display:{context:"Order update"},objects:[{kind:"box",at:[0,0,-300]}]}}',
	{
		cinema: true,
		summary: "Delivery",
		steps: ["confirmed", "failed", "retry"].map((framing, i) => ({
			...plan.steps[0],
			choice: "",
			heading: ["Delivered", "Delivery failed", "Retry delivery"][i],
			control: i === 2 ? "Retry" : "",
			framing,
		})),
	},
	{
		title: "Delivery",
		ai: "local",
		nodes: [1, 2, 3].map((line) => ({ file: "delivery.ts", line })),
	},
);
assert.deepEqual(
	outcomes.report.records.map((r) => r.contacts.length),
	[0, 0, 1],
);
assert.ok(outcomes.report.records[2].contacts[0].miss < 0.01);
assert.ok(outcomes.report.records.every((r) => !r.warnings.length));
assert.equal(new Set(outcomes.frames).size, 3);
let retryCalls = 0;
const deliveryStages = ["Retry", "Arrived", "Returned", "Read result"].map(
	(title, i) => ({
		key: String(i),
		title,
		source: "op" + (i % 3),
		kind: ["endpoint", "write", "callback", "return"][i],
		detail: title + ".",
	}),
);
const retried = await runAgent({
	rows: ["retryDelivery", "recordDelivered", "recordFailed"].map(
		(method, i) => ({
			id: "op" + i,
			endpoint: i === 0,
			method,
			file: "dispatch.ts",
			line: i + 1,
		}),
	),
	query: "Can a delivery be retried?",
	provider: "test",
	model: "test",
	cinema: true,
	generate: async () => {
		if (++retryCalls === 1)
			return JSON.stringify({
				summary: "Delivery",
				steps: [
					{
						...plan.steps[0],
						source: "op0",
						title: "Try again",
						heading: "Retry",
						control: "Try again",
						setting: "Store",
						framing: "retry",
					},
				],
				recovery: {
					via: "op2",
					confirmedBy: "op1",
					failedBy: "op2",
					processing: "Checking delivery",
					success: "Delivered",
					failure: "Delivery failed",
					ifConfirmed: "The parcel arrived.",
					ifFailed: "The parcel was returned.",
					stages: deliveryStages,
					routes: [],
				},
			});
		if (retryCalls === 2)
			return JSON.stringify({
				stages: deliveryStages,
				modes: [
					{
						label: "Delivery",
						shared: ["0"],
						confirmed: ["1", "3"],
						failed: ["2", "3"],
					},
				],
			});
		if (retryCalls === 3)
			return JSON.stringify({
				program:
					'function draw(){return {actor:{},objects:[{kind:"box",at:[0,0,-300]}]}}',
			});
		return JSON.stringify({ critique: "ok", edits: [] });
	},
});
assert.equal(retryCalls, 4);
const retrySvg = Buffer.from(
	JSON.parse(retried.html.match(/const assets=(.+);/)[1])[0][0].split(",")[1],
	"base64",
).toString();
const endings = JSON.parse(
	Buffer.from(retrySvg.match(/cinema">([^<]+)/)[1], "base64").toString(),
);
assert.deepEqual(
	endings.map((s) => [
		s.retryResult.kind,
		s.retryResult.source,
		s.retryResult.title,
	]),
	[
		["confirmed", "dispatch.ts:2", "Delivered"],
		["failed", "dispatch.ts:3", "Delivery failed"],
	],
);
assert.deepEqual(
	endings.map((e) => e.retryResult.stages.map((s) => s.method)),
	[
		["retryDelivery", "recordDelivered", "retryDelivery"],
		["retryDelivery", "recordFailed", "retryDelivery"],
	],
);
assert.equal(retried.review.passes[0].contacts.length, 2);
assert.ok(retried.review.passes[0].contacts.every((c) => c.miss < 0.01));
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
