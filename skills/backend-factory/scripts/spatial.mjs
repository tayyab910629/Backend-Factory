// Geometry tools for an authored scene. All dimensions and joint positions
// are supplied by the illustration in a single parent coordinate system.
import * as T from "three";
const up = new T.Vector3(0, 1, 0);
export function joint(start, end, pole, a, b) {
	if (!(a > 0 && b > 0)) throw RangeError("Lengths must be positive");
	const axis = end.clone().sub(start),
		distance = axis.length();
	if (distance < 1e-8) axis.copy(up);
	else axis.normalize();
	const bend = pole.clone().sub(start);
	bend.addScaledVector(axis, -bend.dot(axis));
	if (bend.lengthSq() < 1e-10) {
		bend.set(Math.abs(axis.x) < 0.8 ? 1 : 0, 0, Math.abs(axis.x) < 0.8 ? 0 : 1);
		bend.addScaledVector(axis, -bend.dot(axis));
	}
	const d = T.MathUtils.clamp(distance, Math.max(1e-8, Math.abs(a - b)), a + b);
	const x = (d * d + a * a - b * b) / (2 * d);
	const middle = start
		.clone()
		.addScaledVector(axis, x)
		.addScaledVector(bend.normalize(), Math.sqrt(Math.max(0, a * a - x * x)));
	const tip = start.clone().addScaledVector(axis, d);
	return { middle, tip, miss: tip.distanceTo(end) };
}
// Closed elliptical rings along Y. Smooth side normals and flat, separate caps.
export function profile(rings, segments = 32) {
	if (rings.length < 2 || segments < 3 || !Number.isInteger(segments))
		throw RangeError("Invalid profile");
	const positions = [],
		faces = [];
	for (const [i, [y, rx, rz = rx, cx = 0, cz = 0]] of rings.entries()) {
		if (!(rx > 0 && rz > 0) || (i && y <= rings[i - 1][0]))
			throw RangeError("Use positive radii and increasing heights");
		for (let j = 0; j < segments; j++) {
			const a = (j * Math.PI * 2) / segments;
			positions.push(cx + rx * Math.cos(a), y, cz + rz * Math.sin(a));
			if (!i) continue;
			const k = (i - 1) * segments + j,
				n = (i - 1) * segments + ((j + 1) % segments);
			faces.push(k, k + segments, n, n, k + segments, n + segments);
		}
	}
	for (const top of [false, true]) {
		const first = positions.length / 3,
			offset = top ? (rings.length - 1) * segments * 3 : 0;
		positions.push(...positions.slice(offset, offset + 3 * segments));
		for (let j = 1; j < segments - 1; j++)
			faces.push(first, first + j + Number(top), first + j + Number(!top));
	}
	const g = new T.BufferGeometry();
	g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	g.setIndex(faces);
	g.computeVertexNormals();
	return g;
}
// Respect native cylinder height as well as unit-height custom profiles.
export function span(
	mesh,
	start,
	end,
	length = mesh.geometry?.parameters?.height ?? 1,
) {
	if (!(length > 0)) throw RangeError("Segment height must be positive");
	const delta = end.clone().sub(start);
	mesh.position.lerpVectors(start, end, 0.5);
	mesh.scale.y = delta.length() / length;
	mesh.quaternion.setFromUnitVectors(up, delta.normalize());
	return mesh;
}
// Follow a path through the actual connection points at a uniform speed.
export function passage(points) {
	const curve = new T.CatmullRomCurve3(
		points.map((p) => p.clone()),
		false,
		"centripetal",
	);
	return (object, t) => {
		const u = T.MathUtils.clamp(t, 0, 1);
		object.position.copy(curve.getPointAt(u));
		object.quaternion.setFromUnitVectors(
			new T.Vector3(0, 0, 1),
			curve.getTangentAt(u),
		);
		return object;
	};
}

// Project real head and sole landmarks into the visible canvas for visual QA.
// Call after updating the camera and subject transforms.
export function inspectFraming(camera, canvas, crown, soles) {
	camera.updateMatrixWorld();
	const points = [crown, ...soles].map((v) => v.clone().project(camera));
	const height =
		(points[0].y - Math.min(...points.slice(1).map((p) => p.y))) / 2;
	const visible = points.every(
		(p) =>
			Math.abs(p.x) < 0.98 && Math.abs(p.y) < 0.98 && p.z >= -1 && p.z <= 1,
	);
	canvas.dataset.subjectFrame = JSON.stringify({ height, visible });
	return { height, visible };
}
