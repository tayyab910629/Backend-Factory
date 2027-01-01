// Modular scenery in world units. Model-authored foreground objects stay in their own coordinate frame.
export function interior({
	spec,
	world,
	group,
	box,
	mat,
	dark,
	alloy,
	sweep,
	ball,
	motion,
}) {
	const room = spec.room;
	if (!room) return;
	const [yaw, , span, x] = spec.camera;
	const back =
		Math.min(-280, ...spec.objects.map((o) => o.at[2] - o.size[2] / 2)) - 65;
	const wall = group(
		world,
		x + Math.sin((yaw * Math.PI) / 180) * back,
		0,
		back,
	);
	const accent = mat(spec.horizon, 0.12, 0.4);
	const lit = mat("#cbfaff");
	lit.emissive.set("#96d6e8");
	const oak = mat("#9b5835", 0.08, 0.51);
	const steel = mat("#355067", 0.56, 0.28);
	const tech = room === "server";
	box(wall, 0, 275, -110, 2200, 560, 12, tech ? steel : spec.sky, 2);
	const extent = Math.min(4, Math.ceil(span / 350) + 1);
	for (let i = -extent; i <= extent; i++) {
		const bay = group(wall, i * 182, 0, 0);
		if (tech) {
			box(bay, 0, 215, -55, 175, 430, 100, dark, 6);
			for (const s of [-1, 1]) {
				box(bay, s * 81, 216, 0, 6, 422, 10, alloy, 1);
				box(bay, s * 74, 216, 3, 2, 410, 3, lit, 1);
			}
			for (let j = 0; j < 9; j++) {
				const y = j * 44 + 37;
				box(bay, 0, y, -2, 138, 38, 12, steel, 2);
				box(bay, -13, y, 5, 94, 26, 3, dark, 1);
				for (let k = 0; k < 5; k++)
					box(bay, -48 + 17 * k, y, 7, 10, 19, 2, "#091626", 0.6);
				const led = ball(bay, 49, y, 6, 4, 3, 2, (j + i) % 3 ? lit : accent);
				motion.push((t) => {
					led.scale.x = 3 + 1.7 * Math.sin(19 * t + i * 6 + j * 4);
				});
			}
			sweep(
				bay,
				[
					[44, 4, 7],
					[65, 42, 20],
					[65, 320, 24],
					[45, 387, 16],
					[48, 389, 5],
				],
				2,
				accent,
			);
		} else if (room === "archive") {
			box(bay, 0, 220, -60, 178, 440, 85, oak, 3);
			for (let j = 0; j < 4; j++) {
				box(bay, 0, 4 + 108 * j, 1, 180, 9, 92, "#c78b58", 2);
				for (let k = 0; k < 6; k++) {
					const h = 72 + ((k * 7 + j * 17 + i + 11) % 22),
						offset = 26 * k - 66;
					const folder = group(bay, offset, 9 + 108 * j, 14);
					box(
						folder,
						0,
						h / 2,
						0,
						24,
						h,
						55,
						[steel, accent, dark, "#ac5744"][Math.abs(i + j + k) % 4],
						2,
					);
					box(folder, 0, h * 0.68, 28, 17, 21, 1, "#eee5cc", 1);
					ball(folder, 0, 16, 28, 4, 4, 1, "#111928");
				}
			}
		} else {
			// Tall glazing with a distant staggered skyline and sill.
			box(bay, 0, 232, -85, 179, 412, 6, "#9fbec9", 1);
			for (let k = 0; k < 3; k++) {
				const h = 85 + Math.abs(Math.sin(i * 17 + k * 3.7)) * 155;
				box(
					bay,
					60 * k - 60,
					h / 2,
					-67,
					55,
					h,
					20,
					k % 2 ? "#718c9e" : "#829eab",
					1,
				);
				for (let j = 1; j < h / 40; j++)
					box(
						bay,
						60 * k - 60,
						j * 37,
						-56,
						40,
						8,
						2,
						j % 3 ? "#a4c2c9" : "#ffe6bb",
						1,
					);
			}
			box(bay, -90, 219, -31, 9, 438, 51, dark, 1);
			box(bay, 0, 72, 0, 183, 12, 86, oak, 2);
			box(bay, 0, 35, -18, 183, 70, 28, steel, 1);
			for (let k = 0; k < 5; k++)
				box(bay, 0, 426 - k * 19, 0, 182, 6, 32, alloy, 1).rotation.x = 0.28;
		}
		box(bay, 0, 439, 16, 182, 12, 50, dark, 2);
		box(bay, 0, 431, 38, 161, 6, 5, lit, 1);
	}
	// Continuous raised floor with cable access seams.
	if (tech) {
		for (let k = -5; k <= 5; k++)
			box(world, k * 106, 0.09, 0, 0.8, 0.15, 1200, dark, 0.03);
		for (let k = -4; k <= 4; k++)
			box(world, 0, 0.1, k * 106, 1300, 0.15, 0.8, dark, 0.03);
	}
}

export function workstation({
	g,
	a,
	b,
	c,
	box,
	mat,
	alloy,
	dark,
	color,
	text,
	inscription,
	legends,
	motion,
	phase,
	sweep,
	ball,
}) {
	const panel = mat("#102238", 0.28, 0.25),
		trim = mat(color, 0.25, 0.28);
	const z = -c * 0.28,
		h = b * 0.74,
		y = b * 0.13;
	box(g, 0, -b / 2 + 3, z, a * 0.48, 6, c * 0.4, alloy, 2);
	box(g, 0, -b * 0.29, z - 5, a * 0.105, b * 0.41, 11, alloy, 3);
	box(g, 0, y, z - 1, a + 2, h + 2, 10, alloy, 4);
	box(g, 0, y, z, a, h, 11, dark, 5);
	ball(g, 0, y + h * 0.47, z + 6, 1.5, 1.5, 0.8, "#415d72");
	for (const side of [-1, 1])
		for (let k = 0; k < 6; k++)
			box(
				g,
				a * side * 0.34 + k * 3,
				y - h * 0.47,
				z + 5.6,
				1.6,
				1,
				1,
				"#071122",
				0.4,
			);
	box(g, 0, y, z + 5, a - 8, h - 8, 3, panel, 2);
	box(g, 0, y + h * 0.36, z + 7, a * 0.89, h * 0.083, 1, trim, 0.4);
	for (let k = 0; k < 3; k++)
		ball(g, -a * 0.4 + 6 * k, y + h * 0.36, z + 8, 1.5, 1.5, 0.6, "#fff1ce");
	if (text) {
		const tag = inscription(
			g,
			text,
			0,
			y + h * 0.1,
			z + 8,
			a * 0.83,
			h * 0.24,
			"#ffffff",
		);
		legends.push({ g: tag, text });
	}
	for (let j = 0; j < 3; j++) {
		const w = a * (0.59 - 0.11 * j);
		ball(
			g,
			-a * 0.38,
			y - h * (0.12 + j * 0.085),
			z + 7.4,
			1.9,
			1.9,
			0.6,
			"#7ae4ce",
		);
		box(
			g,
			-a * 0.055,
			y - h * (0.12 + j * 0.085),
			z + 7,
			a * 0.56,
			h * 0.037,
			0.4,
			"#29415a",
			0.2,
		);
		const line = box(
			g,
			0,
			y - h * (0.12 + j * 0.085),
			z + 7.4,
			w,
			h * 0.036,
			1,
			j ? alloy : trim,
			0.3,
		);
		motion.push((t) => {
			const v = 0.03 + 0.97 * phase(t, 0.08 + j * 0.16, 0.4 + j * 0.16);
			line.scale.x = v;
			line.position.x = -a * 0.335 + (w * v) / 2;
		});
	}
	for (let i = 0; i < 24; i++) {
		const angle = (i * Math.PI) / 12;
		const dot = ball(
			g,
			a * 0.32 + Math.sin(angle) * h * 0.115,
			y - h * (0.19 - Math.cos(angle) * 0.115),
			z + 7.6,
			1.9,
			1.9,
			0.7,
			"#73efcf",
		);
		motion.push((t) => {
			dot.visible = i < 24 * phase(t, 0.03, 0.93);
		});
	}
	box(g, -a * 0.06, -b / 2 + 3, c * 0.265, a * 0.6, 6, c * 0.36, alloy, 2);
	for (let j = 0; j < 4; j++)
		for (let k = 0; k < 13; k++) {
			const key = box(
				g,
				a * (k * 0.044 - 0.326),
				-b / 2 + 7,
				c * (0.145 + j * 0.08),
				a * 0.037,
				3,
				c * 0.063,
				dark,
				0.7,
			);
			motion.push((t) => {
				key.position.y =
					-b / 2 + 7 - Math.max(0, Math.sin(t * 26 + k * 2 + j * 7) - 0.85) * 9;
			});
		}
	ball(g, a * 0.36, -b / 2 + 6, c * 0.25, a * 0.055, 6, c * 0.13, alloy);
	sweep(
		g,
		[
			[0, -b / 2 + 3, c * 0.09],
			[a * 0.22, -b / 2 + 2, 0],
			[a * 0.31, -b / 2 + 2, -c * 0.24],
			[0, -b * 0.24, z],
		],
		1.4,
		dark,
	);
}
