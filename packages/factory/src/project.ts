import { line } from "./journey";
import type { Project } from "../../core/src/map";
import { failed, frame, type Frame } from "../../core/src/playback";
import type { Run } from "../../core/src";
import {
	workshop,
	group,
	pair,
	jade,
	navy,
	blue,
	ink,
	steel,
	brass,
	red,
	mint,
} from "./workshop";
import { smooth } from "./transmission";

export function layout(map: Project) {
	const count = map.nodes.length;
	const cols = map.guided
		? count
		: Math.min(4, Math.ceil(Math.sqrt(count * 1.55)), count);
	const rows = Math.ceil(count / cols);
	const points = map.nodes.map((_, i) => {
		const row = Math.floor(i / cols),
			n = Math.min(cols, count - row * cols);
		return {
			x: ((i % cols) - (n - 1) / 2) * 5.55 * (row % 2 ? -1 : 1),
			z: (row - (rows - 1) / 2) * 6.1,
		};
	});
	return { points, width: cols * 6, depth: rows * 6 + 1 };
}
export function plant(map: Project) {
	if (map.guided) return line(map);
	const { points, width, depth } = layout(map),
		w = workshop();
	const { root, box, base, cyl, ring, gear, plate, beacon } = w;
	w.floor(width, depth);
	w.shade(root, width * 1.06, depth * 1.07, -0.39);
	const parcel = group(root);
	w.parcel(parcel);
	parcel.userData.role = "follow";
	const loads = points.map((_, i) => {
		if (!i) return parcel;
		const part = group(root);
		w.parcel(part);
		return part;
	});
	const parts = map.nodes.map((node, i) => {
		const { x, z } = points[i],
			g = group(root, x, 0, z);
		const label =
			String(i + 1).padStart(2, "0") +
			"  /  " +
			node.name.slice(-20).toUpperCase();
		g.userData.role = "#" + i;
		const start = w.motions.length;
		w.belt(g, 0, 0, 4.36);
		let animate = (u: number) => {
			void u;
		};
		if (node.kind === "api") w.press(g, label);
		else if (node.kind === "cache") w.carousel(group(g, 0, 0, 0.56), label);
		else {
			base(g, 3.84, 3.85, label);
			const store = node.kind === "store",
				out = node.kind === "external",
				queue = node.kind === "queue";
			const variant =
				node.name.split("").reduce((h, c) => h + c.charCodeAt(0), 0) % 3;
			const paint = store
				? blue
				: out
					? 0xd35f34
					: queue
						? brass
						: [jade, 0x377b92, 0x257268][variant];
			for (const j of pair) {
				const x = j * 1.38;
				for (const h of [0.9, 2.72]) {
					cyl(g, blue, x, h, 0.91, 0.133, 0.159);
					cyl(g, steel, x, h + 0.093, 0.91, 0.149, 0.037);
				}
				box(g, blue, x, 2.13, -0.76, 0.23, 1.62, 0.28);
				for (let k = 0; k < 7; k++)
					box(g, steel, x, 1.54 + k * 0.19, -0.609, 0.176, 0.046, 0.051);
			}
			for (const j of pair) {
				const a = j * 1.38;
				box(g, navy, a, 2.15, -0.91, 0.34, 3.23, 0.48);
				box(g, blue, a, 3.35, 0, 0.31, 0.44, 2.43);
				cyl(g, steel, a, 1.91, 0.91, 0.088, 2.83);
				for (const y of [0.68, 3.04]) {
					cyl(g, navy, a, y, 0.91, 0.196, 0.23);
					cyl(g, brass, a, y + 0.127, 0.91, 0.189, 0.049);
				}
				w.pipe(
					g,
					brass,
					0.051,
					[a, 0.85, -1],
					[j * 1.72, 1.22, -1],
					[j * 1.72, 3.67, -1],
					[a, 3.81, -0.88],
				);
				for (const y of [1.54, 2.65])
					box(g, blue, j * 1.55, y, -1, 0.49, 0.084, 0.167);
			}
			box(g, ink, 0, 3.62, 0, 3.34, 0.58, 2.38, 0.088);
			box(g, paint, 0, 3.95, 0, 3.46, 0.16, 2.47, 0.064);
			plate(
				g,
				(node.kind === "module"
					? node.name.split("/").pop()!.slice(-13)
					: node.kind
				).toUpperCase(),
				0.39,
				3.64,
				1.199,
				1.53,
				0.303,
			);
			for (const j of pair)
				for (const k of pair)
					w.fitting(g, 1.54 * j, 3.62 + 0.155 * k, 1.19, 0.055);
			beacon(g, 1.34, 4.01, -0.77);
			if (variant === 0 || store) {
				for (let k = 0; k < 9; k++)
					box(g, steel, 0.01 + 0.124 * k, 4.052, 0, 0.046, 0.068, 1.73);
			} else if (variant === 1) {
				for (const j of pair) {
					const x = 0.489 + j * 0.339;
					cyl(g, ink, x, 4.167, 0, 0.279, 0.279);
					cyl(g, brass, x, 4.314, 0, 0.299, 0.063);
					cyl(g, steel, x, 4.383, 0, 0.179, 0.107, "y", 6);
					w.pipe(
						g,
						brass,
						0.037,
						[x, 4.198, 0.23],
						[x, 4.209, 0.658],
						[x, 4.139, 0.771],
						[x, 4.014, 0.771],
					);
				}
			} else {
				for (let j = -1; j <= 1; j++) {
					const z = j * 0.49;
					cyl(g, blue, 0.365, 4.177, z, 0.186, 1.267, "x");
					for (const k of pair) {
						cyl(g, brass, 0.365 + 0.576 * k, 4.177, z, 0.207, 0.059, "x");
						cyl(g, steel, 0.365 + 0.669 * k, 4.177, z, 0.09, 0.092, "x", 6);
					}
				}
			}
			if (store || queue) {
				const lift = group(g);
				for (let j = 0; j < 3; j++) {
					const y = 2.11 + j * 0.362;
					cyl(lift, paint, 0, y, 0, 0.885, 0.33, "y", 56);
					cyl(lift, steel, 0, y + 0.148, 0, 0.906, 0.048, "y", 56);
					for (let k = -2; k <= 2; k++)
						box(
							lift,
							k === -2 ? mint : ink,
							k * 0.122,
							y,
							0.881,
							0.067,
							0.103,
							0.042,
						);
				}
				cyl(lift, steel, 0, 3.045, 0, 0.168, 0.844);
				for (const j of pair) cyl(g, steel, j * 1.078, 2.46, 0, 0.05, 1.73);
				box(lift, brass, 0, 1.897, 0, 2.37, 0.098, 1.51);
				animate = (u) => {
					lift.position.y = -0.22 * Math.sin(u * Math.PI) ** 2;
				};
			} else {
				const spindle = group(g, 0, 2.45, 0);
				for (const j of pair) {
					cyl(g, steel, j * 0.98, 2.4, -0.99, 0.072, 1.96);
					box(g, blue, j * 0.98, 2.43, -0.89, 0.255, 0.397, 0.427);
				}
				cyl(g, navy, 0, 2.45, -0.775, 0.565, 0.55, "z");
				cyl(g, steel, 0, 2.45, -0.4, 0.159, 0.582, "z");
				cyl(spindle, paint, 0, 0, -0.2, 0.67, 0.411, "z", 48);
				for (let k = 0; k < 12; k++) {
					const a = (k * Math.PI) / 6;
					box(
						spindle,
						brass,
						0.628 * Math.cos(a),
						0.628 * Math.sin(a),
						-0.175,
						0.132,
						0.078,
						0.443,
					).rotation.z = a;
				}
				gear(spindle, 0, 0, 0.084, 0.516, 19);
				animate = (u) => {
					spindle.rotation.z = -u * Math.PI * 2;
				};
			}
			const wheel = gear(g, -0.928, 3.596, 1.38, 0.461, 17);
			cyl(g, steel, -0.928, 3.596, 1.234, 0.153, 0.216, "z");
			const motor = group(g, -0.91, 4.315, 0);
			box(motor, navy, 0, -0.236, 0, 0.758, 0.134, 1.734);
			cyl(motor, blue, 0, 0, 0, 0.301, 1.76, "z");
			for (let k = 0; k < 12; k++) {
				const a = (k * Math.PI) / 6;
				box(
					motor,
					steel,
					0.307 * Math.sin(a),
					0.307 * Math.cos(a),
					0,
					0.042,
					0.067,
					1.57,
				).rotation.z = -a;
			}
			cyl(motor, ink, 0, 0, 0.886, 0.348, 0.118, "z");
			cyl(motor, steel, 0, 0, 1.14, 0.083, 0.423, "z");
			const pin = gear(g, -0.928, 4.301, 1.38, 0.244, 9);
			const act = animate;
			animate = (u) => {
				act(u);
				wheel.rotation.z = 2 * Math.PI * u;
				pin.rotation.z = (-wheel.rotation.z * 17) / 9;
			};
		}
		const lamp = cyl(g, mint, 0, 0.602, 1.474, 0.091, 0.123);
		lamp.material = lamp.material.clone();
		lamp.material.emissive.setHex(mint);
		const motions = w.motions.splice(start);
		const fault = group(g, 1.22, 4.01, 0.4);
		cyl(fault, steel, 0, 0.45, 0, 0.047, 0.92);
		box(fault, red, -0.36, 0.69, 0, 0.72, 0.46, 0.074);
		plate(fault, "!", -0.36, 0.69, 0.04, 0.4, 0.39, "#b6271b");
		return (
			u: number,
			active: boolean,
			failed: boolean,
			run?: Run,
			f?: Frame,
		) => {
			fault.visible = failed;
			lamp.material.emissiveIntensity = active ? 2 : 0;
			lamp.material.color.setHex(failed ? red : active ? mint : ink);
			lamp.material.emissive.setHex(failed ? red : mint);
			for (const fn of motions)
				fn(node.kind === "cache" ? 0.26 + u * 0.42 : u, run, f);
			animate(smooth(u));
		};
	});
	// One conduit per dependency. Cross-row pipes run in the side channels.
	const circuits = map.nodes.flatMap((n, i) =>
		n.links.map((j) => {
			const a = points[i],
				b = points[j],
				s = Math.sign(b.x - a.x) || 1;
			const h = 0.21 + (i % 3) * 0.079;
			const route = [
				[a.x, 0.21, a.z - 1.1],
				[a.x, h, a.z - 2.24],
				[a.x + s * 0.43, h, a.z - 2.54],
			];
			if (a.z !== b.z) {
				const lane = a.x + s * 2.47;
				route.push([lane, h, a.z - 2.54], [lane, h, b.z - 2.54]);
			}
			route.push(
				[b.x - s * 0.43, h, b.z - 2.54],
				[b.x, h, b.z - 2.24],
				[b.x, 0.21, b.z - 1.1],
			);
			if (a.z === b.z && Math.abs(Math.abs(b.x - a.x) - 5.55) < 0.01) {
				w.belt(root, (a.x + b.x) / 2, a.z, 1.19);
			}
			const pipe = w.pipe(root, brass, 0.067, ...route);
			pipe.material = pipe.material.clone();
			pipe.material.emissive.setHex(0x00edb1);
			for (const p of [a, b])
				box(root, navy, p.x, 0.158, p.z - 2.17, 0.291, 0.355, 0.156);
			return { pipe, j };
		}),
	);
	const focus = group(root);
	ring(focus, brass, 0, 0.068, 0, 2.24, 0.049).rotation.x = Math.PI / 2;
	w.batch();
	return {
		root,
		parcel,
		update(p: number, r?: Run, selected?: string) {
			const t = p * (r?.duration || 1),
				step = Math.min(parts.length - 1, Math.floor(p * parts.length));
			let current = r ? 0 : step;
			const local = parts.map((fn, i) => {
				const spans = r
					? map.nodes[i].indices?.map((j) => r.ops[j]).filter(Boolean)
					: undefined;
				const op =
						spans?.find((o) => o.a <= t && o.b > t) ??
						spans?.filter((o) => o.a <= t).at(-1) ??
						spans?.[0],
					u = op
						? (t - op.a) / Math.max(0.00001, op.b - op.a)
						: p * parts.length - i;
				const active = (r || p > 0) && u >= 0 && u < 1;
				if (active) current = i;
				const load = loads[i];
				load.visible = !!r && (active || (i === 0 && p === 1));
				load.position.set(
					points[i].x + 3.58 * (smooth(u) - 0.5),
					1.07,
					points[i].z,
				);
				fn(
					Math.max(0, Math.min(1, u)),
					active,
					!!spans?.some((o) => failed(o) && o.b <= t),
					r,
					r && op?.role === "cache" ? frame(r, p) : undefined,
				);
				return u;
			});
			for (const c of circuits)
				c.pipe.material.emissiveIntensity =
					p > 0 && local[c.j] >= 0 && local[c.j] < 1 ? 0.65 : 0;
			const dest = points[current];
			for (const fn of w.motions) fn(p, r);
			const at = points[selected ? Number(selected.slice(1)) : current] ?? dest;
			focus.visible = !!selected || !!r;
			focus.position.set(at.x, 0, at.z);
			return r ? frame(r, p) : undefined;
		},
	};
}
