import * as T from "three";
import { profile } from "./spatial.mjs";
// Adult head in metres. Pivot at the top of the neck, gaze toward +Z.
export function portrait({
	skin,
	hair,
	iris = "#4c3828",
	crop = true,
	curls = 0,
	width = 1,
}) {
	const head = new T.Group();
	head.scale.x = width;
	const tone = (color, roughness = 0.7) =>
		new T.MeshStandardMaterial({ color, roughness });
	const blend = (other, t) =>
		tone(new T.Color(skin).lerp(new T.Color(other), t));
	const flesh = tone(skin),
		lip = blend("#892e29", 0.36),
		shade = blend("#3e1512", 0.37),
		brow = tone(hair),
		white = tone("#e5dbcf"),
		eye = tone(iris, 0.3),
		black = tone("#191219"),
		glint = new T.MeshBasicMaterial({ color: "#fff9ec" });
	const sphere = new T.SphereGeometry(1, 18, 14);
	function add(geometry, material, x = 0, y = 0, z = 0) {
		const o = new T.Mesh(geometry, material);
		o.position.set(x, y, z);
		o.castShadow = true;
		head.add(o);
		return o;
	}
	function dot(m, x, y, z, w, h, d) {
		const o = add(sphere, m, x, y, z);
		o.scale.set(w, h, d);
		return o;
	}
	function line(m, r, points) {
		const curve = new T.CatmullRomCurve3(
			points.map((p) => new T.Vector3(...p)),
		);
		return add(new T.TubeGeometry(curve, 10, r, 7, false), m);
	}
	const skull = profile(
		[
			[-0.041, 0.021, 0.025, 0, 0.055],
			[-0.033, 0.038, 0.044, 0, 0.039],
			[-0.012, 0.058, 0.069, 0, 0.013],
			[0.014, 0.068, 0.083, 0, 0.001],
			[0.043, 0.076, 0.091, 0, -0.006],
			[0.061, 0.079, 0.096, 0, -0.011],
			[0.078, 0.079, 0.099, 0, -0.016],
			[0.094, 0.078, 0.103, 0, -0.014],
			[0.118, 0.08, 0.102, 0, -0.015],
			[0.144, 0.078, 0.097, 0, -0.016],
			[0.163, 0.064, 0.08, 0, -0.016],
			[0.179, 0.044, 0.056, 0, -0.016],
			[0.185, 0.012, 0.018, 0, -0.016],
		],
		64,
	);
	const pos = skull.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const x = Math.abs(pos.getX(i)),
			y = pos.getY(i),
			z = pos.getZ(i);
		if (z < 0.02) continue;
		const relief = (u, v, a, b) =>
			Math.exp(-(((x - u) / a) ** 2 + ((y - v) / b) ** 2));
		pos.setZ(
			i,
			z +
				0.008 * relief(0.043, 0.05, 0.021, 0.021) -
				0.004 * relief(0.032, 0.078, 0.018, 0.012) +
				0.004 * relief(0.016, 0.018, 0.025, 0.016),
		);
	}
	skull.computeVertexNormals();
	add(skull, flesh);
	add(
		profile([
			[0.03, 0.008, 0.009, 0, 0.09],
			[0.037, 0.014, 0.015, 0, 0.092],
			[0.046, 0.011, 0.016, 0, 0.093],
			[0.074, 0.007, 0.011, 0, 0.085],
			[0.096, 0.009, 0.009, 0, 0.08],
		]),
		flesh,
	);
	for (const s of [-1, 1]) {
		dot(flesh, s * 0.01, 0.038, 0.095, 0.009, 0.006, 0.008);
		dot(shade, s * 0.009, 0.034, 0.101, 0.004, 0.0019, 0.002);
		dot(flesh, s * 0.077, 0.049, -0.01, 0.013, 0.028, 0.016).rotation.x = -0.17;
		dot(shade, s * 0.086, 0.05, -0.004, 0.004, 0.018, 0.009);
		dot(flesh, s * 0.083, 0.042, 0.002, 0.005, 0.008, 0.007);
		const socket = dot(white, s * 0.032, 0.075, 0.073, 0.015, 0.0058, 0.005);
		socket.rotation.y = s * 0.44;
		dot(eye, s * 0.03, 0.074, 0.078, 0.0052, 0.0051, 0.002);
		dot(black, s * 0.03, 0.074, 0.079, 0.0028, 0.003, 0.0018);
		dot(glint, s * 0.03 - 0.001, 0.076, 0.081, 0.0011, 0.0011, 0.001);
		line(brow, 0.0013, [
			[s * 0.017, 0.075, 0.081],
			[s * 0.03, 0.08, 0.078],
			[s * 0.046, 0.076, 0.068],
		]);
		line(brow, 0.0031, [
			[s * 0.016, 0.093, 0.089],
			[s * 0.035, 0.096, 0.082],
			[s * 0.053, 0.091, 0.066],
		]);
	}
	line(lip, 0.0033, [
		[-0.022, 0.01, 0.082],
		[0, 0.008, 0.086],
		[0.022, 0.01, 0.082],
	]);
	const mouth = line(shade, 0.0014, [
		[-0.022, 0.011, 0.083],
		[0, 0.01, 0.089],
		[0.022, 0.011, 0.083],
	]);
	if (crop) {
		dot(brow, 0, 0.147, -0.022, 0.086, 0.057, 0.109);
		dot(brow, 0, 0.101, -0.059, 0.084, 0.088, 0.065);
		for (const s of [-1, 1])
			dot(brow, s * 0.074, 0.112, -0.014, 0.011, 0.045, 0.065);
		for (let i = 0; i < curls; i++) {
			const t = i * 2.399963,
				r = Math.sqrt((i + 0.5) / curls);
			dot(
				brow,
				0.081 * r * Math.cos(t),
				0.145 + 0.057 * Math.sqrt(1 - r * r),
				-0.02 + 0.103 * r * Math.sin(t),
				0.015,
				0.014,
				0.017,
			);
		}
	}
	return { head, mouth };
}
