import * as T from "three";
export {
	contactPatch,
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
	const env = pm.fromScene(room, 0.045);
	room.dispose();
	pm.dispose();
	scene.environment = env.texture;
	scene.environmentIntensity = 0.54;
	renderer.toneMapping = T.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFSoftShadowMap;
	const rig = new T.Group();
	scene.add(rig);
	function light(color, power, x, y, z) {
		const l = new T.DirectionalLight(color, power);
		l.target.position.copy(center);
		l.position.set(x, y, z).multiplyScalar(radius).add(center);
		rig.add(l, l.target);
		return l;
	}
	const key = light(0xffefda, 2.35, -1.6, 2.6, 1.8);
	light(0xc7e6ff, 1.65, 1.5, 1.4, -2);
	key.castShadow = true;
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
