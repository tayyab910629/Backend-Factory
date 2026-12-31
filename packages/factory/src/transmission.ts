import { Shape, Path, ExtrudeGeometry } from "three";
const tau = 2 * Math.PI;
// Involute flank from a 20 degree pressure angle. The pitch radius, rather
// than the blank radius, sets both the centre distance and speed ratio.
export function spur(pitch: number, count: number, depth: number) {
	const shape = new Shape(),
		mod = (2 * pitch) / count,
		root = pitch - 1.2 * mod,
		tip = pitch + 0.93 * mod;
	const base = pitch * Math.cos(Math.PI / 9);
	const roll = (r: number) => {
		const u = Math.acos(Math.min(1, base / r));
		return Math.tan(u) - u;
	};
	const half = (r: number) =>
		Math.PI / (2 * count) + roll(pitch) - roll(r) - 0.055 / count;
	const xy = (r: number, a: number) =>
		[r * Math.cos(a), r * Math.sin(a)] as const;
	for (let i = 0; i < count; i++) {
		const a = (tau * i) / count;
		const start = xy(root, a - half(root) - 0.12 / count);
		if (!i) shape.moveTo(...start);
		else shape.lineTo(...start);
		for (let j = 0; j <= 5; j++) {
			const r = base + ((tip - base) * j) / 5;
			shape.lineTo(...xy(r, a - half(r)));
		}
		for (let j = 5; j >= 0; j--) {
			const r = base + ((tip - base) * j) / 5;
			shape.lineTo(...xy(r, a + half(r)));
		}
		shape.lineTo(...xy(root, a + half(root) + 0.12 / count));
	}
	shape.closePath();
	const holes = count >= 20 ? 6 : 5;
	for (let i = 0; i < holes; i++) {
		const a = ((i + 0.5) * tau) / holes,
			h = new Path();
		const min = 0.32 * pitch,
			max = root - 0.123 * pitch;
		const angle = (0.72 * Math.PI) / holes;
		const fillet = pitch * 0.061;
		const outer = angle - fillet / max,
			inner = angle - fillet / min;
		h.absarc(0, 0, max, a + outer, a - outer, true);
		h.quadraticCurveTo(...xy(max, a - angle), ...xy(max - fillet, a - angle));
		h.lineTo(...xy(min + fillet, a - angle));
		h.quadraticCurveTo(...xy(min, a - angle), ...xy(min, a - inner));
		h.absarc(0, 0, min, a - inner, a + inner, false);
		h.quadraticCurveTo(...xy(min, a + angle), ...xy(min + fillet, a + angle));
		h.lineTo(...xy(max - fillet, a + angle));
		h.quadraticCurveTo(...xy(max, a + angle), ...xy(max, a + outer));
		h.closePath();
		shape.holes.push(h);
	}
	const bore = new Path();
	bore.absarc(0, 0, pitch * 0.13, 0, tau, true);
	shape.holes.push(bore);
	return new ExtrudeGeometry(shape, {
		depth,
		bevelEnabled: true,
		bevelSegments: 2,
		bevelSize: 0.0045,
		bevelThickness: 0.006,
		curveSegments: 12,
	}).translate(0, 0, -depth / 2);
}
export const drivePitch = 1.24 / 37;
export function stroke(p: number) {
	const t = Math.min(1, Math.max(0, (p - 0.09) / 0.32));
	const angle = 2 * Math.PI * t * t * (3 - 2 * t);
	const x = -Math.sin(angle) * 0.34,
		y = 3.63 + 0.34 * Math.cos(angle);
	return {
		angle,
		pinion: (Math.PI - 24 * angle) / 13,
		x,
		y,
		tilt: -Math.asin(x / 1.32),
		height: y - Math.sqrt(1.32 ** 2 - x * x),
	};
}
export const smooth = (x: number) => {
	const u = Math.min(1, Math.max(0, x));
	return u * u * (3 - 2 * u);
};

// The press and cache have a dwell. Every transfer table stops the parcel
// before rotating it. Timing here is presentation time, never a measured span.
// Calibration path retained for mechanical rig tests.
export function travel(p: number, store: boolean, hit: boolean) {
	return track({ phase: p, hasLane: store, dwell: hit });
}
export function track({
	phase: p,
	hasLane: store,
	dwell: hit,
}: {
	phase: number;
	hasLane: boolean;
	dwell: boolean;
}) {
	const stroke = (start: number, end: number) =>
		smooth((p - start) / (end - start));
	const advance =
		0.6 * stroke(0, 0.045) +
		3.95 * stroke(0.045, 0.195) +
		4.15 * stroke(0.305, 0.467);
	const east = store
		? 2.08 * stroke(0.467, 0.562) +
			2.78 * stroke(0.673, 0.755) +
			2.48 * stroke(0.874, 1)
		: 7.34 * stroke(hit ? 0.64 : 0.467, 1);
	const north = store ? 2.9 * stroke(0.588, 0.649) : 0;
	const south = store ? 2.9 * stroke(0.782, 0.845) : 0;
	const turns = store
		? stroke(0.562, 0.588) -
			stroke(0.649, 0.673) -
			stroke(0.755, 0.782) +
			stroke(0.845, 0.874)
		: 0;
	return {
		x: -8 + advance + east,
		z: 1.55 - north + south,
		heading: (turns * Math.PI) / 2,
		main: advance + east,
		north,
		south,
	};
}
