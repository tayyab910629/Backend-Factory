// Only bounded scene data crosses the sandbox. Never embed guest source.
const clamp = (x, min, max, fallback) =>
	Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : fallback;
const color = (s, fallback) =>
	typeof s === "string" && /^#([a-f0-9]{3}|[a-f0-9]{6})$/i.test(s)
		? s
		: fallback;
const vec = (v, defaults, min = -1500, max = 1500) =>
	defaults.map((d, i) => clamp(v?.[i], min, max, d));
export function cleanScene(s) {
	if (
		!s ||
		!Array.isArray(s.objects) ||
		!s.objects.length ||
		s.objects.length > 220
	)
		throw Error("Supply 1–220 objects per 3D scene");
	const a = s.actor;
	const line = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
	const display = s.display
		? {
				title: line(s.display.title, 20),
				action: line(s.display.action, 17),
				result: line(s.display.result, 19),
				accent: color(s.display.accent, "#16b6ad"),
			}
		: null;
	const camera = vec(s.camera, [8, 12, 680, 0, 172, 9]);
	camera[0] = clamp(camera[0], -55, 55, 0);
	camera[1] = clamp(camera[1], 2, 58, 12);
	camera[2] = clamp(camera[2], 310, 960, 680);
	camera[5] = clamp(camera[5], -25, 25, 9);
	if (display && a) {
		camera[0] = clamp(camera[0], -18, 18, 0);
		camera[1] = clamp(camera[1], 4, 17, 9);
		camera[2] = clamp(camera[2], 605, 765, 660);
		camera[3] = 0;
		camera[4] = 168;
	}
	return {
		room: ["server", "archive", "studio"].includes(s.room) ? s.room : null,
		display,
		sky: color(s.sky, "#5b85aa"),
		horizon: color(s.horizon, "#ffddbd"),
		floor: color(s.floor, "#7b96a5"),
		light: color(s.light, "#fff2da"),
		camera,
		actor: a
			? {
					x: display
						? clamp(a.x, -175, -117, -145)
						: clamp(a.x, -380, 380, -153),
					z: display ? 0 : clamp(a.z, -240, 240, 0),
					scale: display ? 1 : clamp(a.scale, 0.5, 1.5, 1),
					shirt: color(a.shirt, "#087e9e"),
					trim: color(a.trim, "#ffbf48"),
					skin: color(a.skin, "#bb6943"),
					hair: color(a.hair, "#2a1f2a"),
					pants: color(a.pants, "#152544"),
					pose: ["touch", "sad", "cheer", "look"].includes(a.pose)
						? a.pose
						: "look",
					target: display
						? [clamp(a.x, -175, -117, -145) + 162, 190, 42]
						: vec(a.target, [15, 188, 42]),
				}
			: null,
		objects: s.objects
			.map((o) => {
				if (!o || typeof o !== "object")
					throw Error("Each object needs named properties");
				const move = o.move ? vec(o.move, [0, 0, 0, 0, 0, 1, 1]) : null;
				if (move) {
					move[4] = clamp(move[4], 0, 0.96, 0);
					move[5] = clamp(move[5], move[4] + 0.04, 1, 1);
					move[6] = clamp(move[6], 0.001, 3, 1);
				}
				return {
					kind: [
						"label",
						"orb",
						"ring",
						"drum",
						"plant",
						"lamp",
						"mug",
						"notebook",
						"workstation",
						"laptop",
						"rack",
						"document",
						"card",
					].includes(o.kind)
						? o.kind
						: "box",
					at:
						display && a
							? [
									clamp(o.at?.[0], -1400, 1400, 0),
									clamp(o.at?.[1], -50, 1200, 0),
									Math.min(
										clamp(o.at?.[2], -1200, 900, 0),
										-85 - clamp(o.size?.[2], 0, 1800, 25) / 2,
									),
								]
							: vec(o.at, [0, 0, 0]),
					size: vec(o.size, [25, 25, 25], 0.15, 1800),
					rot: vec(o.rot, [0, 0, 0]),
					color: color(o.color, "#839da9"),
					material: ["metal", "gloss", "lit"].includes(o.material)
						? o.material
						: "matte",
					text: typeof o.text === "string" ? o.text.slice(0, 40) : "",
					move,
				};
			})
			.filter((shell, _, objects) => {
				// A modeled device already contains its case. A second solid proxy swallows
				// the display. Retain moving parts, printed surfaces, walls and thin stands.
				if (shell.kind !== "box" || shell.text || shell.move) return true;
				return !objects.some(
					(device) =>
						["laptop", "workstation", "rack"].includes(device.kind) &&
						device.rot.every((angle, i) => angle === shell.rot[i]) &&
						device.size.every((length, i) => {
							const width = shell.size[i];
							return (
								width >= length * 0.97 &&
								width <= length * 2 &&
								Math.abs(device.at[i] - shell.at[i]) + length * 0.47 <=
									width * 0.5
							);
						}),
				);
			}),
	};
}
export function cinemaAsset(variants, step) {
	const meta = (id, data) =>
		'<metadata id="' +
		id +
		'">' +
		Buffer.from(JSON.stringify(data)).toString("base64") +
		"</metadata>";
	// Some plans list choices in question order while the program renders the default first.
	const routes = step.recovery?.routes;
	if (routes) variants = routes.map(() => variants[0]);
	const labels = [step.normal, step.other];
	if (
		!step.recovery &&
		step.framing !== "decision" &&
		variants.length === 2 &&
		labels[0] !== labels[1] &&
		variants.every(
			({ body }, i) =>
				body?.display?.result && body.display.result === labels[1 - i],
		)
	)
		labels.reverse();
	const options =
		variants.length > 1
			? meta("experiment", {
					prompt: step.choice,
					...(step.recovery ? { references: step.recovery.references } : {}),
					states: routes
						? routes.map((t) => ({
								label: t.label,
								titles: t.stages.map((s) => s.title),
								detail:
									step.recovery.explanations[Number(t.outcome === "failed")],
								references: [...new Set(t.stages.map((s) => s.source))],
							}))
						: [
								{
									label: labels[0],
									detail: step.recovery?.explanations[0] ?? step.detail,
								},
								{ label: labels[1], detail: step.alternative },
							],
				})
			: "";
	const svg =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456">' +
		options +
		meta(
			"cinema",
			variants.map(({ body }, index) => {
				if (!step.framing) return cleanScene(body);
				if (step.recovery) body = variants[0].body;
				if (step.framing === "decision") {
					const scene = cleanScene({
						...variants[0].body,
						actor: null,
						display: null,
						room: "server",
					});
					const visual = (v) =>
						[
							"card",
							"browser",
							"server",
							"phone",
							"document",
							"database",
						].includes(v)
							? v
							: "server";
					scene.objects = scene.objects
						.filter((o) => o.kind === "rack")
						.slice(0, 2)
						.map((o, i) => ({
							...o,
							size: [108, 290, 110],
							at: [i ? 310 : -310, 145, -160],
							rot: [0, i ? -14 : 14, 0],
							move: null,
						}));
					return {
						...scene,
						framing: "decision",
						heading: step.heading,
						camera: [0, 7, 600, 0, 159, 6],
						decision: {
							selected: index,
							question: step.choice.slice(0, 45),
							states: labels.map((l) => l.slice(0, 32)),
							actions: [step.routeA, step.routeB].map((l) => l.slice(0, 32)),
							visuals: [visual(step.visualA), visual(step.visualB)],
						},
					};
				}
				const outcome = ["confirmed", "failed", "retry"].includes(step.framing);
				const handheld =
					outcome || step.framing === "handheld" || step.framing === "hosted";
				const touch = step.framing === "interaction" || handheld;
				const scene = cleanScene({
					...body,
					actor:
						step.framing === "mechanism" || step.framing === "detail"
							? null
							: handheld
								? body.actor || {}
								: body.actor,
					display: touch
						? {
								...body.display,
								title: step.heading,
								action: body.display?.action || step.normal || step.heading,
							}
						: null,
				});
				if (touch && scene.actor) {
					scene.actor.pose = "touch";
					scene.display.title = step.heading.slice(0, 28);
				}
				if (handheld) {
					scene.actor.x = 0;
					scene.display.action = step.control || scene.display.action;
					scene.display.context = String(
						body.display?.context ||
							(index ? step.other : step.normal) ||
							step.heading,
					).slice(0, 22);
					scene.camera = [-13, 6, 258, 70, 218, 6];
					if (outcome) {
						const retry = step.framing === "retry";
						scene.actor.pose = retry ? "touch" : "look";
						if (retry && step.recovery) {
							const r = step.recovery;
							const route = routes?.[index];
							const result = route ? Number(route.outcome === "failed") : index;
							scene.retryResult = {
								...(route ? { stages: route.stages } : {}),
								kind: result ? "failed" : "confirmed",
								title: r.titles[result],
								processing: r.processing,
								source: r.references[result + 1],
								via: r.references[0],
							};
						}
						scene.outcome = {
							kind: step.framing,
							title: step.heading.slice(0, 30),
							context: String(body.display?.context || "").slice(0, 32),
							action: retry ? step.control || scene.display.action : "",
						};
						scene.camera = [-16, 5, 249, 73, 210, 3];
					}
					if (step.framing === "hosted") {
						scene.hosted = {
							provider: step.hostedProvider || "",
							title: step.heading.slice(0, 26),
						};
						scene.camera = [-20, 4, 239, 80, 211, 2];
					}
				}
				if (!scene.room && ["detail", "mechanism"].includes(step.framing)) {
					const kinds = scene.objects.map((o) => o.kind);
					scene.room = kinds.includes("rack")
						? "server"
						: kinds.includes("document")
							? "archive"
							: "studio";
				}
				scene.heading = step.heading;
				scene.framing = handheld ? "handheld" : step.framing;
				return scene;
			}),
		) +
		'<text x="20" y="210" fill="white">Enable WebGL 2 to view this scene.</text></svg>';
	return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
