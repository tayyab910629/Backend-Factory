import type { Project } from "../../core/src/map";
import {
	workshop,
	group,
	navy,
	ink,
	blue,
	steel,
	jade,
	mint,
	brass,
	cream,
	pair,
} from "./workshop";
import { smooth } from "./transmission";
const pitch = 5.55,
	pi = Math.PI;
// Dwell under each tool, then move half a pitch on either side of the step boundary.
export function locationAt(p: number, count: number) {
	const step = Math.min(count - 1, Math.floor(p * count)),
		u = p * count - step;
	const offset =
		u < 0.25
			? smooth((u + 0.25) * 2) - 1
			: u > 0.75
				? smooth((u - 0.75) * 2)
				: 0;
	return (
		pitch *
		(step -
			(count - 1) / 2 +
			offset *
				((step === 0 && u < 0.25) || (step === count - 1 && u > 0.75)
					? 0.58
					: 1))
	);
}
export function line(map: Project) {
	const w = workshop(),
		{ root, box, cyl, plate, ring, gear, base } = w,
		n = map.nodes.length;
	w.floor(n * pitch + 1, 6);
	w.shade(root, n * pitch + 1, 6.4, -0.39);
	const parcel = group(root);
	w.parcel(parcel);
	parcel.scale.y = 0.96;
	const actions = map.nodes.map((node, i) => {
		const x = (i - (n - 1) / 2) * pitch,
			g = group(root, x, 0, 0),
			label = String(i + 1).padStart(2, "0") + "   " + node.name.toUpperCase();
		g.userData.role = "#" + i;
		const start = w.motions.length;
		w.belt(g, 0, 0, pitch, 0, (p) => locationAt(p, n));
		const rollers = w.motions.splice(start);
		const kind = node.kind;
		let act = (u: number) => {
			void u;
		};
		const orange = 0xd85b2c;
		if (kind === "api") {
			w.press(g, label);
			const press = w.motions.splice(start);
			act = (u) => press.forEach((fn) => fn(0.09 + 0.32 * u));
		} else {
			base(g, 4.04, 4.1, label);
			const paint =
				kind === "gateway"
					? 0x5261b6
					: kind === "lock"
						? orange
						: kind === "store"
							? blue
							: jade;
			// Flanged support and rear supply line
			for (const j of pair) {
				const a = j * 1.38;
				box(g, navy, a, 1.99, -1.19, 0.32, 2.93, 0.42);
				box(g, steel, a, 1.98, -0.961, 0.18, 2.76, 0.05);
				for (const y of [0.72, 1.8, 3.21]) {
					box(g, blue, a, y, -1.19, 0.45, 0.23, 0.54);
					w.fitting(g, a, y, -0.91, 0.061);
				}
				w.pipe(
					g,
					brass,
					0.054,
					[a, 0.57, -1.55],
					[a, 2.97, -1.55],
					[a, 3.37, -1.3],
					[a, 3.37, -0.8],
				);
			}
			box(g, ink, 0, 3.36, -0.94, 3.41, 0.34, 1.14, 0.055);
			box(g, paint, 0, 3.57, -0.94, 3.57, 0.13, 1.25, 0.055);
			w.beacon(g, -1.48, 3.61, -1);
			for (let k = 0; k < 10; k++)
				box(g, steel, 0.39 + 0.105 * k, 3.65, -0.98, 0.047, 0.04, 0.84);
			if (kind === "store") {
				const drum = group(g, 0, 2.08, -0.42);
				cyl(g, steel, 0, 2.86, -0.42, 0.17, 1.27);
				for (let k = 0; k < 3; k++) {
					const y = 0.414 * k;
					cyl(drum, blue, 0, y, 0, 1.03, 0.38, "y", 48);
					cyl(drum, steel, 0, y + 0.16, 0, 1.05, 0.068, "y", 48);
					for (let j = 0; j < 20; j++) {
						const row = group(drum, 0, y, 0);
						row.rotation.y = (pi * j) / 10;
						box(row, j % 4 ? ink : mint, 0, 0, 1.035, 0.134, 0.105, 0.036);
					}
				}
				const drive = gear(g, 0, 4.17, -0.08, 0.47, 18);
				box(g, navy, 0, 3.92, -0.76, 0.6, 0.58, 0.57);
				cyl(g, steel, 0, 4.17, -0.38, 0.13, 0.76, "z");
				cyl(g, brass, 0, 4.17, 0.047, 0.135, 0.125, "z", 6);
				act = (u) => {
					drum.rotation.y = pi * u;
					drive.rotation.z = -2 * pi * u;
				};
			} else if (kind === "archive") {
				const cabinet = group(g, 0, 0, -0.64);
				box(cabinet, navy, 0, 2.22, -0.91, 2.49, 2.79, 0.88, 0.06);
				const drawer = group(cabinet);
				for (let row = 0; row < 4; row++)
					for (const j of pair) {
						const unit = row === 2 && j === 1 ? drawer : cabinet;
						const y = 1.15 + row * 0.61;
						box(unit, blue, j * 0.59, y, -0.63, 1.11, 0.55, 0.64);
						box(
							unit,
							row === 2 && j === 1 ? brass : jade,
							j * 0.59,
							y,
							-0.28,
							1.1,
							0.54,
							0.1,
						);
						plate(
							unit,
							"R" + (row * 2 + (j === 1 ? 2 : 1)),
							j * 0.59,
							y + 0.076,
							-0.223,
							0.47,
							0.18,
						);
						box(unit, steel, j * 0.59, y - 0.11, -0.18, 0.55, 0.061, 0.13);
					}
				act = (u) => (drawer.position.z = 0.98 * Math.sin(pi * u));
			} else if (kind === "gate" || kind === "stamp") {
				for (const j of pair) {
					box(g, blue, j * 1.37, 3.34, 0, 0.37, 0.31, 2.36);
					cyl(g, steel, j * 1.37, 1.95, 1, 0.09, 2.87);
					for (const y of [0.66, 3.11])
						cyl(g, brass, j * 1.37, y, 1, 0.17, 0.18);
				}
				const head = group(g, 0, 2.95, 0);
				box(g, paint, 0, 3.47, 0.36, 3.42, 0.37, 1.7);
				if (kind === "gate") {
					box(head, navy, 0, 0, 0, 2.99, 0.34, 1.17);
					for (const j of pair) {
						cyl(head, steel, j * 0.91, 0.7, 0, 0.089, 1.34);
						cyl(g, navy, j * 0.91, 3.92, 0, 0.218, 0.62);
						for (let k = 0; k < 4; k++)
							cyl(g, brass, j * 0.91, 3.72 + k * 0.121, 0, 0.235, 0.047);
						box(head, blue, j * 1.37, 0, 0.74, 0.31, 0.21, 0.64);
						cyl(head, brass, j * 1.37, 0, 1, 0.163, 0.26);
						for (let k = 0; k < 3; k++)
							w.fitting(head, j * (0.88 + 0.18 * k), 0, 0.59, 0.047);
					}
					plate(head, "CHECK", 0, 0, 0.59, 1.36, 0.25);
					for (let k = -4; k <= 4; k++)
						cyl(head, k % 2 ? mint : brass, k * 0.25, -0.23, 0, 0.07, 0.18);
					box(head, mint, 0, -0.34, 0, 2.21, 0.055, 0.2);
				} else {
					cyl(head, steel, 0, 0.66, 0, 0.26, 1.75);
					cyl(head, brass, 0, 0, 0, 0.74, 0.34);
					cyl(head, ink, 0, -0.22, 0, 0.68, 0.12);
					cyl(g, blue, 0, 3.94, 0, 0.52, 0.61);
					for (let k = 0; k < 4; k++)
						cyl(g, steel, 0, 3.76 + k * 0.14, 0, 0.55, 0.048);
				}
				act = (u) =>
					(head.position.y =
						2.95 - (kind === "gate" ? 0.74 : 1.07) * Math.sin(pi * u) ** 2);
			} else if (kind === "gateway") {
				box(g, navy, 0, 2.4, -0.6, 2.82, 1.79, 0.58, 0.115);
				box(g, paint, 0, 2.47, -0.28, 2.66, 1.5, 0.09);
				plate(
					g,
					node.tags[1] || "GATEWAY",
					0,
					2.93,
					-0.228,
					1.39,
					0.35,
					"#384c9d",
				);
				box(g, ink, 0, 2.29, -0.19, 1.97, 0.17, 0.18);
				const card = group(g, 0, 2.29, 0);
				box(card, brass, 0, 0, 0, 1.68, 0.084, 1.07, 0.039);
				box(card, ink, 0, 0.047, 0.29, 1.63, 0.011, 0.16);
				box(card, cream, -0.54, 0.046, 0.031, 0.26, 0.012, 0.15);
				for (let k = -2; k <= 2; k++)
					cyl(
						g,
						k === 2 ? mint : steel,
						k * 0.24,
						1.91,
						-0.219,
						0.065,
						0.048,
						"z",
					);
				act = (u) => (card.position.z = 0.393 - 0.98 * Math.sin(pi * u) ** 2);
			} else if (
				kind === "lock" ||
				kind === "scale" ||
				kind === "switch" ||
				kind === "return"
			) {
				const lock = kind === "lock";
				cyl(g, navy, 0, 2.76, -0.69, 1.17, 0.74, "z", 64);
				cyl(g, lock ? blue : cream, 0, 2.76, -0.28, 1.054, 0.119, "z", 64);
				ring(g, brass, 0, 2.76, -0.206, 1.053, 0.069);
				for (let k = 0; k <= 24; k++) {
					const angle = (k - 12) * 0.177;
					box(
						g,
						lock ? steel : k < 12 ? orange : jade,
						Math.sin(angle) * 0.899,
						2.76 + Math.cos(angle) * 0.899,
						-0.196,
						0.04,
						k % 4 ? 0.096 : 0.194,
						0.04,
					).rotation.z = -angle;
				}
				const arm = group(g, 0, 2.76, -0.12);
				cyl(arm, ink, 0, 0, 0, 0.215, 0.17, "z");
				cyl(arm, brass, 0, 0, 0.11, 0.124, 0.09, "z", 6);
				if (lock) {
					ring(arm, steel, 0, 0, 0.16, 0.564, 0.062);
					for (const j of pair) {
						box(g, ink, 1.046 * j, 2.76, -0.35, 0.29, 1.24, 0.44);
						for (const y of [2.35, 2.76, 3.17])
							cyl(g, steel, 1.071 * j, y, -0.126, 0.104, 0.174, "z", 6);
					}
					for (let k = 0; k < 5; k++) {
						const spoke = group(arm);
						spoke.rotation.z = k * pi * 0.4;
						box(spoke, brass, 0, 0.29, 0.16, 0.093, 0.56, 0.075);
					}
				} else {
					box(arm, orange, 0, 0.41, 0, 0.067, 0.88, 0.072);
					plate(
						g,
						kind === "scale"
							? "PRICE"
							: kind === "return"
								? "RESPONSE"
								: "ROUTE",
						0,
						2.35,
						-0.19,
						1.04,
						0.222,
					);
				}
				if (kind === "scale") {
					const beam = group(g, 0, 4.18, -0.88);
					cyl(g, steel, 0, 3.91, -0.88, 0.075, 0.58);
					box(beam, brass, 0, 0, 0, 2.21, 0.096, 0.13);
					for (const j of pair) cyl(beam, navy, j * 0.91, 0.079, 0, 0.38, 0.1);
					act = (u) => {
						beam.rotation.z = 0.16 * Math.sin(2 * pi * u);
						arm.rotation.z = 1.4 * (1 - u);
					};
				} else if (kind === "switch") {
					for (const j of pair) {
						box(g, navy, j * 0.79, 3.96, -0.95, 1.35, 0.48, 0.4);
						plate(g, j < 0 ? "CARD" : "WEB", j * 0.79, 3.96, -0.74, 1.24, 0.35);
						cyl(g, steel, j * 0.79, 3.66, -0.95, 0.128, 0.19);
					}
					act = (u) =>
						(arm.rotation.z = (node.tags[0] === "left" ? 1 : -1) * u);
				} else if (kind === "return") {
					const slip = group(g);
					box(g, blue, 0, 3.95, -1, 2.02, 0.64, 0.91);
					box(slip, cream, 0, 4.02, -1, 1.54, 1.12, 0.039);
					for (let k = 0; k < 6; k++)
						box(
							slip,
							ink,
							0,
							3.73 + k * 0.138,
							-0.97,
							k === 5 ? 0.82 : 1.25,
							0.032,
							0.02,
						);
					act = (u) => {
						slip.position.y = 0.746 * u;
						arm.rotation.z = 1.5 - 2.6 * u;
					};
				} else act = (u) => (arm.rotation.z = u * pi * 1.3);
			}
		}
		const lamp = cyl(g, ink, 1.69, 0.63, 1.66, 0.105, 0.16);
		lamp.material = lamp.material.clone();
		lamp.material.emissive.setHex(mint);
		return (p: number, t: number) => {
			for (const fn of rollers) fn(p);
			lamp.material.emissiveIntensity = t >= 0 && t < 1 ? 1.4 : 0;
			act(smooth((t - 0.25) * 2));
		};
	});
	const focus = group(root);
	ring(focus, brass, 0, 0.05, 0, 2.51, 0.047).rotation.x = pi / 2;
	w.batch();
	return {
		root,
		parcel,
		update(p: number) {
			const i = Math.min(n - 1, Math.floor(p * n));
			parcel.position.set(locationAt(p, n), 1.061, 0);
			focus.position.x = (i - (n - 1) / 2) * pitch;
			actions.forEach((a, j) => a(p, p * n - j));
			return undefined;
		},
	};
}
