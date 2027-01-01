import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export {
	contactPatch,
	studioFloor,
	casting,
	milledDrum,
	finishes,
	sprungGuide,
	hardLine,
} from "./finishes.mjs";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// Distances scale with the assembly's bounding radius.
export function studio(renderer, scene, center, radius) {
	const pm = new T.PMREMGenerator(renderer),
		room = new RoomEnvironment();
	// Broad reflection bands and narrow dark flags define curved metal in motion.
	const card = new T.PlaneGeometry();
	// Graded light panels produce a broad roll-off and a crisp leading edge.
	const pixels = new Uint8Array(128 * 4);
	for (let i = 0; i < 128; i++) {
		const x = i / 127;
		const v = Math.round(
			255 *
				(0.16 +
					0.84 *
						T.MathUtils.smoothstep(x, 0, 0.09) *
						(1 - T.MathUtils.smoothstep(x, 0.28, 1))),
		);
		pixels.set([v, v, v, 255], 4 * i);
	}
	const diffuser = new T.DataTexture(pixels, 128, 1);
	diffuser.minFilter = diffuser.magFilter = T.LinearFilter;
	diffuser.needsUpdate = true;
	function panel(x, y, z, w, h, color, gain) {
		const material = new T.MeshBasicMaterial({
			color,
			toneMapped: false,
			map: gain > 1 ? diffuser : null,
		});
		material.color.multiplyScalar(gain);
		const mesh = new T.Mesh(card, material);
		mesh.position.set(x, y, z);
		mesh.scale.set(w, h, 1);
		mesh.lookAt(0, 0, 0);
		room.add(mesh);
	}
	panel(-4, 3, 3, 2.3, 6, 0xfff6e8, 4.2);
	panel(4, 2, 3, 1.1, 6, 0xe5f3ff, 3.8);
	panel(0, 2, -5, 8, 1.4, 0xe8f4ff, 5);
	panel(-1, 0.3, 4, 1.8, 4, 0x141a21, 1);
	panel(4, 0.1, -1, 1.3, 4, 0x161b21, 1);
	// A low strip and flags create a readable horizon across horizontal shafts.
	panel(0, -0.72, 3.4, 8, 0.62, 0xe5f0ff, 2.9);
	panel(0, -1.55, 3.4, 8, 0.94, 0x10161d, 1);
	panel(0, 1.05, 3.55, 7, 0.34, 0xfff5e9, 3.4);
	const env = pm.fromScene(room, 0.025);
	diffuser.dispose();
	room.dispose();
	pm.dispose();
	scene.environment = env.texture;
	scene.environmentIntensity = 0.57;
	renderer.toneMapping = T.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 0.98;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	const rig = new T.Group();
	scene.add(rig);
	function light(color, power, x, y, z) {
		const l = new T.DirectionalLight(color, power);
		l.target.position.copy(center);
		l.position.set(x, y, z).multiplyScalar(radius).add(center);
		rig.add(l, l.target);
		return l;
	}
	const key = light(0xfff1df, 2.05, -1.6, 2.6, 1.8);
	light(0xd2e8ff, 1.45, 1.5, 1.4, -2);
	key.castShadow = true;
	key.shadow.radius = 3;
	key.shadow.intensity = 0.8;
	key.shadow.mapSize.set(2048, 2048);
	const r = radius * 1.1;
	Object.assign(key.shadow.camera, {
		left: -r,
		right: r,
		top: r,
		bottom: -r,
		near: radius * 0.1,
		far: radius * 6,
	});
	key.shadow.camera.updateProjectionMatrix();
	key.shadow.normalBias = radius * 0.0012;
	return () => {
		rig.removeFromParent();
		key.shadow.dispose();
		if (scene.environment === env.texture) scene.environment = null;
		env.dispose();
	};
}

// A concentric bearing land with relief grooves and polished shoulder faces.
// Local axis Z, centered, with both end faces at exactly +/- length/2.
export function journal(radius, length, m) {
	if (![radius, length].every((x) => Number.isFinite(x) && x > 0))
		throw RangeError("Invalid journal dimensions");
	const g = new T.Group(),
		h = length / 2,
		s = Math.min(radius * 0.12, length * 0.085);
	function turn(points, metal) {
		const geo = new T.LatheGeometry(
			points.map(([r, z]) => new T.Vector2(r, z)),
			48,
		);
		geo.rotateX(Math.PI / 2);
		const part = new T.Mesh(geo, metal);
		part.castShadow = part.receiveShadow = true;
		g.add(part);
	}
	const edge = h - 2.4 * s;
	turn(
		[
			[radius, -edge],
			[radius, edge],
		],
		m.steel,
	);
	for (const side of [-1, 1]) {
		function end(points, material) {
			const profile = points.map(([dr, dz]) => [
				radius + dr * s,
				side * (h - dz * s),
			]);
			turn(side < 0 ? profile.reverse() : profile, material);
		}
		end(
			[
				[0, 2.4],
				[-0.2, 2.2],
				[-0.2, 1.7],
				[0, 1.5],
			],
			m.graphite,
		);
		end(
			[
				[0, 1.5],
				[0.75, 1.5],
				[1, 1.25],
				[1, 0.25],
				[0.75, 0],
			],
			m.polished,
		);
		end(
			[
				[0.75, 0],
				[-radius / s, 0],
			],
			m.cast,
		);
	}
	return g;
}

// Counterbalanced web for any offset rotary linkage. The rotating shaft
// sits at the origin and the offset pin is centered at (0, throwRadius, 0).
export function balanceWeb(throwRadius, thickness, m) {
	if (![throwRadius, thickness].every((x) => Number.isFinite(x) && x > 0))
		throw RangeError("Invalid web dimensions");
	const g = new T.Group(),
		r = throwRadius,
		t = thickness;
	const outline = new T.Shape();
	outline.moveTo(0.39 * r, r);
	outline.absarc(0, r, 0.39 * r, 0, Math.PI, false);
	outline.lineTo(-0.5 * r, 0);
	outline.quadraticCurveTo(-0.52 * r, -0.19 * r, -0.84 * r, -0.54 * r);
	outline.bezierCurveTo(
		-0.6 * r,
		-1.15 * r,
		0.6 * r,
		-1.15 * r,
		0.84 * r,
		-0.54 * r,
	);
	outline.quadraticCurveTo(0.52 * r, -0.19 * r, 0.5 * r, 0);
	outline.closePath();
	const b = Math.min(t * 0.14, r * 0.04);
	const geo = new T.ExtrudeGeometry(outline, {
		depth: t - 2 * b,
		bevelSegments: 3,
		bevelThickness: b,
		bevelSize: b,
		curveSegments: 18,
	});
	geo.translate(0, 0, b - t / 2);
	const cheek = new T.Mesh(geo, [m.graphite, m.cast]);
	cheek.castShadow = cheek.receiveShadow = true;
	g.add(cheek);
	// Flush machined thrust faces around both pin seats.
	for (const [y, outer] of [
		[0, 0.45],
		[1, 0.34],
	]) {
		const face = new T.RingGeometry(0.28 * r, outer * r, 48);
		for (const sign of [-1, 1]) {
			const rim = new T.Mesh(face, m.polished);
			rim.position.set(0, y * r, sign * (t * 0.5 + b * 0.01));
			if (sign < 0) rim.rotation.y = Math.PI;
			g.add(rim);
		}
	}
	return g;
}

// Local crank rotates in XY. The slide moves along +Y. Drive from absolute simulation time.
export function sliderCrank(radius, length, angle) {
	if (!(length > radius && radius > 0))
		throw RangeError("Rod must exceed crank radius");
	const x = radius * Math.cos(angle),
		y = radius * Math.sin(angle);
	const travel = y + Math.sqrt(length * length - x * x);
	return {
		pin: new T.Vector3(x, y, 0),
		slide: new T.Vector3(0, travel, 0),
		stroke: (travel - length + radius) / (2 * radius),
	};
}

// Recessed fastener with washer, chamfered crown and hex socket. Base at Z=0.
export function socketBolt(radius, material) {
	const bolt = new T.Group();
	const path = new T.Shape(),
		hex = new T.Path();
	path.absarc(0, 0, 0.78, 0, 2 * Math.PI, false);
	for (let i = 0; i < 6; i++) {
		const a = (-i * Math.PI) / 3;
		hex[i ? "lineTo" : "moveTo"](0.36 * Math.cos(a), 0.36 * Math.sin(a));
	}
	hex.closePath();
	path.holes.push(hex);
	const head = new T.Mesh(
		new T.ExtrudeGeometry(path, {
			depth: 0.39,
			bevelSize: 0.05,
			bevelThickness: 0.05,
			bevelSegments: 2,
			curveSegments: 14,
		}),
		material,
	);
	head.position.z = 0.2;
	const washer = new T.Mesh(new T.CylinderGeometry(1, 1, 0.16, 32), material);
	washer.rotation.x = Math.PI / 2;
	washer.position.z = 0.08;
	const socket = new T.Mesh(
		new T.CircleGeometry(0.38, 6),
		new T.MeshStandardMaterial({ color: 0x161921 }),
	);
	socket.position.z = 0.22;
	head.castShadow = washer.castShadow = true;
	bolt.add(head, washer, socket);
	bolt.scale.setScalar(radius);
	return bolt;
}

// Open-bottom service cover. The mating face is Y=0, the long axis is X.
export function shellCover(
	width,
	height,
	depth,
	m,
	{ ribs = 4, bolts = 4 } = {},
) {
	if (
		![width, height, depth].every((v) => Number.isFinite(v) && v > 0) ||
		!Number.isInteger(ribs) ||
		ribs < 0 ||
		ribs > 32 ||
		!Number.isInteger(bolts) ||
		bolts < 2 ||
		bolts > 64
	)
		throw RangeError("Invalid cover dimensions");
	const root = new T.Group(),
		s = Math.min(width, depth, height * 3),
		inset = 0.115 * s,
		wall = 0.035 * s;
	const shoulder = Math.min(height * 0.15, 0.065 * s);
	function rectangle(path, d) {
		const x = width / 2 - d,
			z = depth / 2 - d,
			r = Math.min(0.1 * s, x * 0.48, z * 0.48);
		path.moveTo(-x + r, -z);
		path.lineTo(x - r, -z);
		path.absarc(x - r, -z + r, r, -Math.PI / 2, 0);
		path.lineTo(x, z - r);
		path.absarc(x - r, z - r, r, 0, Math.PI / 2);
		path.lineTo(-x + r, z);
		path.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI);
		path.lineTo(-x, -z + r);
		path.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5);
		return path;
	}
	function add(geo, mat, y) {
		const part = new T.Mesh(geo, mat);
		part.position.y = y;
		part.castShadow = part.receiveShadow = true;
		root.add(part);
		return part;
	}
	function ring(d, y, h, mat) {
		const bevel = Math.min(h * 0.2, wall * 0.16);
		const shape = rectangle(new T.Shape(), d + bevel);
		shape.holes.push(rectangle(new T.Path(), inset + wall - bevel));
		const geo = new T.ExtrudeGeometry(shape, {
			depth: h - 2 * bevel,
			bevelThickness: bevel,
			bevelSize: bevel,
			bevelSegments: 3,
			curveSegments: 8,
		});
		add(geo.rotateX(-Math.PI / 2), mat, y + bevel);
	}
	ring(0.013 * s, 0, 0.018 * s, m.rubber);
	ring(0, 0.018 * s, 0.042 * s, m.steel);
	ring(inset, 0.06 * s, height - shoulder - 0.06 * s, m.paint);
	// A rolled shoulder terminates in a broad uninterrupted crown.
	const rise = ribs ? Math.min(0.023 * s, (depth / (ribs + 1)) * 0.2) : 0;
	const cap = rectangle(new T.Shape(), inset + shoulder);
	const roof = new T.ExtrudeGeometry(cap, {
		depth: wall,
		bevelThickness: shoulder,
		bevelSize: shoulder,
		bevelSegments: 6,
		curveSegments: 8,
	});
	add(roof.rotateX(-Math.PI / 2), m.paint, height - shoulder - rise - wall);
	if (ribs) {
		const rail = new RoundedBoxGeometry(
			width - 2 * inset - 3 * shoulder,
			2 * rise,
			2.5 * rise,
			3,
			rise * 0.94,
		);
		for (let i = 1; i <= ribs; i++)
			add(rail, m.paint, height - rise).position.z =
				(i / (ribs + 1) - 0.5) * (depth - 2 * inset - 2 * shoulder);
	}
	const fastener = socketBolt(
		Math.min(0.042 * s, ((width - 0.24 * s) / (bolts - 1)) * 0.4),
		m.polished,
	);
	for (const sign of [-1, 1])
		for (let i = 0; i < bolts; i++) {
			const b = fastener.clone();
			b.rotation.x = -Math.PI / 2;
			b.position.set(
				(i / (bolts - 1) - 0.5) * (width - 0.24 * s),
				0.06 * s,
				sign * (depth / 2 - 0.057 * s),
			);
			root.add(b);
		}
	return root;
}

// A bored, turned flange. The raised face is relieved around each washer.
export function flange(outer, bore, depth, count, body, steel) {
	if (
		!(
			outer > bore &&
			bore > 0 &&
			depth > 0 &&
			Number.isInteger(count) &&
			count >= 2 &&
			[outer, bore, depth].every(Number.isFinite)
		)
	)
		throw RangeError("Invalid flange dimensions");
	const group = new T.Group(),
		w = outer - bore,
		pitch = bore + w * 0.58;
	const r = Math.min(w * 0.22, pitch * Math.sin(Math.PI / count) * 0.65);
	const recess = Math.min(depth * 0.15, r * 0.14),
		face = depth - recess;
	const edge = Math.min(w * 0.04, depth * 0.07);
	const profile = [
		[bore, edge],
		[bore + edge, 0],
		[outer - edge, 0],
		[outer, edge],
		[outer, face - edge],
		[outer - edge, face],
		[bore + w * 0.25, face],
		[bore + w * 0.25, depth + edge],
		[bore + w * 0.25 - edge, depth + 2 * edge],
		[bore + edge, depth + 2 * edge],
		[bore, depth + edge],
		[bore, edge],
	];
	const hub = new T.Mesh(
		new T.LatheGeometry(
			profile.map((p) => new T.Vector2(...p)),
			80,
		),
		body,
	);
	hub.rotation.x = Math.PI / 2;
	const rim = new T.Shape();
	rim.absarc(0, 0, outer - edge, 0, Math.PI * 2, false);
	function hole(x, y, radius) {
		const h = new T.Path();
		h.absarc(x, y, radius, 0, Math.PI * 2, true);
		rim.holes.push(h);
	}
	hole(0, 0, bore + w * 0.25);
	const bolt = socketBolt(r, steel);
	for (let i = 0; i < count; i++) {
		const angle = (i * 2 * Math.PI) / count,
			x = pitch * Math.cos(angle),
			y = pitch * Math.sin(angle);
		hole(x, y, r * 1.22);
		const b = bolt.clone();
		b.position.set(x, y, face);
		group.add(b);
	}
	const cap = new T.Mesh(
		new T.ExtrudeGeometry(rim, {
			depth: recess,
			curveSegments: 40,
			bevelEnabled: false,
		}),
		body,
	);
	cap.position.z = face;
	hub.castShadow =
		cap.castShadow =
		hub.receiveShadow =
		cap.receiveShadow =
			true;
	group.add(hub, cap);
	return group;
}

// Absolute offsets keep joint animation independent of inspection travel.
export function assembly(root) {
	const parts = new Map();
	function find(id) {
		if (!parts.has(id)) throw RangeError("Unknown part");
		return parts.get(id);
	}
	function aim(p, on, delay) {
		p.on = on;
		p.from = p.t;
		p.time = -delay;
	}
	return {
		part(id, offset) {
			if (
				parts.has(id) ||
				offset.length !== 3 ||
				!offset.every(Number.isFinite) ||
				!offset.some(Boolean)
			)
				throw RangeError("Invalid mount");
			const mount = new T.Group();
			mount.name = id;
			root.add(mount);
			parts.set(id, {
				mount,
				offset: new T.Vector3(...offset),
				t: 0,
				from: 0,
				time: 0,
				on: false,
			});
			return mount;
		},
		selected(id) {
			return find(id).on;
		},
		get active() {
			return [...parts.values()].some((p) => p.on || p.t > 0);
		},
		get full() {
			return parts.size > 0 && [...parts.values()].every((p) => p.on);
		},
		toggle(id) {
			const p = find(id);
			aim(p, !p.on, 0);
		},
		all(on) {
			const order = [...parts.values()];
			if (!on) order.reverse();
			order.forEach((p, i) =>
				aim(p, !!on, i * Math.min(0.085, 0.45 / order.length)),
			);
		},
		update(dt) {
			if (!Number.isFinite(dt) || dt < 0)
				throw RangeError("Invalid frame time");
			for (const p of parts.values()) {
				const end = Number(p.on);
				if (p.t === end) continue;
				p.time += dt;
				const u = T.MathUtils.clamp(p.time / 0.62, 0, 1);
				p.t =
					u === 1 ? end : T.MathUtils.lerp(p.from, end, u * u * (3 - 2 * u));
				p.mount.position.copy(p.offset).multiplyScalar(p.t);
			}
		},
	};
}

export function fitHubs(drive, depth, metal, trim) {
	drive.wheels.forEach((wheel, i) => {
		const b = drive.bores[i];
		function ring(radius, length, z, material, segments = 48) {
			const o = new T.Mesh(
				new T.CylinderGeometry(radius, radius, length, segments),
				material,
			);
			o.rotation.x = Math.PI / 2;
			o.position.z = z;
			o.castShadow = o.receiveShadow = true;
			wheel.add(o);
		}
		ring(b * 0.96, depth + 1.8 * b, -0.39 * b, metal);
		ring(1.48 * b, 0.44 * b, depth / 2 + 0.21 * b, trim);
		ring(1.24 * b, 0.27 * b, depth / 2 + 0.54 * b, metal);
		const cap = socketBolt(0.81 * b, trim);
		cap.position.z = depth / 2 + 0.67 * b;
		wheel.add(cap);
	});
}

// Beveled spur wheels with a shared module and clearance at the tooth roots.
export function gearPair({ teeth, pitch, depth, material }) {
	if (
		teeth?.length !== 2 ||
		!teeth.every((n) => Number.isInteger(n) && n >= 10) ||
		!(pitch > 0 && depth > 0)
	)
		throw RangeError("Invalid gear dimensions");
	const group = new T.Group();
	const radii = teeth.map((n) => (n * pitch) / 2);
	const bores = radii.map((r) => r * 0.23);
	const wheels = teeth.map((n, i) => {
		const outline = new T.Shape(),
			r = radii[i];
		const step = (2 * Math.PI) / n;
		// Sample the two involute flanks from the base circle to the tip.
		const pressure = Math.PI / 9,
			root = r - 1.25 * pitch,
			top = r + 0.94 * pitch;
		const base = r * Math.cos(pressure),
			start = Math.max(base, root);
		const flank = (d) => {
			const alpha = Math.acos(Math.min(1, base / d));
			return (
				step * 0.23 + Math.tan(pressure) - pressure - (Math.tan(alpha) - alpha)
			);
		};
		for (let j = 0; j < n; j++) {
			const vertex = (angle, d, first = false) => {
				const a = j * step + angle;
				outline[first ? "moveTo" : "lineTo"](d * Math.cos(a), d * Math.sin(a));
			};
			vertex(-step / 2, root, j === 0);
			for (const sign of [-1, 1]) {
				if (sign < 0) vertex(-flank(start) - step * 0.045, root);
				for (let k = 0; k <= 5; k++) {
					const d = start + ((top - start) * (sign < 0 ? k : 5 - k)) / 5;
					vertex(sign * flank(d), d);
				}
				if (sign > 0) vertex(flank(start) + step * 0.045, root);
			}
		}
		if (n >= 16) {
			for (let k = 0; k < 6; k++) {
				const a = (k * Math.PI) / 3,
					h = new T.Path();
				h.absarc(
					0.55 * r * Math.cos(a),
					0.55 * r * Math.sin(a),
					0.17 * r,
					0,
					Math.PI * 2,
					true,
				);
				outline.holes.push(h);
			}
		}
		outline.closePath();
		const hole = new T.Path();
		hole.absarc(0, 0, bores[i], 0, Math.PI * 2, true);
		outline.holes.push(hole);
		const bevel = Math.min(pitch * 0.035, depth * 0.1);
		const g = new T.ExtrudeGeometry(outline, {
			depth: depth - 2 * bevel,
			bevelSize: bevel,
			bevelThickness: bevel,
			bevelSegments: 2,
			curveSegments: 24,
		});
		g.translate(0, 0, bevel - depth / 2);
		const wheel = new T.Mesh(g, material);
		wheel.castShadow = wheel.receiveShadow = true;
		group.add(wheel);
		return wheel;
	});
	wheels[1].position.x = radii[0] + radii[1];
	function turn(angle) {
		wheels[0].rotation.z = angle;
		wheels[1].rotation.z =
			(teeth[1] % 2 ? 0 : Math.PI / teeth[1]) - (angle * teeth[0]) / teeth[1];
	}
	turn(0);
	return { group, wheels, bores, turn };
}
