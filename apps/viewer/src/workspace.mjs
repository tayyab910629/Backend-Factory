// Desktop objects use local footprint bounds rather than the centre of a mesh.
// Keep the authored left/right ordering and choose the nearest unoccupied resting place.
const devices = ["workstation", "laptop"];
const loose = ["document", "card", "mug", "plant", "lamp", "notebook"];
const limit = (x, a, b) => Math.max(a, Math.min(b, x));
// A hoop's empty centre must never count as support for a suspended lamp.
function mountIndicators(scene) {
	const removed = new Set(),
		mounted = new Map();
	const racks = scene.objects.filter((o) => o.kind === "rack");
	for (const orb of scene.objects) {
		if (
			orb.kind !== "orb" ||
			orb.material !== "lit" ||
			orb.at[1] < orb.size[1] ||
			orb.size[0] < 18
		)
			continue;
		const hoop = scene.objects.find(
			(o) =>
				o.kind === "ring" &&
				!removed.has(o) &&
				o.at.every((v, i) => Math.abs(v - orb.at[i]) < 1) &&
				o.size[0] >= orb.size[0],
		);
		if (!hoop) continue;
		const [x, y, z] = orb.at;
		const pad = scene.objects.find(
			(o) =>
				o.kind === "box" &&
				!o.text &&
				!removed.has(o) &&
				o.at[1] <= o.size[1] / 2 + 1 &&
				o.size[1] < y * 0.28 &&
				o.size[0] < hoop.size[0] * 2 &&
				Math.abs(x - o.at[0]) < o.size[0] * 0.55 &&
				Math.abs(z - o.at[2]) < hoop.size[0] * 0.6,
		);
		const diameter = Math.min(hoop.size[0], orb.size[0] * 1.45, y * 0.8);
		const front = Math.max(
			pad?.at[2] ?? z,
			...racks.map((r) => r.at[2] + r.size[2] / 2 + diameter * 0.6),
		);
		mounted.set(orb, {
			...orb,
			kind: "indicator",
			rot: [0, 0, 0],
			at: [pad?.at[0] ?? x, y / 2, front],
			size: [diameter, y, diameter],
			move: null,
			signal: orb.move,
		});
		removed.add(hoop);
		if (pad) removed.add(pad);
	}
	if (!mounted.size && !racks.length) return scene;
	return {
		...scene,
		room: scene.room || (racks.length ? "server" : null),
		objects: scene.objects
			.filter((o) => !removed.has(o))
			.map(
				(o) =>
					mounted.get(o) ??
					(o.kind === "rack"
						? { ...o, at: [o.at[0], o.size[1] / 2, o.at[2]] }
						: o),
			),
	};
}
export function furnish(scene) {
	if (scene.framing === "location") return mountIndicators(scene);
	if (!["mechanism", "detail"].includes(scene.framing)) return scene;
	const hero = scene.objects.find((o) => devices.includes(o.kind));
	if (!hero) return scene;
	const bench = scene.objects.find(
		(o) =>
			o.kind === "box" &&
			!o.text &&
			o.size[0] >= hero.size[0] * 1.35 &&
			o.size[2] > 80 &&
			o.size[1] < 28 &&
			Math.abs(o.at[1] + o.size[1] / 2 - hero.at[1] + hero.size[1] / 2) < 45,
	);
	const surface = limit(
		bench ? bench.at[1] + bench.size[1] / 2 : hero.at[1] - hero.size[1] / 2,
		64,
		105,
	);
	const first = pack(scene, hero, bench, surface, 1);
	const expected = scene.objects.filter(
		(o) => devices.includes(o.kind) || loose.includes(o.kind),
	).length;
	const count = (s) => s.objects.filter((o) => o.footprint).length;
	if (count(first) >= expected) return first;
	const compact = pack(scene, hero, bench, surface, 0.78);
	return count(compact) > count(first) ? compact : first;
}
function pack(scene, hero, bench, surface, density) {
	const area = (o) =>
		o.size[0] * (["document", "card"].includes(o.kind) ? o.size[1] : o.size[2]);
	const objects = [],
		places = [];
	const [yaw, pitch, span, , , orbit] = scene.camera;
	const desktop = scene.objects.filter(
		(o) => devices.includes(o.kind) || loose.includes(o.kind),
	);
	const width = limit(
		Math.max(span * 1.03, hero.size[0] + 255, bench?.size[0] || 0),
		480,
		850,
	);
	const depth = limit(Math.max(285, hero.size[2] + 140), 285, 380);
	const target = limit(hero.at[0], -width * 0.13, width * 0.13);
	for (const item of desktop
		.sort(
			(a, b) =>
				devices.includes(b.kind) - devices.includes(a.kind) ||
				(density < 1 ? area(b) - area(a) : 0),
		)
		.slice(0, 16)) {
		const o = { ...item, size: item.size.slice() };
		const device = devices.includes(o.kind),
			flat = ["document", "card"].includes(o.kind);
		const angle = limit(o.rot[1], -20, 20);
		const rad = (Math.abs(angle) * Math.PI) / 180;
		const maxSize = device ? width * 0.52 : Math.min(116, width * 0.21);
		const scale = Math.min(
			device ? 1 : density,
			maxSize / Math.max(...o.size),
			(depth - 24) /
				(o.size[2] +
					(o.kind === "laptop" ? 0.36 * o.size[1] : 0) +
					0.35 * o.size[0]),
		);
		o.size = o.size.map((v) => v * scale);
		const [w, h, d] = o.size;
		const length = flat ? h : o.kind === "laptop" ? d + 0.36 * h : d;
		const dx = (w * Math.cos(rad) + length * Math.sin(rad)) / 2 + 4;
		const dz = (length * Math.cos(rad) + w * Math.sin(rad)) / 2 + 4;
		const slide = flat && item.move ? limit(item.move[2] || 18, -20, 20) : 0;
		const wishX = item === hero ? target : item.at[0];
		const wishZ = device
			? -12
			: limit(item.at[2] - hero.at[2], -depth * 0.35, depth * 0.35);
		let best;
		const xLimit = width / 2 - 8 - dx,
			zLimit = depth / 2 - 7 - dz - Math.abs(slide);
		const xs = [wishX, 0, xLimit, -xLimit],
			zs = [wishZ, 0, zLimit, -zLimit];
		for (const p of places) {
			xs.push(p.x + p.dx + dx, p.x - p.dx - dx);
			zs.push(
				p.z + p.dz + dz + Math.abs(slide),
				p.z - p.dz - dz - Math.abs(slide),
			);
		}
		for (const x of xs)
			for (const z of zs) {
				if (
					Math.abs(x) + dx > width / 2 - 7 ||
					Math.abs(z) + dz + Math.abs(slide) > depth / 2 - 6
				)
					continue;
				if (
					places.some(
						(p) =>
							Math.abs(p.x - x) < p.dx + dx - 0.001 &&
							Math.abs(p.z - z) < p.dz + dz + Math.abs(slide) - 0.001,
					)
				)
					continue;
				const score =
					(x - wishX) ** 2 +
					(z - wishZ) ** 2 +
					(device ? 0 : Math.max(0, Math.abs(x) + dx - span * 0.43) ** 2 * 6);
				if (!best || score < best.score)
					best = { x, z, dx, dz: dz + Math.abs(slide), score };
			}
		if (!best) continue;
		places.push(best);
		o.at = [best.x, surface + (flat ? d : h) / 2, best.z];
		o.rot = [flat ? -90 : 0, angle, 0];
		o.move = slide ? [0, 0, slide, 0, item.move[4], item.move[5], 1] : null;
		o.footprint = [dx * 2, dz * 2];
		objects.push(o);
	}
	// The device layout owns the desktop. Keep architectural set dressing behind it.
	for (const o of scene.objects) {
		if (o === bench || devices.includes(o.kind) || loose.includes(o.kind))
			continue;
		if (o.kind === "rack")
			objects.push({
				...o,
				at: [
					o.at[0],
					o.size[1] / 2,
					Math.min(o.at[2], -depth / 2 - o.size[2] / 2 - 20),
				],
				rot: [0, o.rot[1], 0],
				move: null,
			});
		else if (o.at[2] + o.size[2] / 2 < -depth / 2 - 12) objects.push(o);
	}
	return {
		...scene,
		objects,
		desk: { width, depth, surface },
		camera: [
			limit(yaw, -24, 24),
			limit(pitch, 16, 31),
			limit(span, Math.max(445, hero.size[0] * 1.94), 680),
			target * 0.65,
			surface + hero.size[1] * 0.43,
			limit(orbit, -14, 14),
		],
	};
}
