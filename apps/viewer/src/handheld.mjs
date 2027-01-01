import { outcomePage } from "./outcome.mjs";
import { hostedPage } from "./hosted.mjs";
// Measurements in device-local space. Both the hit test and the finger use the painted button bounds.
export function handheld({
	T,
	world,
	body,
	head,
	skin,
	shirt,
	trim,
	ink,
	scene,
	motion,
	group,
	box,
	rod,
	ball,
	add,
	texture,
	mat,
	vec,
	phase,
}) {
	body.rotation.y = 1.37;
	const device = group(world, 114, 207, 0);
	device.rotation.set(-0.16, -0.68, -0.045, "YXZ");
	const { display: d, outcome } = scene;
	const passive = outcome && outcome.kind !== "retry";
	const dynamic = outcome || scene.hosted;
	const W = 68,
		H = 140,
		Z = 5;
	const action = { x: 49, y: 955, w: 582, h: 148 };
	const local = vec(
		(action.x + 76) / 10 - W / 2,
		H / 2 - (action.y + action.h / 2) / 10,
		Z,
	);
	const destination = () => device.localToWorld(local.clone());
	function slab(w, h, r, depth, z, m) {
		const s = new T.Shape(),
			l = -w / 2,
			b = -h / 2,
			x = w / 2,
			y = h / 2;
		s.moveTo(l + r, b);
		s.lineTo(x - r, b);
		s.quadraticCurveTo(x, b, x, b + r);
		s.lineTo(x, y - r);
		s.quadraticCurveTo(x, y, x - r, y);
		s.lineTo(l + r, y);
		s.quadraticCurveTo(l, y, l, y - r);
		s.lineTo(l, b + r);
		s.quadraticCurveTo(l, b, l + r, b);
		const bevel = depth > 0.9 ? 0.48 : 0;
		const mesh = add(
			device,
			new T.Mesh(
				new T.ExtrudeGeometry(s, {
					depth,
					bevelEnabled: !!bevel,
					bevelSize: bevel,
					bevelThickness: bevel,
					bevelSegments: 4,
				}),
				m,
			),
			0,
			0,
			z,
		);
		mesh.castShadow = true;
	}
	const rim = mat("#93a1b8", 0.86, 0.19),
		glass = mat("#0c111d", 0.31, 0.14);
	slab(74, 146, 13, 7, -3.5, rim);
	slab(73, 145, 13, 0.55, 4, glass);
	slab(73, 145, 13, 0.55, -4.55, mat("#354660", 0.58, 0.24));
	for (const y of [-46, 46]) box(device, 0, y, 0, 75.1, 1, 7.1, ink, 0.28);
	for (const y of [21, 35]) box(device, -38, y, 0, 2, 11, 4, rim, 0.7);
	box(device, 38, 22, 0, 2, 21, 4, rim, 0.7);
	for (let i = -5; i <= 5; i++) ball(device, i * 4, -73.5, 0, 1, 0.45, 1, ink);
	box(device, 0, -73.6, 0, 13, 0.65, 3, ink, 0.3);
	box(device, 16, 52, -5.4, 33, 33, 3, rim, 1.4);
	for (const [x, y] of [
		[10, 59],
		[22, 47],
	]) {
		ball(device, x, y, -7, 7, 7, 2, ink);
		ball(device, x, y, -8, 5, 5, 2, glass);
	}
	function paint(c, pressed, reveal, t = 0) {
		const rect = (x, y, w, h, r, color) => {
			c.fillStyle = color;
			c.beginPath();
			c.roundRect(x, y, w, h, r);
			c.fill();
		};
		const text = (value, y, size, color, x = 340, width = 568) => {
			c.fillStyle = color;
			c.font = "bold " + size + "px Arial";
			c.textAlign = "center";
			c.textBaseline = "middle";
			c.fillText(value, x, y, width);
		};
		c.clearRect(0, 0, 680, 1400);
		c.save();
		c.beginPath();
		c.roundRect(0, 0, 680, 1400, 105);
		c.clip();
		const gradient = c.createLinearGradient(0, 0, 420, 1400);
		gradient.addColorStop(0, "#fff");
		gradient.addColorStop(1, "#dfebf4");
		c.fillStyle = gradient;
		c.fillRect(0, 0, 680, 1400);
		const dark = "#0d2542";
		rect(237, 18, 206, 51, 26, "#070c16");
		rect(396, 30, 24, 24, 12, "#182e4a");
		for (let i = 0; i < 4; i++)
			rect(74 + i * 14, 55 - i * 6, 9, 10 + i * 6, 3, dark);
		rect(541, 40, 55, 25, 7, dark);
		rect(546, 45, 34, 15, 4, "#e3effb");
		rect(599, 47, 4, 11, 2, dark);
		if (outcome) {
			outcomePage({
				c,
				rect,
				text,
				action,
				t,
				phase,
				outcome,
				result: scene.retryResult,
			});
			c.restore();
			return;
		}
		if (scene.hosted) {
			hostedPage({
				c,
				t,
				phase,
				rect,
				text,
				action,
				display: d,
				hosted: scene.hosted,
			});
			c.restore();
			return;
		}
		text("‹", 154, 88, dark, 66);
		for (const x of [578, 597, 616]) rect(x, 150, 9, 9, 5, dark);
		text(d.title, 255, 74, dark);
		rect(49, 366, 582, 472, 43, "#fff");
		rect(275, 426, 130, 130, 65, d.accent);
		c.beginPath();
		if (reveal) {
			c.moveTo(307, 490);
			c.lineTo(332, 514);
			c.lineTo(376, 462);
		} else {
			c.moveTo(306, 490);
			c.lineTo(373, 490);
			c.moveTo(347, 464);
			c.lineTo(373, 490);
			c.lineTo(347, 516);
		}
		c.lineCap = "round";
		c.lineJoin = "round";
		c.strokeStyle = dark;
		c.lineWidth = 13;
		c.stroke();
		text(d.context, 646, 51, dark, 340, 520);
		rect(114, 734, 452, 7, 4, "#e5edf5");
		rect(114, 734, reveal ? 452 : 216, 7, 4, d.accent);
		const { x, y, w, h } = action;
		rect(x, y + 9, w, h, 41, "#b4c5d4");
		rect(x, y, w, h, 41, pressed ? "#065d59" : dark);
		rect(x + 38, y + 36, 76, 76, 38, d.accent);
		if (pressed) rect(x + 25, y + 23, 102, 102, 51, "#ffffff55");
		text(d.action, y + h / 2, 66, "#ffffff", 386, 397);
		if (reveal) text(d.result, 1218, 49, "#134756");
		rect(226, 1358, 228, 12, 6, dark);
		c.restore();
	}
	const pages = (dynamic ? [0] : [0, 1, 2]).map((i) =>
		texture(680, 1400, (c) => paint(c, i === 1, i === 2)),
	);
	const face = add(
		device,
		new T.Mesh(
			new T.PlaneGeometry(W, H),
			new T.MeshBasicMaterial({
				map: pages[0],
				alphaTest: 0.5,
				toneMapped: false,
			}),
		),
		0,
		0,
		Z,
	);
	const arm = (side) => {
		const a = vec(43 * side, 185, 0).applyQuaternion(body.quaternion);
		const upper = rod(world, a, a, 14, skin),
			fore = rod(world, a, a, 12, skin),
			sleeve = rod(world, a, a, 18, shirt),
			cuff = rod(world, a, a, 18.4, trim);
		const elbow = ball(world, 0, 0, 0, 14, 14, 14, skin);
		const band = rod(world, a, a, 13, ink);
		return (wrist) => {
			const axis = wrist.clone().sub(a),
				dist = axis.length();
			axis.normalize();
			const v = vec(-0.55, -1, -0.6 * side);
			v.addScaledVector(axis, -axis.dot(v)).normalize();
			const center = a
				.clone()
				.lerp(wrist, 0.5)
				.addScaledVector(v, Math.sqrt(Math.max(0, 60 ** 2 - dist ** 2 / 4)));
			elbow.position.copy(center);
			upper.setEnds(a, center);
			fore.setEnds(center, wrist);
			sleeve.setEnds(a, a.clone().lerp(center, 0.56));
			cuff.setEnds(a.clone().lerp(center, 0.53), a.clone().lerp(center, 0.6));
			band.setEnds(
				center.clone().lerp(wrist, 0.74),
				center.clone().lerp(wrist, 0.9),
			);
		};
	};
	const hold = arm(1),
		tap = arm(-1);
	const palm = group(device, 2, -38, -15);
	ball(palm, 0, 0, 0, 25, 27, 12, skin);
	for (let i = 0; i < 4; i++) {
		const y = 21 - i * 11;
		rod(palm, vec(9, y, 0), vec(37, y, 6), 5, skin);
		ball(palm, 37, y, 6, 5, 5, 5, skin);
		rod(palm, vec(37, y, 6), vec(35, y, 18), 5, skin);
		ball(palm, 35, y, 18, 5, 5, 5, skin);
	}
	const finger = group(world, 0, 0, 0);
	ball(finger, -27, -8, 0, 15, 13, 10, skin);
	rod(finger, vec(-28, -8, 0), vec(-13, -2, 0), 5, skin);
	rod(finger, vec(-14, -2, 0), vec(0, 0, 0), 4.5, skin);
	const pad = ball(finger, 0, 0, 0, 4.5, 4.5, 4.5, skin);
	for (let i = 0; i < 3; i++)
		ball(finger, -17 - i * 3, -10 - i * 5, 0, 7, 4, 6, skin);
	ball(finger, -26, -1, 6, 9, 5, 5, skin);
	motion.push((t) => {
		if (dynamic) {
			const map = pages[0];
			paint(map.image.getContext("2d"), false, false, t);
			map.needsUpdate = true;
			device.rotation.y =
				-0.68 + 0.08 * phase(t, 0.04, 0.35) - 0.045 * phase(t, 0.55, 0.76);
		}
		const reach = passive
			? 0
			: phase(t, dynamic ? 0.28 : 0.08, 0.46) * (1 - phase(t, 0.55, 0.86));
		const pressed = passive
			? 0
			: phase(t, 0.44, 0.49) * (1 - phase(t, 0.53, 0.61));
		device.position.z = -pressed * 1.4;
		const normal = vec(0, 0, 1).applyQuaternion(device.quaternion);
		const target = destination();
		const pos = target.clone().addScaledVector(normal, 4.5);
		finger.position.copy(pos).addScaledVector(vec(-24, -26, 18), 1 - reach);
		finger.rotation.y = 0.44;
		finger.rotation.z = 0.26;
		hold(palm.localToWorld(vec(-14, -10, 0)));
		tap(finger.localToWorld(vec(-35, -10, 0)));
		head.rotation.y = -0.14;
		head.rotation.x = 0.32 + 0.05 * reach;
		if (scene.retryResult) {
			const response = phase(t, 0.82, 0.95);
			head.rotation.x +=
				response * (scene.retryResult.kind === "confirmed" ? -0.14 : 0.12);
			head.rotation.y -= 0.18 * response;
		}
		if (passive) {
			const react = phase(t, 0.28, 0.66);
			head.rotation.x += react * (outcome.kind === "confirmed" ? -0.15 : 0.14);
			head.rotation.y -= 0.17 * react;
			world.userData.miss = null;
			return;
		}
		if (!dynamic)
			face.material.map = pages[t > 0.59 ? 2 : pressed > 0.3 ? 1 : 0];
		const contact = pad.getWorldPosition(vec()).addScaledVector(normal, -4.5);
		world.userData.miss = contact.distanceTo(target);
		world.userData.phoneHit = face
			.worldToLocal(contact)
			.distanceTo(vec(local.x, local.y, 0));
	});
	return pages;
}
