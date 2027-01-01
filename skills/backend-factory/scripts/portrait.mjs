// Serialized into the drawing sandbox. All coordinates are local to the near shoulder.
export function studio({ A, C, E, G, L, P, R }) {
	const place = (x, y, body) => G("translate(" + x + " " + y + ")", body);
	const tint = (body, a) => G("", body, 'opacity="' + a + '"');
	const turn = (body, frames, x = 0, y = 0) =>
		A(
			body,
			frames.map(([t, d]) => [t, 0, 0, d]),
			x,
			y,
		);
	const shadow = (x, y, w, h) =>
		[1, 0.78, 0.54]
			.map((k) => tint(E(x, y, w * k, h * k, "#071129"), 0.14))
			.join("");
	const enamel = (x, y, w, h, r, fill, depth = 7) =>
		shadow(x + w / 2, y + h + depth, w * 0.52, depth * 1.35) +
		R(x + 2, y + depth, w, h, r, "url(#rim)") +
		R(x, y, w, h, r, fill, 'stroke="#8194aa" stroke-width="1.2"') +
		tint(
			L("M" + (x + r) + " " + (y + 2) + "h" + (w - 2 * r), "#ffffff", 1.8),
			0.68,
		);
	function lens(body, x = 310, y = 228, zoom = 1.06) {
		const scale = Math.max(1, Math.min(1.13, zoom));
		return A(
			body,
			[[0], [56, 0, 0, 0, 1, scale], [100, 0, 0, 0, 1, 1 + (scale - 1) * 0.55]],
			x,
			y,
		);
	}
	function actor(tx, ty, options = {}) {
		const {
			shirt = "url(#ocean)",
			trim = "#fcd47c",
			skin = "url(#honey)",
			hair = "#212034",
			mood = "focus",
			pose = "touch",
			scale = 1,
			style = "wave",
		} = options;
		const ink = "#251f32",
			shade = "#431f33",
			light = "#fffadf";
		const sad = mood === "sad",
			happy = mood === "happy";
		const eye = (x, y, w) => {
			const ball =
				E(0, 0, w, 7, light) +
				E(3, 0, 4.9, 6, "#734537") +
				C(4, 0, 3.9, ink) +
				C(5, -2, 1.55, "white") +
				L("M-" + w + " 0Q0 -12 " + w + " -1", ink, 2);
			return place(
				x,
				y,
				A(ball, [
					[0],
					[22],
					[25, 0, 0, 0, 1, 0.08],
					[28],
					[78],
					[81, 0, 0, 0, 1, 0.08],
					[84],
					[100],
				]) + L(sad ? "M-9 -11Q1 -11 8 -16" : "M-9 -12Q-3 -17 8 -13", hair, 3.4),
			);
		};
		const face =
			P(
				"M-43 -19Q-48 -55 -3 -55Q42 -58 42 -16L45 9Q46 38 27 48Q9 59 -19 43L-42 24Z",
				skin,
			) +
			tint(P("M-40 -8Q-20 4 -19 25Q-16 44 18 51Q-6 55 -37 29Z", shade), 0.21) +
			E(-37, 8, 11, 14, skin) +
			tint(L("M-41 9Q-40 -1 -34 9L-35 13", shade, 3), 0.36) +
			tint(E(-4, 18, 11, 5, "#d74c51"), 0.23) +
			tint(E(39, 14, 5, 4, "#d74c51"), 0.21) +
			eye(0, 2, 9) +
			eye(33, 1, 7) +
			tint(P("M19 2L26 16Q22 20 15 17Z", shade), 0.32) +
			L("M20 8L22 13", light, 1.3) +
			(happy
				? P("M5 26Q17 30 34 23Q23 48 5 26", ink) +
					P("M8 27Q20 30 31 25Q26 33 12 31", light)
				: L(sad ? "M10 32Q19 24 29 30" : "M11 28Q21 32 30 26", shade, 2.6)) +
			tint(L("M15 36Q19 38 23 36", light, 1.6), 0.5);
		const locks =
			P(
				"M-44 -1Q-60 -18 -50 -44L-57 -41Q-55 -58 -34 -61Q-29 -79 -4 -69Q19 -81 34 -63Q57 -64 54 -39Q53 -22 29 -24Q16 -22 0 -31Q-8 -20 -26 -19L-30 6L-36 0Z",
				hair,
			) +
			(style === "curl"
				? Array.from({ length: 9 }, (_, n) =>
						C(-44 + n * 11, -45 - 15 * Math.sin(n * 0.39), 15, hair),
					).join("")
				: "") +
			tint(
				P(
					"M-46 -43Q-31 -74 6 -61Q-19 -59 -23 -43L-14 -48Q-21 -34 -41 -29Z",
					"#94accf",
				),
				0.34,
			) +
			tint(
				L(
					"M-39 -49Q-25 -63 -9 -62M-35 -41Q-25 -53 -19 -52M13 -58Q32 -55 35 -43",
					light,
					1.6,
				),
				0.34,
			);
		const head = place(
			-22,
			-88,
			turn(
				face + locks,
				[
					[0, -5],
					[40, 3],
					[55, 2],
					[75, sad ? 12 : happy ? -10 : -3],
					[100, sad ? 8 : happy ? -6 : 0],
				],
				-8,
				45,
			),
		);
		const torso =
			P(
				"M-81 1Q-77 -24 -48 -26L-30 -22Q8 -22 18 5L18 124Q-24 143 -89 123Z",
				shirt,
			) +
			tint(P("M-75 -5Q-80 99 5 113L18 124Q-42 143 -89 123Z", ink), 0.32) +
			tint(P("M-71 -13Q-49 14 -21 1L-54 77Z", light), 0.11) +
			L("M-83 116Q-35 131 14 118", trim, 3) +
			P("M-52 -60H-20L-19 -18Q-30 5 -54 -19Z", skin) +
			tint(P("M-53 -57L-19 -49L-20 -28Q-40 -32 -53 -45Z", shade), 0.34) +
			L("M-56 -21Q-32 7 -15 -19", trim, 6) +
			L("M-67 -15L-79 -3M-62 -12L-75 2", trim, 3) +
			P("M-57 15L-41 17L-42 29L-50 35L-58 27Z", trim) +
			L("M-54 23L-50 27L-45 21", ink, 2);
		const far =
			L("M-74 1Q-109 25 -110 63", shirt, 33) +
			L("M-110 55L-99 101", skin, 23) +
			E(-97, 106, 13, 17, skin) +
			L("M-108 51L-104 69", trim, 24);
		const touch = pose === "touch";
		const keys = touch
			? [
					[0, 81, 89, -16],
					[12, 75, 92, -13],
					[33, 145, 52, -9],
					[46, 178, 40, 0],
					[54, 178, 40, 0],
					[73, 121, 73, -14],
					[100, 84, 85, -12],
				]
			: pose === "lift"
				? [
						[0, 70, 95, -12],
						[38, 94, 33, -30],
						[69, 76, -109, -72],
						[84, 81, -95, -60],
						[100, 80, -103, -65],
					]
				: [
						[0, 92, 65, -20],
						[54, 110, 49, -15],
						[85, 65, 117, 8],
						[100, 66, 110, 5],
					];
		const u = 81,
			v = 75,
			rad = Math.PI / 180;
		// Solve two rigid bones to the wrist. The hand compensates for both parent rotations.
		const angles = keys.map(([t, x, y, d]) => {
			x -= 49 * Math.cos(d * rad);
			y -= 49 * Math.sin(d * rad);
			const bend = -Math.acos(
				Math.min(
					1,
					Math.max(-1, (x * x + y * y - u * u - v * v) / (2 * u * v)),
				),
			);
			const root =
				Math.atan2(y, x) -
				Math.atan2(v * Math.sin(bend), u + v * Math.cos(bend));
			return [t, root / rad, bend / rad, d - (root + bend) / rad];
		});
		const rotate = (art, k) =>
			turn(
				art,
				angles.map((a) => [a[0], a[k]]),
			);
		const hand = !touch
			? P("M-7 -10Q4 -17 19 -16Q30 -15 29 -6L27 10Q24 18 10 14L-7 10Z", skin) +
				L("M8 -7Q7 -14 20 -10", skin, 10) +
				tint(L("M15 -4L27 -2M14 2L27 4M13 8L25 10", shade, 1.5), 0.45)
			: P(
					"M-7 -10Q8 -17 19 -12L45 -11Q54 -9 49 -3L28 1Q33 4 29 9Q28 16 20 17L8 13L-7 10Z",
					skin,
				) +
				L("M6 -5Q11 -19 18 -16L29 -12", skin, 9) +
				tint(L("M15 -2L27 0M15 4L27 6M13 10L23 12", shade, 1.5), 0.48) +
				tint(L("M27 -8L45 -8", light, 1.8), 0.62) +
				(touch
					? C(48, -6, 2, "transparent", 'data-tip="press" data-at="0.5"')
					: "");
		const fore =
			P("M0 -16Q34 -16 77 -10V10Q38 17 0 16Q-20 0 0 -16Z", skin) +
			tint(L("M5 -12Q28 -13 58 -9", light, 2), 0.46) +
			place(v, 0, rotate(hand, 3)) +
			R(59, -13, 12, 26, 4, ink) +
			R(61, -11, 8, 10, 2, trim);
		const upper =
			R(0, -16, u, 32, 5, skin) +
			C(u, 0, 16, skin) +
			P("M0 -23Q-26 -22 -22 7Q-20 22 1 23L59 19V-19Z", shirt) +
			L("M52 -18V18", trim, 5) +
			tint(L("M-15 -9Q-6 -24 39 -15", light, 3), 0.47) +
			place(u, 0, rotate(fore, 2));
		const lower =
			P("M-85 106L15 108L22 180H-98Z", "url(#rim)") +
			L("M-33 141L-37 180", ink, 4) +
			L("M-78 128L-86 172", trim, 5);
		const figure = lower + far + torso + head + rotate(upper, 1);
		return G(
			"translate(" +
				(tx - 178 * scale) +
				" " +
				(ty - 34 * scale) +
				") scale(" +
				scale +
				")",
			figure,
		);
	}
	return { actor, enamel, lens, shadow };
}
