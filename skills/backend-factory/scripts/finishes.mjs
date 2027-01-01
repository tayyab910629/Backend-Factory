import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Soft local occlusion for broad mounting surfaces, independent of the key light.
export function contactPatch(width, depth, opacity = 0.54) {
	const n = 96,
		bytes = new Uint8Array(n * n * 4);
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const d = Math.hypot((2 * (x + 0.5)) / n - 1, (2 * (y + 0.5)) / n - 1);
			bytes[4 * (y * n + x) + 3] = Math.round(
				255 * Math.max(0, 1 - d * d) ** 3,
			);
		}
	const map = new T.DataTexture(bytes, n, n);
	map.magFilter = T.LinearFilter;
	map.needsUpdate = true;
	const patch = new T.Mesh(
		new T.PlaneGeometry(width, depth),
		new T.MeshBasicMaterial({
			map,
			transparent: true,
			opacity,
			depthWrite: false,
			toneMapped: false,
		}),
	);
	patch.rotation.x = -Math.PI / 2;
	return patch;
}

// Transparent studio sweep. Match a softly feathered contact area to the
// support footprint, leaving the page or environment visible beyond it.
export function studioFloor(
	width,
	depth,
	{ shadow = 0.18, contact = 0.41 } = {},
) {
	if (![width, depth].every((v) => Number.isFinite(v) && v > 0))
		throw RangeError("Invalid footprint");
	const group = new T.Group(),
		scale = Math.max(width, depth);
	// Broad penumbra opposite the key. Keep the sharp dynamic shadow map
	// on the machinery itself, away from this seamless display surface.
	const penumbra = contactPatch(width * 2.55, depth * 3.3, shadow);
	penumbra.position.set(width * 0.08, 0, -depth * 0.14);
	group.add(penumbra);
	const n = 128,
		data = new Uint8Array(n * n * 4);
	for (let y = 0; y < n; y++)
		for (let x = 0; x < n; x++) {
			const u = Math.abs((x + 0.5) / n - 0.5) * 3;
			const v = Math.abs((y + 0.5) / n - 0.5) * 3;
			const d = Math.hypot(Math.max(0, u - 0.34), Math.max(0, v - 0.28));
			data[4 * (x + n * y) + 3] = Math.round(
				255 *
					(0.56 * Math.exp(-16 * d * d) +
						0.44 * Math.exp(-2.9 * (u * u + v * v))),
			);
		}
	const map = new T.DataTexture(data, n, n);
	map.minFilter = map.magFilter = T.LinearFilter;
	map.needsUpdate = true;
	const shade = new T.Mesh(
		new T.PlaneGeometry(width * 3, depth * 3),
		new T.MeshBasicMaterial({
			map,
			opacity: contact,
			transparent: true,
			depthWrite: false,
			toneMapped: false,
		}),
	);
	shade.rotation.x = -Math.PI / 2;
	shade.position.y = scale * 0.0001;
	group.add(shade);
	return group;
}

// A two-piece casting, with a perimeter gasket, vents, rails and recessed fasteners.
// Center at origin, removable front facing +Z. Dimensions include the raised rim.
export function casting(w, h, d, m, { vents = 0 } = {}) {
	const g = new T.Group(),
		s = Math.min(w, h, d),
		b = s * 0.085;
	function slab(x, y, z, width, height, depth, r, material) {
		const o = new T.Mesh(
			new RoundedBoxGeometry(width, height, depth, 3, r),
			material,
		);
		o.position.set(x, y, z);
		o.castShadow = o.receiveShadow = true;
		g.add(o);
	}
	slab(0, 0, -0.08 * s, w, h, d - 0.16 * s, b, m.paint);
	slab(0, 0, d / 2 - 0.15 * s, w - b, h - b, 0.05 * s, 0.02 * s, m.rubber);
	slab(
		0,
		0,
		d / 2 - 0.085 * s,
		w - 0.45 * b,
		h - 0.45 * b,
		0.09 * s,
		0.035 * s,
		m.steel,
	);
	slab(
		0,
		0,
		d / 2 - 0.04 * s,
		w - 1.6 * b,
		h - 1.6 * b,
		0.055 * s,
		0.025 * s,
		m.paint,
	);
	for (const x of [-1, 1])
		for (const y of [-1, 1]) {
			const center = new T.Vector3(
				x * (w / 2 - 1.65 * b),
				y * (h / 2 - 1.65 * b),
				d / 2,
			);
			for (const [radius, z, mat, segments] of [
				[0.62, -0.012, m.graphite, 24],
				[0.49, -0.004, m.steel, 24],
				[0.24, 0.002, m.rubber, 6],
			]) {
				const disk = new T.Mesh(
					new T.CylinderGeometry(radius * b, radius * b, 0.018 * s, segments),
					mat,
				);
				disk.rotation.x = Math.PI / 2;
				disk.position.copy(center);
				disk.position.z += z * s;
				g.add(disk);
			}
		}
	if (vents > 0) {
		const gap = (0.62 * h) / vents;
		for (let i = 0; i < vents; i++) {
			const y = (i - (vents - 1) / 2) * gap;
			slab(
				0,
				y,
				d / 2 - 0.01 * s,
				w * 0.63,
				gap * 0.56,
				0.025 * s,
				0.01 * s,
				m.rubber,
			);
			slab(
				0,
				y + gap * 0.24,
				d / 2,
				w * 0.64,
				gap * 0.18,
				0.04 * s,
				0.016 * s,
				m.graphite,
			);
		}
	}
	return g;
}

// Turned rim with diamond-like, alternating diagonal milling marks. Axis +Z.
export function milledDrum(r, depth, m, count = 64) {
	const group = new T.Group();
	for (const [radius, width, z, mat] of [
		[r * 0.97, depth, 0, m.graphite],
		[r * 0.92, depth * 0.08, depth * 0.5, m.steel],
		[r * 0.82, depth * 0.08, depth * 0.55, m.paint],
		[r * 0.26, depth * 0.23, depth * 0.58, m.brass],
	]) {
		const disk = new T.Mesh(
			new T.CylinderGeometry(radius, radius, width, 64),
			mat,
		);
		disk.rotation.x = Math.PI / 2;
		disk.position.z = z;
		disk.castShadow = disk.receiveShadow = true;
		group.add(disk);
	}
	const ridge = new T.InstancedMesh(
		new T.BoxGeometry(r * 0.035, (r * 2.4) / count, depth * 0.84),
		m.steel,
		count * 2,
	);
	const tmp = new T.Object3D();
	for (let i = 0; i < count * 2; i++) {
		const a = (Math.floor(i / 2) * Math.PI * 2) / count;
		tmp.position.set(0.98 * r * Math.cos(a), 0.98 * r * Math.sin(a), 0);
		tmp.rotation.set(
			(i % 2 ? 1 : -1) * Math.atan2((r * 3) / count, depth),
			0,
			a,
			"ZYX",
		);
		tmp.updateMatrix();
		ridge.setMatrixAt(i, tmp.matrix);
	}
	group.add(ridge);
	return group;
}

// Tileable, deterministic microfinish. Green carries roughness, red carries height.
function surface(brushed) {
	const n = 256,
		bytes = new Uint8Array(n * n * 4);
	let seed = 89;
	function noise() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296 - 0.5;
	}
	for (let y = 0; y < n; y++) {
		const line = noise();
		for (let x = 0; x < n; x++) {
			const k = 4 * (x + y * n);
			const grain = brushed ? line * 0.75 + noise() * 0.25 : noise();
			bytes.set([128 + grain * 110, 213 + grain * 80, 255, 255], k);
		}
	}
	const map = new T.DataTexture(bytes, n, n);
	map.wrapS = map.wrapT = T.RepeatWrapping;
	map.magFilter = T.LinearFilter;
	map.minFilter = T.LinearMipmapLinearFilter;
	map.generateMipmaps = true;
	map.anisotropy = 4;
	map.needsUpdate = true;
	return map;
}

export function finishes({ paint, accent, unit = 1 }) {
	const brush = surface(true),
		powder = surface(false);
	function alloy(color, roughness, anisotropy = 0.26) {
		return new T.MeshPhysicalMaterial({
			color,
			metalness: 0.94,
			roughness,
			roughnessMap: brush,
			bumpMap: brush,
			bumpScale: unit * 0.00085,
			anisotropy,
		});
	}
	function enamel(color) {
		return new T.MeshPhysicalMaterial({
			color,
			metalness: 0.19,
			roughness: 0.43,
			clearcoat: 0.34,
			clearcoatRoughness: 0.34,
			roughnessMap: powder,
			bumpMap: powder,
			bumpScale: unit * 0.00045,
		});
	}
	return {
		paint: enamel(paint),
		accent: enamel(accent),
		steel: alloy(0xb6c0ca, 0.31),
		polished: alloy(0xe1e6ec, 0.19, 0.12),
		blued: alloy(0x596979, 0.39, 0.18),
		cast: new T.MeshStandardMaterial({
			color: 0x8e989f,
			metalness: 0.78,
			roughness: 0.64,
			roughnessMap: powder,
			bumpMap: powder,
			bumpScale: unit * 0.0012,
		}),
		brass: alloy(0xf2ba6d, 0.34),
		graphite: alloy(0x475260, 0.49),
		rubber: new T.MeshStandardMaterial({ color: 0x171b20, roughness: 0.78 }),
	};
}

// A flanged guide with captive sliding shaft. Mount local origin at the fixed foot.
export function sprungGuide({ radius: r, length: h, travel, materials: m }) {
	if (!(r > 0 && travel > 0 && h - travel > 4 * r))
		throw RangeError("Insufficient guide clearance");
	const group = new T.Group(),
		carriage = new T.Group();
	group.add(carriage);
	function ring(parent, y, radius, height, mat) {
		const o = new T.Mesh(
			new T.CylinderGeometry(radius, radius, height, 40),
			mat,
		);
		o.position.y = y;
		o.castShadow = o.receiveShadow = true;
		parent.add(o);
	}
	ring(group, 0.22 * r, 1.5 * r, 0.44 * r, m.graphite);
	ring(group, 0.56 * r, 1.26 * r, 0.24 * r, m.brass);
	ring(group, 0.75 * r, 1.12 * r, 0.14 * r, m.steel);
	ring(group, (h - travel) / 2, 0.68 * r, h - travel, m.steel);
	ring(carriage, -travel / 2, 0.48 * r, travel + 0.5 * r, m.steel);
	ring(carriage, 0, 1.32 * r, 0.5 * r, m.graphite);
	ring(carriage, 0.32 * r, 1.16 * r, 0.14 * r, m.brass);
	ring(carriage, 0.48 * r, 0.94 * r, 0.18 * r, m.steel);
	const turns = Math.min(12, Math.floor((h - travel - 1.2 * r) / (0.32 * r)));
	const helix = new T.Curve();
	helix.getPoint = (t, v = new T.Vector3()) =>
		v.set(
			r * Math.cos(t * turns * 2 * Math.PI),
			t * (h - 1.07 * r),
			r * Math.sin(t * turns * 2 * Math.PI),
		);
	const coil = new T.Mesh(
		new T.TubeGeometry(helix, turns * 28, r * 0.114, 10),
		m.steel,
	);
	coil.position.y = 0.82 * r;
	coil.castShadow = true;
	group.add(coil);
	function compress(t) {
		carriage.position.y = h - travel * T.MathUtils.clamp(t, 0, 1);
		coil.scale.y = (carriage.position.y - 1.07 * r) / (h - 1.07 * r);
	}
	compress(0);
	return { group, carriage, coil, compress };
}

// Bent rigid line through mounting points. End fittings follow the local tangent.
export function hardLine(points, r, metal, fitting) {
	const curve = new T.CatmullRomCurve3(points);
	const group = new T.Group();
	const tube = new T.Mesh(
		new T.TubeGeometry(curve, Math.max(32, points.length * 10), r, 16),
		metal,
	);
	tube.castShadow = true;
	group.add(tube);
	for (const t of [0, 1]) {
		const ferrule = new T.Group();
		ferrule.position.copy(curve.getPoint(t));
		ferrule.quaternion.setFromUnitVectors(
			new T.Vector3(0, 1, 0),
			curve.getTangent(t).multiplyScalar(t ? -1 : 1),
		);
		for (const [offset, width, height, segments] of [
			[0.42, 2, 0.84, 32],
			[1.45, 1.78, 1.22, 6],
			[2.44, 1.33, 0.76, 32],
		]) {
			const o = new T.Mesh(
				new T.CylinderGeometry(width * r, width * r, height * r, segments),
				fitting,
			);
			o.position.y = r * offset;
			o.castShadow = true;
			ferrule.add(o);
		}
		group.add(ferrule);
	}
	return group;
}
