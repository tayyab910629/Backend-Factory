// One travelling request, with stations derived from the selected source path.
export function transit({
	spec,
	world,
	box,
	group,
	cylinder,
	mat,
	inscription,
	motion,
	phase,
	dark,
	alloy,
	T,
	contact,
}) {
	const row = group(world, 0, 0, 0),
		pitch = 422,
		stages = spec.transit;
	const navy = mat("#142d46", 0.35, 0.32),
		gold = mat("#d08a43", 0.65, 0.28),
		black = mat("#061023", 0.24, 0.32);
	const lamp = (color) => new T.MeshBasicMaterial({ color, toneMapped: false });
	const cyan = lamp("#72ffdf"),
		amber = lamp("#ffbe68"),
		white = lamp("#f4fdff");
	const packet = group(world, 0, 55, 90);
	box(packet, 0, 0, 0, 52, 36, 27, gold, 5);
	box(packet, 0, 0, 14, 46, 28, 3, amber, 2);
	for (const side of [-1, 1])
		box(packet, side * 10, 5, 16, 26, 2, 2, navy, 1).rotation.z = side * 0.55;
	motion.push((t) => {
		const q = t * stages.length,
			i = Math.min(stages.length - 1, Math.floor(q)),
			f = q - i;
		row.position.x = -pitch * (i - 1 + phase(f, 0, 0.35));
		packet.position.y = 55 + 8 * Math.sin(phase(f, 0.35, 0.86) * Math.PI);
		packet.rotation.y = 0.36 * Math.sin(phase(f, 0, 0.4) * Math.PI);
	});
	stages.forEach(({ kind, title }, i) => {
		const g = group(row, i * pitch, 0, 0),
			io = kind === "read" || kind === "write",
			external = ["provider", "hosted", "callback"].includes(kind);
		const light = external ? amber : cyan;
		const text = (s, y, h, color) => inscription(g, s, 0, y, 35, 331, h, color);
		contact(g, 0, 0, 420, 215);
		box(g, 0, 12, 0, 394, 24, 161, black, 7);
		box(g, 0, 27, 0, 384, 9, 154, alloy, 3);
		box(g, 0, 178, -40, 370, 298, 106, navy, 12);
		box(g, 0, 180, 15, 354, 277, 20, black, 6);
		box(g, 0, 247, 27, 338, 2, 3, light);
		text(
			String(i + 1).padStart(2, "0") + "   /   " + kind.toUpperCase(),
			302,
			21,
			external ? "#ffbf78" : "#82ffdd",
		);
		text(title, 271, 32, "#ffffff");
		for (const sign of [-1, 1]) {
			box(g, sign * 179, 180, 18, 9, 280, 20, alloy);
			for (let k = 0; k < 9; k++)
				box(
					g,
					sign * 154,
					107 + k * 14,
					28,
					20,
					5,
					5,
					k % 4 === 0 ? light : alloy,
					1,
				);
		}
		box(g, 0, 43, 70, pitch, 26, 37, dark, 3);
		box(g, 0, 43, 89, pitch, 6, 3, light, 1);
		const action = group(g, 0, 157, 61);
		let animate;
		if (io) {
			for (let k = -1; k <= 1; k++) {
				cylinder(action, 0, k * 41, 0, 64, 64, 34, navy);
				cylinder(action, 0, k * 41 + 14, 0, 65, 65, 5, alloy);
				cylinder(action, 0, k * 41 - 12, 0, 65, 65, 3, light);
				box(action, 0, k * 41, 64, 22, 6, 3, light);
			}
			animate = (p) => {
				action.rotation.y = (kind === "read" ? 1 : -1) * p * 2.6;
			};
		} else if (kind === "check") {
			for (const sign of [-1, 1]) {
				box(action, sign * 108, 0, 0, 29, 128, 46, alloy);
				box(action, sign * 108, 0, 24, 13, 86, 6, cyan);
				const arm = group(action, sign * 108, 0, 28);
				box(arm, -sign * 52, 0, 0, 104, 17, 12, gold);
				for (let k = 1; k < 5; k++)
					box(arm, -sign * k * 21, 0, 7, 10, 16, 3, white, 1);
				motion.push((t) => {
					arm.rotation.z =
						-sign * phase(t * stages.length - i, 0.37, 0.81) * 1.14;
				});
			}
		} else if (external) {
			const rings = group(action, 0, 0, 0);
			for (let k = 0; k < 4; k++) {
				const band = new T.Mesh(
					new T.TorusGeometry(64, 2.8, 8, 56),
					k === 0 ? light : gold,
				);
				band.rotation.y = (k * Math.PI) / 4;
				rings.add(band);
			}
			box(action, 0, 0, 70, 156, 37, 6, navy);
			inscription(action, kind.toUpperCase(), 0, 0, 74, 142, 26, "#fff2cd");
			animate = (p) => {
				rings.rotation.y = p * 2.6;
			};
		} else {
			for (let k = -1; k <= 1; k++) {
				box(action, 0, k * 43, 0, 247, 37, 67, alloy, 4);
				box(action, 0, k * 43, 34, 229, 30, 4, navy);
				for (let d = 0; d < 11; d++)
					box(action, -94 + d * 12, k * 43, 37, 5, 19, 3, black, 1);
				for (let d = 0; d < 3; d++)
					box(action, 61 + d * 16, k * 43, 38, 7, 7, 3, d ? cyan : amber, 2);
			}
			const scan = box(action, 0, 0, 40, 236, 4, 4, light);
			animate = (p) => {
				scan.position.y = (kind === "return" ? -1 : 1) * (p - 0.5) * 118;
			};
		}
		motion.push((t) => {
			g.visible = Math.abs(g.position.x + row.position.x) < 710;
			if (g.visible) animate?.(phase(t * stages.length - i, 0.29, 0.94));
		});
	});
}
