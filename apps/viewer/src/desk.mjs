export function makeDesk({
	spec,
	box,
	world,
	mat,
	alloy,
	dark,
	texture,
	T,
	group,
	contact,
}) {
	const { width: w, depth: d, surface: h } = spec.desk;
	const tech = spec.room === "server",
		light = spec.room === "studio";
	const root = group(world, 0, h, 0);
	const grain = texture(1024, 384, (ctx, W, H) => {
		ctx.fillStyle = tech ? "#374659" : light ? "#d09b69" : "#8c4e30";
		ctx.fillRect(0, 0, W, H);
		for (let j = 0; j < 950; j++) {
			ctx.strokeStyle = j % 2 ? "#fff1" : "#16112413";
			ctx.lineWidth = 0.4 + (j % 5) * 0.17;
			const y = (j * 89.31) % H,
				x = (j * 311) % W;
			ctx.beginPath();
			ctx.moveTo(x - 320, y);
			ctx.bezierCurveTo(
				x - 130,
				y + (tech ? 0 : 5),
				x + 30,
				y - 3,
				x + 250,
				y + 1,
			);
			ctx.stroke();
		}
	});
	grain.anisotropy = 4;
	const finish = new T.MeshStandardMaterial({
		map: grain,
		roughness: tech ? 0.42 : 0.59,
		metalness: tech ? 0.34 : 0.03,
	});
	box(root, 0, -6, 0, w, 12, d, finish, 3);
	box(
		root,
		0,
		-13,
		0,
		w - 6,
		3,
		d - 5,
		tech ? alloy : mat("#d29952", 0.63, 0.31),
		1,
	);
	box(root, 0, -17, 0, w - 14, 6, d - 12, dark, 2);
	for (const sign of [-1, 1]) {
		const x = sign * (w / 2 - 58);
		box(root, x, -h / 2 - 9, 0, 91, h - 18, d - 32, dark, 4);
		for (let i = 0; i < 2; i++) {
			const height = (h - 24) / 2,
				y = -21 - height * (i + 0.5);
			box(root, x, y, d / 2 - 15, 86, height - 2, 4, finish, 1);
			box(root, x, y + 3, d / 2 - 12, 31, 3, 4, alloy, 1);
		}
	}
	contact(world, 0, 0, w * 1.45, d * 1.45);
	for (const o of spec.objects) {
		if (!o.footprint) continue;
		const [x, , z] = o.at;
		const [a, , c] = o.size;
		if (o.kind === "workstation") {
			contact(root, x, z - c * 0.28, a * 0.95, c * 0.76);
			contact(root, x - a * 0.06, z + c * 0.265, a * 1.07, c * 0.63);
			contact(root, x + a * 0.36, z + c * 0.25, a * 0.23, c * 0.46);
		} else contact(root, x, z, o.footprint[0] * 1.4, o.footprint[1] * 1.4);
	}
}

export function accessory({
	kind,
	g,
	a,
	b,
	c,
	box,
	ball,
	rod,
	cylinder,
	sweep,
	mat,
	m,
	alloy,
	dark,
	vec,
	T,
	add,
}) {
	const r = Math.min(a, c) / 2;
	if (kind === "plant") {
		cylinder(g, 0, -b * 0.29, 0, r * 0.73, r * 0.55, b * 0.42, m);
		cylinder(g, 0, -b * 0.095, 0, r * 0.78, r * 0.78, b * 0.09, m);
		cylinder(g, 0, -b * 0.049, 0, r * 0.685, r * 0.685, 1, "#422b26");
		for (let j = 0; j < 15; j++) {
			const angle = j * 2.4,
				t = j / 15;
			const leaf = ball(
				g,
				Math.sin(angle) * r * 0.45 * t,
				b * (0.19 - 0.09 * t),
				Math.cos(angle) * r * 0.45 * t,
				r * 0.17,
				b * (0.27 - 0.08 * t),
				r * 0.082,
				["#226c57", "#599f61", "#99bd64"][j % 3],
			);
			leaf.rotation.set(0, angle, -t * 1.02, "YXZ");
		}
	} else if (kind === "mug") {
		cylinder(g, -r * 0.16, 0, 0, r * 0.76, r * 0.68, b, m);
		cylinder(g, -r * 0.16, b * 0.495, 0, r * 0.68, r * 0.68, 0.5, "#3c2119");
		sweep(
			g,
			[
				[r * 0.47, b * 0.3, 0],
				[r * 0.88, b * 0.25, 0],
				[r * 0.92, -b * 0.12, 0],
				[r * 0.48, -b * 0.3, 0],
			],
			r * 0.09,
			m,
		);
	} else if (kind === "notebook") {
		box(g, 0, 0, 0, a, b, c, m, 2);
		box(g, 1, 0, 0.5, a - 2, b * 0.72, c - 2, "#fff4d2", 1);
		box(g, a * 0.32, b / 2, 0, 4, 1, c, dark, 0.5);
		for (let j = 0; j < 8; j++)
			box(g, -a * 0.48, b / 2, (j - 3.5) * c * 0.11, 6, 1.4, 1.8, alloy, 0.5);
	} else {
		const x = -r * 0.3;
		cylinder(g, x, -b / 2 + 3, 0, r * 0.6, r * 0.66, 6, dark);
		const joints = [
			vec(x, -b / 2 + 5, 0),
			vec(-r * 0.72, 0, 0),
			vec(r * 0.34, b * 0.41, 0),
		];
		for (let k = 0; k < 2; k++) rod(g, joints[k], joints[k + 1], 2.3, alloy);
		for (const p of joints) ball(g, p.x, p.y, p.z, 4, 4, 4, dark);
		cylinder(g, r * 0.34, b * 0.32, 0, r * 0.19, r * 0.56, b * 0.18, m);
		const bulb = mat("#fff3bf");
		bulb.emissive.set("#ffdc89");
		ball(g, r * 0.34, b * 0.23, 0, r * 0.47, 3, r * 0.47, bulb);
		add(
			g,
			new T.PointLight("#ffcd83", 18000, b * 1.7, 2),
			r * 0.34,
			b * 0.18,
			0,
		);
	}
}
