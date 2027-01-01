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
		objects: s.objects.map((o) => {
			if (!o || typeof o !== "object")
				throw Error("Each object needs named properties");
			const move = o.move ? vec(o.move, [0, 0, 0, 0, 0, 1, 1]) : null;
			if (move) {
				move[4] = clamp(move[4], 0, 0.96, 0);
				move[5] = clamp(move[5], move[4] + 0.04, 1, 1);
				move[6] = clamp(move[6], 0.001, 3, 1);
			}
			return {
				kind: ["label", "orb", "ring", "drum"].includes(o.kind)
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
	const options =
		variants.length > 1
			? meta("experiment", {
					prompt: step.choice,
					states: [
						{ label: step.normal, detail: step.detail },
						{ label: step.other, detail: step.alternative },
					],
				})
			: "";
	const svg =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456">' +
		options +
		meta(
			"cinema",
			variants.map(({ body }) => {
				if (!step.framing) return cleanScene(body);
				const touch = step.framing === "interaction";
				const scene = cleanScene({
					...body,
					actor:
						step.framing === "mechanism" || step.framing === "detail"
							? null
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
				scene.heading = step.heading;
				scene.framing = step.framing;
				return scene;
			}),
		) +
		'<text x="20" y="210" fill="white">Enable WebGL 2 to view this scene.</text></svg>';
	return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
