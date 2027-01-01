import { studio } from "./studio.mjs";

// Model data never enters markup, styles or executable code directly.
const arity = new Map(Object.entries({ B: 6, D: 5, S: 4, L: 7, T: 4, M: 5 }));
export function parse(script) {
	if (script.length > 6000) throw Error("Drawing too large");
	const layers = [{ parts: [] }];
	const commands = script
		.split(/[;\n]/)
		.map((s) => s.trim())
		.filter(Boolean);
	if (commands.length > 80) throw Error("Too many drawing commands");
	for (const cmd of commands) {
		const [op, ...args] = cmd.split(/\s+/);
		const count = arity.get(op);
		if (!count) throw Error("Unknown drawing command");
		const nums = args.slice(0, count).map(Number);
		if (
			nums.length !== count ||
			nums.some((n) => !Number.isFinite(n) || Math.abs(n) > 500)
		)
			throw Error("Invalid coordinates");
		if (op === "M") {
			if (args.length !== 5 || nums[4] < 0 || nums[4] > 1.5)
				throw Error("Invalid motion");
			layers.push({ motion: nums, parts: [] });
			continue;
		}
		const color = args[count]?.replace(
			/^#([a-f\d])([a-f\d])([a-f\d])$/i,
			"#$1$1$2$2$3$3",
		);
		if (!/^#[a-f\d]{6}$/i.test(color)) throw Error("Invalid pigment");
		const word = args.slice(count + 1).join(" ");
		if (op === "T" ? !word || word.length > 30 : word.length)
			throw Error("Invalid inscription");
		const dimensions = nums.slice(op === "L" ? 6 : 3);
		if (dimensions.some((n) => n <= 0)) throw Error("Invalid dimensions");
		layers.at(-1).parts.push({ op, nums, color, word });
	}
	if (
		!layers.some(
			(g) =>
				g.parts.some((p) => p.op !== "T") &&
				g.motion?.slice(0, 4).some(Boolean),
		)
	)
		throw Error("Missing object motion");
	return layers;
}

export function illustrate(script, title, index, source) {
	const layers = parse(script);
	const s = studio();
	function draw({ op, nums, color, word }) {
		const [x, y, z, a, b, c, w] = nums;
		if (op === "B") {
			const r = Math.min(10, Math.min(a, b) * 0.14);
			s.shadow(x, y, z - 0.6, 0.68 * (a + b), 0.31 * (a + b), 0.38);
			if (a >= 48 && b >= 48 && c >= 14)
				s.shell(x - a / 2, y - b / 2, z, a, b, c, color, r);
			else s.box(x - a / 2, y - b / 2, z, a, b, c, color, r);
		} else if (op === "D") {
			s.shadow(x, y, z, a * 1.8, a * 0.95, 0.52);
			s.disc(x, y, z, a, b, color, b >= 5 && a >= 10 ? 18 : 0);
		} else if (op === "L")
			s.tube(
				[
					[x, y, z],
					[a, b, c],
				],
				w,
				color,
			);
		else if (op === "S") s.orb(x, y, z, a, color);
		else s.label(x, y, z, word, a, color, "top");
	}
	function composition() {
		for (const { parts, motion } of layers) {
			if (!motion) parts.forEach(draw);
			else {
				const [dx, dy, dz, lift, delay] = motion;
				s.travel([dx, dy, dz], () => parts.forEach(draw), {
					lift,
					delay,
					duration: 1.25,
				});
			}
		}
	}
	const focus = layers.find((g) => g.motion && g.parts.length).parts[0].nums;
	const [u, v] = s.point(...focus);
	s.choice("Inspect this step", [
		{
			label: "Scene",
			detail:
				source.method.slice(-90) +
				" · " +
				source.file.split("/").pop().slice(-85) +
				":" +
				source.line,
			draw: composition,
		},
		{
			label: "Close-up",
			detail: source.evidence,
			draw: () => {
				s.put(
					'<g transform="translate(' +
						-1.42 * u +
						" " +
						(-1.42 * v - 44) +
						') scale(1.42)">',
				);
				composition();
				s.put("</g>");
			},
		},
	]);
	return s.svg({ title, origin: [310, 281], scale: 1.19 });
}
