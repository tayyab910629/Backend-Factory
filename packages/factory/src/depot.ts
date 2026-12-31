import {
	workshop,
	navy,
	blue,
	ink,
	steel,
	jade,
	cream,
	red,
	brass,
	pair,
	group,
} from "./workshop";
import type { Run } from "../../core/src";
import { frame } from "../../core/src/playback";
import * as T from "three";
const pi = Math.PI;
// Station positions stay fixed even when a trace skips a stop.
const stations = {
	intake: [-7, 1.55],
	api: [-3.45, 1.55],
	cache: [0.7, 2.17],
	database: [4.15, -2.65],
	external: [-1.6, -3.13],
	return: [7.23, 1.55],
};
import { smooth, track } from "./transmission";
import { serviceBays } from "./services";
export function depot(preview: boolean, services: string[] = []) {
	const w = workshop(),
		{ root, box, plate, cyl, ring, base, belt, beacon, motions } = w;
	const create = (key: keyof typeof stations) => {
		const [x, z] = stations[key],
			g = group(root, x, 0, z);
		g.name = key;
		g.userData.role = key;
		return g;
	};
	w.press(create("api"));
	w.carousel(create("cache"));
	if (preview) {
		w.floor(12, 9);
		belt(root, -1, 1.55, 9);
	} else {
		w.floor(18, 11);
		w.shade(root, 18.6, 11.2, -0.389);
		w.shade(root, 19.7, 12.35, -0.392);
		// Flush ceramic inspection hatches and embedded safety lines.
		for (const i of pair) {
			for (const j of pair) {
				const x = i * 8.39,
					z = j * 4.94;
				cyl(root, steel, x, 0.018, z, 0.238, 0.037);
				cyl(root, blue, x, 0.046, z, 0.151, 0.026, "y", 6);
				box(root, ink, x, 0.063, z, 0.167, 0.012, 0.032, 0).rotation.y =
					i * 0.68;
			}
			for (let k = 0; k < 26; k++)
				box(
					root,
					0xd4bb8c,
					-7.44 + k * 0.59,
					0.007,
					i * 4.72,
					0.36,
					0.007,
					0.052,
					0,
				);
		}
		const hatch = group(root, -6.33, 0.031, -1.88);
		box(hatch, 0xb6b9ac, 0, 0, 0, 2.54, 0.055, 1.15);
		for (let i = 0; i < 13; i++)
			box(hatch, 0x65757c, -1 + i / 6, 0.031, 0, 0.083, 0.016, 0.88);
		for (const k of pair)
			for (const j of pair)
				cyl(hatch, navy, k * 1.17, 0.04, j * 0.45, 0.046, 0.028, "y", 6);
		for (const k of pair) {
			const z = -0.435 + k * 0.116;
			w.pipe(
				root,
				k === 1 ? brass : steel,
				0.053,
				[-6.8, 0.21, 0.38],
				[-6.8, 0.185, z],
				[-6.5, 0.185, z - 0.24],
				[-4.12, 0.185, z - 0.24],
				[-3.88, 0.185, z],
				[-3.88, 0.185, 0.34],
			);
		}
		for (const x of [-6.31, -5.28, -4.31])
			box(root, blue, x, 0.139, -0.675, 0.13, 0.267, 0.49);

		belt(root, 0, 1.55, 16.7);
		const intake = create("intake");
		base(intake, 2.64, 2.94, "00   /   INTAKE");
		for (const k of pair) {
			box(intake, navy, 0, 1.31, 0.94 * k, 2.24, 0.16, 0.19);
			for (const i of pair)
				cyl(intake, steel, 0.9 * i, 0.95, 0.94 * k, 0.064, 0.81);
			box(intake, blue, -0.4, 1.44, k * 0.92, 0.28, 1.82, 0.28);
		}
		box(intake, jade, -0.4, 2.36, 0, 0.56, 0.26, 2.29);
		beacon(intake, -0.4, 2.49, -0.87);
		cyl(intake, navy, -0.4, 2.61, 0, 0.293, 0.374);
		cyl(intake, steel, -0.4, 2.835, 0, 0.212, 0.107);
		cyl(intake, brass, -0.4, 2.924, 0, 0.133, 0.105, "y", 6);
		for (const k of pair) {
			cyl(intake, steel, -0.4, 2.626, k * 0.237, 0.029, 0.423);
			box(intake, steel, -0.4, 1.581, k * 0.92, 0.331, 0.25, 0.318);
			w.pipe(
				intake,
				brass,
				0.038,
				[-0.4, 2.695, k * 0.26],
				[-0.4, 2.719, k * 0.63],
				[-0.4, 2.58, k * 0.71],
				[-0.4, 2.453, k * 0.71],
			);
			box(intake, blue, -0.061, 1.19, 0.799 * k, 2.22, 0.087, 0.269);
			box(intake, steel, -0.061, 1.442, 0.794 * k, 2.226, 0.051, 0.114);
			for (let i = 0; i < 8; i++) {
				cyl(intake, steel, -1 + i * 0.27, 1.31, 0.787 * k, 0.092, 0.253);
				cyl(intake, ink, -1 + i * 0.27, 1.481, 0.787 * k, 0.054, 0.036, "y", 6);
			}
		}
		// Lower drive housing and feed-end reducer.
		const feed = group(intake, 0.74, 0.917, 1.019);
		box(feed, blue, 0, 0, -0.177, 0.557, 0.462, 0.517, 0.072);
		cyl(feed, navy, 0, 0, 0.124, 0.239, 0.15, "z");
		cyl(feed, steel, 0, 0, 0.208, 0.182, 0.046, "z");
		const coupling = group(feed, 0, 0, 0.253);
		cyl(coupling, brass, 0, 0, 0, 0.12, 0.078, "z", 6);
		box(coupling, ink, 0, 0, 0.041, 0.135, 0.026, 0.01);
		motions.push((_p, _r, f) => {
			coupling.rotation.z = f?.api
				? -track({
						phase: f.phase,
						hasLane: f.hasLane,
						dwell: f.cache.total > 0,
					}).main / 0.11
				: 0;
		});
		// Intake regulator, gland nuts and a knurled handwheel.
		for (const k of pair) {
			cyl(intake, steel, -0.4, 2.512, k * 0.71, 0.092, 0.067, "y", 6);
			cyl(intake, brass, -0.4, 2.564, k * 0.71, 0.06, 0.04, "y", 6);
			box(intake, navy, -0.4, 2.15, k * 0.92, 0.364, 0.172, 0.365);
			box(intake, steel, -0.4, 2.065, k * 0.92, 0.323, 0.047, 0.323);
			box(intake, ink, -0.4, 1.808, k * 1.065, 0.178, 0.258, 0.031);
			for (let i = 0; i < 3; i++)
				box(
					intake,
					steel,
					-0.4,
					1.739 + 0.063 * i,
					k * 1.087,
					0.127,
					0.021,
					0.021,
				);
			for (const h of pair)
				w.fitting(intake, -0.4 + h * 0.15, 1.581, k * 0.92 + 0.16, 0.035);
		}
		cyl(intake, navy, -0.4, 3.017, 0, 0.078, 0.126);
		ring(intake, jade, -0.4, 3.099, 0, 0.31, 0.041).rotation.x = pi / 2;
		for (let i = 0; i < 3; i++)
			box(intake, steel, -0.4, 3.099, 0, 0.599, 0.038, 0.046).rotation.y =
				(pi * i) / 3;
		cyl(intake, brass, -0.4, 3.139, 0, 0.089, 0.069, "y", 6);
		for (let i = 0; i < 4; i++)
			ring(intake, steel, -0.4, 2.548 + i * 0.061, 0, 0.292, 0.013).rotation.x =
				pi / 2;
		const stamp = group(intake, -0.4, 1.98);
		cyl(stamp, steel, 0, 0.34, 0, 0.1, 0.79);
		cyl(stamp, brass, 0, 0, 0, 0.32, 0.26);
		ring(stamp, ink, 0, 0.088, 0, 0.317, 0.016).rotation.x = pi / 2;
		for (let i = 0; i < 16; i++) {
			const a = (i * pi) / 8;
			box(
				stamp,
				navy,
				0.318 * Math.sin(a),
				-0.031,
				0.318 * Math.cos(a),
				0.026,
				0.115,
				0.011,
				0.004,
			).rotation.y = a;
		}
		plate(intake, "IN", -0.4, 2.36, 1.151, 0.38, 0.22);
		motions.push((_p, run, f) => {
			const r = f?.api && run,
				p = f?.phase ?? 0;
			stamp.rotation.y = r ? pi * smooth(p / 0.09) : 0;
			stamp.position.y =
				1.98 - (r ? 0.26 * Math.sin(pi * Math.min(1, p / 0.09)) : 0);
		});
		const store = create("database");
		base(store, 4.12, 3.95, "03    /    STORE");
		for (let i = -1; i <= 1; i++) {
			for (let j = 0; j < 3; j++) {
				const shelf = group(store, 1.15 * i, 1.16 + j * 1.035, -0.82);
				box(shelf, blue, 0, -0.49, 0, 1.18, 0.145, 1.25);
				box(shelf, ink, 0, 0, -0.592, 1.14, 1, 0.08);
				if (i === 0 && j === 0) continue;
				box(
					shelf,
					(i + j) % 2 ? 0xe79d43 : 0xf4c379,
					0,
					0,
					0,
					0.943,
					0.76,
					0.972,
					0.05,
				);
				for (const k of pair)
					box(shelf, cream, k * 0.347, 0, 0, 0.087, 0.77, 0.98);
				plate(
					shelf,
					String.fromCharCode(66 + i) + "-" + (3 - j),
					0,
					0,
					0.494,
					0.45,
					0.194,
				);
			}
		}
		for (const i of [-1.5, -0.5, 0.5, 1.5])
			for (const z of [-1.46, -0.208])
				box(store, navy, i * 1.15, 2.24, z, 0.14, 3.5, 0.16);
		box(store, navy, 0, 3.88, -0.82, 3.97, 0.25, 1.68);
		box(store, jade, 0, 4.045, -0.82, 4.05, 0.13, 1.75);
		for (let i = 0; i < 17; i++)
			box(store, 0x138578, -1.84 + i * 0.23, 4.14, -0.82, 0.073, 0.057, 1.68);
		beacon(store, -1.68, 4.12, -0.32);
		// Twin line winch. Each cable unwinds tangentially from the same drum.
		const winch = group(store, 0, 4.52, 0.15);
		cyl(winch, blue, 0, 0, 0, 0.165, 1.91, "x");
		const cables: T.Mesh[] = [];
		for (const k of pair) {
			box(store, navy, k * 0.842, 4.018, 0.017, 0.284, 0.228, 0.779);
			box(store, steel, k * 0.842, 4.283, 0.15, 0.194, 0.49, 0.356);
			cyl(store, ink, k * 0.842, 4.52, 0.15, 0.217, 0.183, "x");
			cyl(store, brass, k * 1.008, 4.52, 0.15, 0.152, 0.183, "x", 6);
			cyl(store, steel, k * 1.112, 4.52, 0.15, 0.085, 0.056, "x");
			for (const offset of [-0.164, 0.164])
				cyl(winch, brass, k * 0.55 + offset, 0, 0, 0.25, 0.039, "x");
			for (let i = 0; i < 8; i++)
				ring(
					winch,
					steel,
					k * 0.55 - 0.124 + i * 0.035,
					0,
					0,
					0.181,
					0.019,
				).rotation.y = pi / 2;
			cables.push(cyl(store, steel, k * 0.55, 2.6, 0.351, 0.022, 1));
			for (let i = 0; i < 6; i++)
				box(
					winch,
					cream,
					k * 0.55,
					Math.cos((i * pi) / 3) * 0.209,
					Math.sin((i * pi) / 3) * 0.209,
					0.35,
					0.019,
					0.022,
					0.003,
				);
		}
		for (let i = 0; i < 9; i++)
			box(
				winch,
				steel,
				0,
				Math.cos((i * 2 * pi) / 9) * 0.161,
				Math.sin((i * 2 * pi) / 9) * 0.161,
				0.602,
				0.026,
				0.028,
				0.006,
			);
		const fork = group(store, 0, 0, 0.19);
		for (const k of pair) {
			cyl(fork, blue, k * 0.55, 0, 0, 0.117, 0.42);
			cyl(fork, brass, k * 0.55, 0.211, 0, 0.126, 0.058);
			box(fork, blue, k * 0.55, 0.065, 0.156, 0.14, 0.15, 0.172);
			cyl(fork, brass, k * 0.55, 0.152, 0.161, 0.067, 0.13);
			for (const i of pair) {
				const brace = group(store, k * 1.741, 2.21, -0.832);
				box(brace, steel, 0, 0, 0, 0.048, 3.36, 0.084).rotation.x = i * 0.385;
			}
			for (let n = 0; n < 4; n++)
				w.cyl(
					store,
					steel,
					k * 1.72,
					0.791 + n * 0.96,
					-0.107,
					0.045,
					0.103,
					"z",
					6,
				);
		}

		for (const k of pair) {
			cyl(store, steel, k * 0.55, 2.3, 0.184, 0.068, 3.64);
			box(store, navy, k * 0.55, 3.895, 0.02, 0.255, 0.23, 0.52);
			box(fork, brass, k * 0.31, 0, 0.368, 0.134, 0.1, 1.04);
		}
		box(fork, blue, 0, 0, 0, 1.35, 0.22, 0.23);
		for (const k of pair) {
			box(fork, ink, k * 0.31, 0.43, 0.497, 0.079, 0.745, 0.823, 0.012);
			box(fork, steel, k * 0.31, 0.43, 0.919, 0.106, 0.113, 0.028, 0.012);
			cyl(fork, navy, k * 0.31, 0.43, 0.941, 0.031, 0.022, "z", 6);
			box(fork, blue, k * 0.31, 0.024, 0.853, 0.156, 0.163, 0.09);
			for (let j = 0; j < 3; j++)
				box(
					fork,
					cream,
					k * 0.168,
					0.689 + j * 0.027,
					0.909,
					0.168,
					0.011,
					0.01,
					0.003,
				);
			for (const i of pair) {
				const x = k * 1.72;
				box(
					store,
					blue,
					x,
					2.239 + i * 1.433,
					-0.208,
					0.208,
					0.329,
					0.216,
					0.022,
				);
				for (const m of pair)
					w.fitting(store, x, 2.239 + i * 1.433 + m * 0.095, -0.09, 0.039);
			}
			for (let j = 0; j < 3; j++) {
				const y = 0.694 + j * 1.035;
				box(store, steel, k * 1.15, y, -0.178, 1.012, 0.058, 0.051, 0.012);
				for (const m of pair)
					box(
						store,
						brass,
						k * 1.15 + m * 0.346,
						y + 0.078,
						-0.176,
						0.142,
						0.126,
						0.049,
						0.015,
					);
			}
		}
		box(fork, brass, 0, 0.43, 0.495, 0.86, 0.73, 0.81);
		const readPlate = plate(fork, "BUSY", 0, 0.44, 0.911, 0.49, 0.231);
		const flag = group(store, 1.67, 4.11, -0.44);
		cyl(flag, steel, 0, 0.51, 0, 0.049, 1.05);
		box(flag, red, -0.39, 0.8, 0, 0.79, 0.51, 0.08);
		plate(flag, "!", -0.39, 0.8, 0.05, 0.54, 0.45, "#ee392b");
		const idlePlate = plate(fork, "B-3", 0, 0.44, 0.911, 0.49, 0.231);
		motions.push((_p, r, f) => {
			flag.visible = !!f?.faults.some(
				(o) => o.role === "database" && o.service === r?.root.service,
			);
			readPlate.visible = !!f?.store.op;
			idlePlate.visible = !readPlate.visible;
			fork.position.y = 1.2 + 1.88 * (f?.lift ?? 0);
		});
		motions.push(() => {
			const h = fork.position.y + 0.215;
			winch.rotation.x = (fork.position.y - 1.2) / -0.2;
			for (const c of cables) {
				c.position.y = (4.52 + h) / 2;
				c.scale.y = 4.52 - h;
			}
		});
		for (const x of [2.78, 5.56]) {
			belt(root, x, -0.2, 2.1, pi / 2);
			for (const z of [1.55, -1.35]) {
				cyl(root, blue, x, 0.774, z, 0.72, 0.143);
				const table = group(root, x, 1.053, z);
				cyl(table, jade, 0, 0, 0, 0.67, 0.042);
				for (const i of pair) {
					box(table, steel, 0, 0.026, i * 0.37, 0.917, 0.018, 0.045, 0.004);
					for (let k = -1; k < 2; k++)
						cyl(table, navy, k * 0.43, 0.035, i * 0.247, 0.046, 0.018, "y", 6);
				}
				const [from, to, sign] =
					x < 4
						? z > 0
							? [0.562, 0.588, 1]
							: [0.649, 0.673, -1]
						: z > 0
							? [0.845, 0.874, 1]
							: [0.755, 0.782, -1];
				motions.push((_p, _r, f) => {
					const p = f?.phase ?? 0;
					table.rotation.y = f?.hasLane
						? (pi / 2) *
							((sign === -1 ? 1 : 0) + sign * smooth((p - from) / (to - from)))
						: 0;
				});
				ring(root, brass, x, 1.081, z, 0.52, 0.027).rotation.x = pi / 2;
			}
		}
		belt(root, 4.17, -1.35, 1.42);
		const out = create("return");
		base(out, 2.48, 3, "04   /   RETURN");
		for (const k of pair)
			box(out, blue, 0.12, 1.53, k * 0.82, 0.24, 2.14, 0.22);
		box(out, navy, 0.12, 2.54, 0, 0.53, 0.39, 1.83);
		cyl(out, ink, 0.12, 2.69, 0.68, 0.98, 0.63, "z", 64);
		cyl(out, cream, 0.12, 2.69, 1.05, 0.86, 0.079, "z", 64);
		ring(out, brass, 0.12, 2.69, 1.09, 0.89, 0.068);
		for (let i = -6; i <= 6; i++) {
			const tick = group(out, 0.12, 2.69, 1.1);
			tick.rotation.z = i * 0.311;
			box(
				tick,
				i < -4 ? red : navy,
				0,
				0.69,
				0,
				0.043,
				i % 2 ? 0.111 : 0.2,
				0.04,
			);
		}
		// Graduated inspection gauge with a retaining bezel and a service crown.
		for (let i = 0; i < 48; i++) {
			const a = (i * pi) / 24;
			if (i % 4 === 0) {
				cyl(
					out,
					steel,
					0.12 + 0.936 * Math.sin(a),
					2.69 + 0.936 * Math.cos(a),
					1.109,
					0.044,
					0.084,
					"z",
					12,
				);
				box(
					out,
					ink,
					0.12 + 0.936 * Math.sin(a),
					2.69 + 0.936 * Math.cos(a),
					1.155,
					0.053,
					0.012,
					0.011,
					0.002,
				).rotation.z = a + 0.48;
			}
			if (i % 4 !== 0) {
				const tick = group(out, 0.12, 2.69, 1.103);
				tick.rotation.z = (i - 24) * 0.07775;
				box(tick, blue, 0, 0.755, 0, 0.017, 0.072, 0.011, 0.002);
			}
		}
		for (const z of [0.42, 0.936])
			ring(out, steel, 0.12, 2.69, z, 0.976, 0.036);
		ring(out, navy, 0.12, 2.69, 1.103, 0.587, 0.009);
		cyl(out, blue, 0.12, 3.708, 0.668, 0.137, 0.192);
		cyl(out, brass, 0.12, 3.823, 0.668, 0.17, 0.108, "y", 16);
		for (const j of pair) {
			cyl(out, steel, 0.12, 0.616, 0.82 * j, 0.218, 0.162);
			box(out, brass, 0.12, 1.48, 0.82 * j, 0.268, 0.122, 0.27, 0.021);
		}
		// Enamel dial print in the same angular coordinates as the pointer.
		const face = plate(out, "", 0.12, 2.69, 1.135, 1.16, 1.16);
		const print = face.material.map!.image as HTMLCanvasElement;
		const pen = print.getContext("2d")!;
		pen.clearRect(0, 0, 512, 512);
		face.material.alphaTest = 0.45;
		pen.translate(256, 256);
		for (const [label, a, color] of [
			["WAIT", -1.35, "#304a59"],
			["OK", 0.24, "#007564"],
			["ERR", 1.38, "#c53824"],
		] as const) {
			pen.save();
			pen.rotate(a);
			pen.strokeStyle = pen.fillStyle = color;
			pen.lineWidth = 10;
			pen.beginPath();
			pen.arc(
				0,
				0,
				238,
				-pi / 2 - (a < 0 ? 0.55 : 0.22),
				-pi / 2 + (a < 0 ? 0.22 : 0.47),
			);
			pen.stroke();
			pen.font = "bold 40px Arial";
			pen.save();
			pen.translate(0, label === "OK" ? -188 : -167);
			pen.rotate(-a);
			pen.fillText(label, 0, 0);
			pen.restore();
			pen.restore();
		}
		for (let i = 0; i < 28; i++) {
			const a = (i * pi) / 14;
			cyl(
				out,
				brass,
				0.12 + 0.168 * Math.cos(a),
				3.824,
				0.668 + 0.168 * Math.sin(a),
				0.012,
				0.101,
				"y",
				8,
			);
			box(
				out,
				blue,
				0.12 + 0.982 * Math.cos(a),
				2.69 + 0.982 * Math.sin(a),
				0.671,
				0.047,
				0.036,
				0.381,
				0.012,
			).rotation.z = a;
		}
		ring(out, steel, 0.12, 2.69, 1.132, 0.828, 0.014);
		ring(out, brass, 0.12, 2.69, 1.116, 0.192, 0.012);
		cyl(out, navy, 0.12, 3.886, 0.668, 0.119, 0.028);
		box(out, steel, 0.12, 3.905, 0.668, 0.153, 0.016, 0.028);
		const needle = group(out, 0.12, 2.69, 1.164);
		box(needle, navy, 0, -0.103, 0, 0.042, 0.198, 0.031);
		cyl(needle, brass, 0, -0.193, 0, 0.055, 0.04, "z");
		const hand = new T.Mesh(
			new T.CylinderGeometry(0.009, 0.045, 0.612, 8),
			new T.MeshStandardMaterial({ color: red }),
		);
		hand.position.y = 0.307;
		hand.castShadow = true;
		needle.add(hand);
		cyl(out, navy, 0.12, 2.69, 1.184, 0.116, 0.09, "z");
		cyl(out, brass, 0.12, 2.69, 1.237, 0.078, 0.025, "z");
		box(out, ink, 0.12, 2.69, 1.251, 0.096, 0.02, 0.008, 0.002).rotation.z =
			0.5;
		box(out, steel, 0.12, 2.314, 1.09, 0.808, 0.263, 0.069);
		const readout = plate(out, "HTTP", 0.12, 2.314, 1.128, 0.749, 0.217);
		const duration = plate(
			out,
			"ms",
			0.12,
			2.033,
			1.114,
			0.719,
			0.168,
			"#fff3cf",
			"#212f3f",
		);
		let lastRun: string | undefined;
		motions.push((_, r) => {
			const text = r ? Number(r.duration.toFixed(2)) + " ms" : "ms";
			if (text === lastRun) return;
			lastRun = text;
			const map = duration.material.map!,
				c = map.image as HTMLCanvasElement,
				ctx = c.getContext("2d")!;
			ctx.fillStyle = "#fff3cf";
			ctx.fillRect(0, 0, c.width, c.height);
			ctx.fillStyle = "#212f3f";
			ctx.fillText(text, 256, c.height * 0.53, 470);
			map.needsUpdate = true;
		});
		let previous = "";
		motions.push((p, r, f) => {
			const text =
				p >= 0.92 && f?.api ? String(r?.root.httpStatus ?? "?") : "HTTP";
			if (text === previous) return;
			previous = text;
			const map = readout.material.map!,
				canvas = map.image as HTMLCanvasElement,
				ctx = canvas.getContext("2d")!;
			ctx.fillStyle = text.startsWith("5") ? "#ba3026" : "#14283e";
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			ctx.fillStyle = "white";
			ctx.fillText(text, 256, canvas.height * 0.53, 470);
			map.needsUpdate = true;
		});
		motions.push((p, _r, f) => {
			const target =
				f?.outcome === "success"
					? -0.63
					: f?.outcome === "client"
						? -1.19
						: f?.outcome === "server" || f?.outcome === "error"
							? -1.77
							: 1.84;
			needle.rotation.z = 1.84 + (target - 1.84) * smooth((p - 0.87) / 0.13);
		});
		const dock = create("external");
		base(dock, 3.23, 2.34, "EXT   /   DOCK");
		for (const k of pair)
			box(dock, blue, k * 1.34, 1.48, -0.61, 0.186, 2, 0.21);
		for (let i = 0; i < 11; i++)
			box(
				dock,
				i % 2 ? cream : brass,
				-1.45 + 0.29 * i,
				2.51,
				0,
				0.29,
				0.126,
				1.79,
			).rotation.x = 0.18;
		for (const k of pair) cyl(dock, navy, k * 0.93, 0.71, 0.58, 0.144, 0.43);
		const shuttle = group(dock);
		w.parcel(shuttle);
		const fault = group(out, 0.1, 3.6, 0.66);
		cyl(fault, steel, 0, 0.39, 0, 0.045, 0.88);
		box(fault, red, -0.37, 0.66, 0, 0.78, 0.46, 0.085);
		plate(fault, "!", -0.37, 0.66, 0.05, 0.47, 0.42, "#dc3025");
		motions.push((_p, r, f) => {
			dock.visible = !!f?.external.total;
			shuttle.visible = !!f?.external.op;
			shuttle.position.set(1.8 * ((f?.external.u ?? 0) - 0.5), 0.545, -0.08);
			fault.visible = !!f?.faults.some(
				(o) =>
					o.spanId === r?.root.spanId ||
					o.role === "other" ||
					o.role === "service",
			);
		});
		for (const key of ["cache", "external"]) {
			const station =
				key === "external" ? dock : root.children.find((o) => o.name === key)!;
			const alarm = group(
				station,
				key === "external" ? 1.2 : -1.26,
				key === "external" ? 2.56 : 4.12,
				-0.7,
			);
			cyl(alarm, steel, 0, 0.4, 0, 0.042, 0.91);
			box(alarm, red, -0.35, 0.63, 0, 0.74, 0.45, 0.083);
			plate(alarm, "!", -0.35, 0.63, 0.046, 0.48, 0.39, "#bd2817");
			motions.push((_p, r, f) => {
				alarm.visible = !!f?.faults.some(
					(o) => o.service === r?.root.service && o.role === key,
				);
			});
		}
	}
	const bays = serviceBays(w, services);
	const lamps = new Map<string, T.Mesh>();
	for (const m of [...root.children])
		if (m.name) {
			const size =
				m.name === "cache"
					? 1.97
					: m.name === "api"
						? 1.56
						: m.name === "database"
							? 1.975
							: m.name === "external"
								? 1.17
								: 1.5;
			const side = m.name === "return" || m.name === "intake" ? 1.115 : 1.395;
			cyl(m, ink, side, 0.225, size, 0.089, 0.072, "z");
			const holder = group(m, side, 0.225, size + 0.051);
			const lamp = cyl(holder, brass, 0, 0, 0, 0.064, 0.053, "z");
			lamp.material = lamp.material.clone();
			lamp.material.emissive.setHex(0xff9e1c);
			lamps.set(m.name, lamp);
		}
	const branches = Array.from({ length: 8 }, () => {
		const branch = group(root);
		box(branch, jade, 0, 0.15, 0, 0.42, 0.3, 0.35);
		box(branch, cream, 0, 0.16, 0, 0.095, 0.31, 0.36);
		return branch;
	});
	const parcel = group(root);
	parcel.userData.role = "follow";
	w.parcel(parcel);
	parcel.scale.y = 0.97;
	const focus = group(root);
	ring(focus, brass, 0, 0.066, 0, 2.13, 0.06).rotation.x = pi / 2;
	function update(p: number, r?: Run, role?: string) {
		const state = r ? frame(r, p) : undefined;
		motions.forEach((fn) => {
			fn(p, r, state);
		});
		const loc = role?.startsWith("@")
			? bays.get(role.slice(1))
			: stations[role as keyof typeof stations];
		focus.visible = !!loc;
		if (loc) focus.position.set(loc[0], 0, loc[1]);
		parcel.visible = !!r && !r.window && r.root.kind === "SERVER";
		const motion = track({
			phase: state?.phase ?? 0,
			hasLane: !!state?.hasLane,
			dwell: !!state?.cache.total,
		});
		parcel.position.set(motion.x, 1.073, motion.z);
		if (preview && (motion.x < -5.12 || motion.x > 3.1 || p > 0.562))
			parcel.visible = false;
		parcel.rotation.y = motion.heading;
		const active = state?.active ?? [];
		branches.forEach((m, i) => {
			const b = state?.branches[i + (state.api ? 1 : 0)];
			m.visible =
				!!b &&
				!bays.has(b.station.split("/")[0]) &&
				!b.station.endsWith("/external");
			if (!b) return;
			const k = b.station.split("/")[1];
			const [x, z] =
				k === "external"
					? stations.external
					: k === "database"
						? [4.17, -1.35]
						: k === "cache"
							? [0.7, 1.55]
							: [-3.45, 1.55];
			m.position.set(
				x + (b.fraction - 0.5) * 1.4 + 0.5 * (i % 3),
				k === "external" ? 0.545 : 1.073,
				z - 0.4 * Math.floor(i / 3),
			);
		});
		for (const [key, lamp] of lamps)
			lamp.visible = active.some(
				(o) => o.service === r?.root.service && o.role === key,
			);
		return state;
	}
	w.batch();
	return { root, parcel, update };
}
