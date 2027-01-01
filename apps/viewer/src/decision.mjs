// Physical two-way selector. The two outputs and the active state come from the same plan.
export function selector({
	spec,
	solids,
	world,
	box,
	group,
	ball,
	cylinder,
	mat,
	sweep,
	vec,
	inscription,
	legends,
	motion,
	phase,
	dark,
	alloy,
	T,
	add,
	contact,
}) {
	const d = spec.decision,
		side = d.selected ? 1 : -1;
	const base = group(world, 0, 0, 0);
	solids.push(base);
	const enamel = mat("#20354b", 0.42, 0.3),
		ink = mat("#071829", 0.2, 0.37),
		brass = mat("#db9751", 0.68, 0.28);
	const neon = side === 1 ? "#ffc572" : "#55f4ce";
	const bright = new T.MeshBasicMaterial({ color: neon });
	const label = (parent, value, x, y, z, w, h, color) => {
		const g = inscription(parent, value, x, y, z, w, h, color);
		legends.push({ g, text: value });
		return g;
	};
	const disc = (p, x, y, z, r, depth, m) => {
		const o = cylinder(p, x, y, z, r, r, depth, m);
		o.rotation.x = Math.PI / 2;
		return o;
	};
	contact(base, 0, 0, 740, 270);
	box(base, 0, 10, 0, 504, 20, 128, ink, 6);
	box(base, 0, 22, 0, 496, 6, 118, alloy, 2);
	box(base, 0, 158, -44, 468, 274, 34, enamel, 12);
	box(base, 0, 159, -26, 454, 259, 5, ink, 4);
	for (const sign of [-1, 1]) {
		box(base, sign * 229, 159, -22, 9, 249, 12, alloy, 3);
		for (let k = 0; k < 15; k++)
			box(base, sign * 210, 178 + k * 6, -20, 16, 2, 5, dark, 1);
		for (const y of [40, 154, 276]) disc(base, sign * 229, y, -14, 3, 2, brass);
		for (let k = 0; k < 3; k++)
			sweep(
				base,
				[
					[sign * 230, 62 + k * 9, -39],
					[sign * 251, 72 + k * 9, -52],
					[sign * 272, 100 + k * 9, -80],
					[sign * 278, 126 + k * 9, -107],
				],
				2.4,
				k === 1 ? brass : dark,
			);
	}
	box(base, 0, 254, -12, 369, 78, 26, alloy, 7);
	box(base, 0, 254, 1, 362, 72, 6, ink, 4);
	label(base, d.question, 0, 269, 5, 342, 25, "#f4fbff");
	const status = label(base, d.states[d.selected], 0, 237, 5, 285, 22, neon);
	const y = 183;
	disc(base, 0, y, 0, 30, 22, alloy);
	disc(base, 0, y, 13, 26, 6, dark);
	const arm = group(base, 0, y, 18);
	box(arm, 0, -12, 0, 13, 37, 7, brass, 3);
	disc(arm, 0, -26, 4, 5, 4, bright);
	disc(arm, 0, 0, 5, 9, 6, alloy);
	disc(arm, 0, 0, 9, 4, 3, ink);
	motion.push((t) => {
		status.material.opacity = phase(t, 0.08, 0.25);
		arm.rotation.z =
			side * (1.26 * phase(t, 0.23, 0.43) - 0.07 * phase(t, 0.43, 0.5));
	});
	for (const sign of [-1, 1]) {
		const index = sign === 1 ? 1 : 0,
			active = index === d.selected;
		const x = sign * 133,
			port = group(base, x, 0, 0);
		// Copper contact rails carry a travelling light from the selector to the chosen device.
		const path = new T.CatmullRomCurve3(
			[
				[sign * 29, 171, 2],
				[sign * 60, 181, 2],
				[sign * 109, 181, 2],
				[x, 168, 2],
				[x, 151, 2],
			].map((a) => vec(...a)),
		);
		const points = path.getPoints(12).map((v) => v.toArray());
		sweep(base, points, 6, alloy);
		sweep(
			base,
			points.map(([x, y, z]) => [x, y, z + 3]),
			4,
			ink,
		);
		for (let k = 0; k < 17; k++) {
			const p = path.getPointAt(k / 16);
			const led = ball(base, p.x, p.y, p.z + 6, 2.4, 2.4, 1.5, ink);
			if (active)
				motion.push((t) => {
					led.material = t >= 0.41 + k * 0.017 ? bright : ink;
				});
		}
		if (active) {
			const pulse = ball(base, 0, 0, 0, 7, 7, 5, bright);
			const spill = add(base, new T.PointLight(neon, 0, 115), 0, 0, 0);
			motion.push((t) => {
				const p = path.getPointAt(phase(t, 0.4, 0.7));
				pulse.visible = t > 0.4 && t < 0.71;
				pulse.position.set(p.x, p.y, 12);
				spill.position.set(p.x, p.y, 28);
				spill.intensity = pulse.visible ? 6400 : 0;
			});
		}
		box(port, 0, 51, 3, 207, 49, 80, enamel, 6);
		box(port, 0, 53, 44, 201, 43, 6, ink, 3);
		const edge = box(port, 0, 33, 48, 182, 3, 2, dark, 1);
		const caption = label(
			port,
			d.actions[index],
			0,
			56,
			48,
			188,
			22,
			"#dbe8f3",
		);
		const panel = group(port, 0, 76, 6);
		const kind = d.visuals[index];
		const face = mat(active ? "#16675e" : "#394d68", 0.24, 0.3);
		if (kind === "card") {
			box(panel, 0, 8, 0, 128, 16, 45, alloy, 4);
			box(panel, 0, 16, 0, 109, 2, 11, ink, 1);
			const card = group(panel, 0, 44, 0);
			box(card, 0, 0, 0, 104, 63, 4, face, 4);
			box(card, -29, 5, 2.4, 18, 14, 1, brass, 1);
			for (let k = 0; k < 3; k++)
				box(card, -29, 1 + k * 4, 3.1, 17, 0.9, 0.4, ink, 0.2);
			for (let k = 0; k < 4; k++)
				box(card, -34 + k * 22, -15, 2.6, 16, 3, 1, alloy, 0.6);
			for (let k = 0; k < 2; k++)
				disc(card, 29 + k * 8, 14, 3 + k, 7, 1, k ? brass : alloy);
			if (active)
				motion.push((t) => {
					card.position.y =
						44 - 12 * phase(t, 0.68, 0.82) + 10 * phase(t, 0.83, 0.98);
				});
		} else if (kind === "browser" || kind === "phone" || kind === "document") {
			const w = kind === "browser" ? 123 : 56;
			box(panel, 0, 5, 0, w * 0.72, 10, 29, alloy, 3);
			box(panel, 0, 40, 0, w, 70, 9, dark, 5);
			box(panel, 0, 40, 5, w - 7, 62, 2, "#deeff6", 2);
			box(panel, 0, 64, 6.2, w - 9, 9, 1, face, 1);
			for (let k = 0; k < 3; k++)
				disc(panel, -w * 0.32 + k * 5, 64, 7, 1.45, 1, alloy);
			for (let k = 0; k < 2; k++)
				box(
					panel,
					-w * 0.05,
					50 - k * 8,
					7,
					w * (0.65 - k * 0.18),
					3,
					1,
					alloy,
					1,
				);
			const button = box(panel, 0, 24, 7, w * 0.61, 11, 2, face, 2);
			if (active)
				motion.push((t) => {
					button.scale.x = 0.03 + 0.97 * phase(t, 0.69, 0.94);
					button.material = t > 0.8 ? bright : face;
				});
		} else if (kind === "database") {
			for (let j = 0; j < 3; j++) {
				cylinder(panel, 0, 12 + 24 * j, 0, 39, 39, 22, alloy);
				cylinder(panel, 0, 15 + 24 * j, 0, 40, 40, 7, face);
			}
		} else {
			for (let j = 0; j < 3; j++) {
				box(panel, 0, 12 + 24 * j, 0, 111, 22, 41, alloy, 3);
				box(panel, -9, 12 + 24 * j, 21, 76, 13, 1, ink, 1);
				disc(panel, 43, 12 + 24 * j, 21, 4, 2, face);
			}
		}
		motion.push((t) => {
			const on = active && t >= 0.69;
			edge.material = on ? bright : dark;
			caption.material.color.set(on ? neon : "#ffffff");
			caption.material.opacity = active ? 1 : 0.65;
		});
	}
}
