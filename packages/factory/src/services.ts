import type { Run } from "../../core/src";
import {
	group,
	workshop,
	navy,
	blue,
	jade,
	steel,
	brass,
	pair,
	red,
} from "./workshop";

// Each additional service has a supported transfer bay. The tracks carry
// child parcels only during recorded intervals. Unknown edges are dashed.
export function serviceBays(w: ReturnType<typeof workshop>, names: string[]) {
	const { root, box, plate, cyl, gear, base, belt, motions } = w;
	const positions = new Map<string, [number, number]>();
	if (!names.length) return positions;
	const rows = Math.ceil(names.length / 3);
	box(root, 0xc0b9aa, 0, -0.23, -5.5 - rows * 3, 18.12, 0.31, rows * 6, 0.09);
	for (let x = -8.5; x <= 8.5; x++)
		for (let z = 0; z < rows * 6; z++)
			box(root, 0xf6efdf, x, -0.056, -6 - z, 0.985, 0.11, 0.985, 0.013);
	for (let row = 0; row < rows; row++) {
		const z = -8.5 - row * 6;
		belt(root, 0, z, 16);
		const join = group(root, 7.8, 0, z + 3);
		belt(join, 0, 0, 4.6, Math.PI / 2);
		for (const k of pair) {
			cyl(join, blue, 0, 0.84, k * 3, 0.68, 0.22);
			cyl(join, jade, 0, 1.02, k * 3, 0.65, 0.1);
		}
	}
	belt(root, 7.8, -3.77, 2.16, Math.PI / 2);
	belt(root, 6.98, -1.35, 1.38);
	cyl(root, blue, 7.8, 0.84, -1.35, 0.68, 0.22);
	cyl(root, jade, 7.8, 1.02, -1.35, 0.65, 0.1);
	belt(root, 7.8, -2.35, 0.68, Math.PI / 2);
	names.forEach((name, i) => {
		const x = ((i % 3) - 1) * 5.3,
			z = -8.5 - Math.floor(i / 3) * 6;
		positions.set(name, [x, z]);
		const bay = group(root, x, 0, z);
		bay.userData.role = "@" + name;
		base(bay, 3.85, 3.4, "S" + (i + 1) + "   /   TRANSFER");
		for (const j of pair) {
			box(bay, navy, j * 1.36, 1.83, -1.08, 0.36, 2.58, 0.48);
			box(bay, blue, j * 1.36, 2.97, -0.1, 0.41, 0.34, 2.22);
			cyl(bay, steel, j * 1.36, 1.89, 0.94, 0.105, 2.7);
			for (const y of [0.73, 2.68])
				cyl(bay, brass, j * 1.36, y, 0.94, 0.17, 0.15);
		}
		box(bay, navy, 0, 3.06, 0, 3.31, 0.53, 2.3, 0.09);
		box(bay, jade, 0, 3.39, 0, 3.44, 0.16, 2.35, 0.05);
		plate(bay, name.toUpperCase(), 0, 3.05, 1.158, 2.7, 0.41);
		const rotor = gear(bay, 0, 2.34, -0.6, 0.693, 22);
		box(bay, navy, 0, 2.4, -1.07, 2.9, 0.85, 0.5);
		cyl(bay, steel, 0, 2.34, -0.82, 0.21, 0.44, "z");
		const pkg = group(bay);
		w.parcel(pkg);
		const fault = group(bay, 1.2, 3.43, 0);
		cyl(fault, steel, 0, 0.44, 0, 0.048, 0.91);
		box(fault, red, -0.31, 0.69, 0, 0.65, 0.43, 0.05);
		const gap = group(bay);
		for (let n = 0; n < 7; n++)
			box(gap, brass, -1.33 + n * 0.44, 0.58, 1.37, 0.25, 0.06, 0.1);
		plate(gap, "? PARENT", 0, 0.74, 1.51, 1.31, 0.33);
		motions.push((p, r?: Run) => {
			const t = (r?.duration ?? 0) * p;
			const active = r?.ops.find(
				(o) => o.service === name && o.a <= t && o.b > t,
			);
			fault.visible = !!r?.ops.some(
				(o) => o.service === name && o.status === "ERROR" && t >= o.a,
			);
			gap.visible = !!r?.ops.some((o) => o.service === name && o.missing);
			pkg.visible = !!active;
			const u = active ? (t - active.a) / (active.b - active.a) : 0;
			pkg.position.set(-1.96 + 3.92 * u, 1.077, 0);
			rotor.rotation.z = 2 * Math.PI * u;
		});
	});
	return positions;
}
