import type { Frame } from "../../core/src/playback";
import { spur, drivePitch, stroke, smooth, track } from "./transmission";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Run } from "../../core/src";
export const navy = 0x223c4c,
	ink = 0x12263a,
	blue = 0x4a6776,
	jade = 0x228e83,
	mint = 0x58ccb5,
	brass = 0xe5a344,
	cream = 0xfff5db,
	steel = 0xc9d4d6,
	red = 0xf34033;
const V = T.Vector3,
	pi = Math.PI;
type G = T.Object3D;
export const pair = [-1, 1];
export function group(g: G, x = 0, y = 0, z = 0) {
	const o = new T.Group();
	o.position.set(x, y, z);
	g.add(o);
	return o;
}
export function workshop() {
	const materials = new Map<number, T.MeshStandardMaterial>(),
		shapes = new Map<string, T.BufferGeometry>();
	const root = new T.Group();
	const motions: ((p: number, run?: Run, frame?: Frame) => void)[] = [];
	function mesh(
		g: G,
		shape: T.BufferGeometry,
		c: number,
		x: number,
		y: number,
		z: number,
	) {
		if (!materials.has(c))
			materials.set(
				c,
				new T.MeshStandardMaterial({
					color: c,
					roughness: c === steel ? 0.245 : c === brass ? 0.29 : 0.42,
					metalness: c === steel || c === brass ? 0.78 : 0.1,
				}),
			);
		const m = new T.Mesh(shape, materials.get(c));
		m.position.set(x, y, z);
		m.castShadow = m.receiveShadow = true;
		g.add(m);
		return m;
	}
	function geometry(id: string, fn: () => T.BufferGeometry) {
		if (!shapes.has(id)) shapes.set(id, fn());
		return shapes.get(id)!;
	}
	function box(
		g: G,
		c: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		r = 0.035,
	) {
		const s = geometry([w, h, d, r].join(), () =>
			r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
		);
		return mesh(g, s, c, x, y, z);
	}
	function cyl(
		g: G,
		c: number,
		x: number,
		y: number,
		z: number,
		r: number,
		h: number,
		axis = "y",
		n = 32,
	) {
		const m = mesh(
			g,
			geometry("c" + n, () => new T.CylinderGeometry(1, 1, 1, n)),
			c,
			x,
			y,
			z,
		);
		m.scale.set(r, h, r);
		if (axis === "z") m.rotation.x = pi / 2;
		if (axis === "x") m.rotation.z = pi / 2;
		return m;
	}
	function ring(
		g: G,
		c: number,
		x: number,
		y: number,
		z: number,
		r: number,
		t: number,
	) {
		return mesh(
			g,
			geometry("r" + [r, t], () => new T.TorusGeometry(r, t, 10, 56)),
			c,
			x,
			y,
			z,
		);
	}
	function pipe(g: G, c: number, r: number, ...points: number[][]) {
		const curve = new T.CatmullRomCurve3(
			points.map(([x, y, z]) => new V(x, y, z)),
		);
		return mesh(g, new T.TubeGeometry(curve, 40, r, 10, false), c, 0, 0, 0);
	}
	function plate(
		g: G,
		text: string,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		bg = "#14283e",
		fg = "#fff4d4",
	) {
		const canvas = document.createElement("canvas");
		canvas.width = 512;
		canvas.height = Math.round((512 * h) / w);
		const ctx = canvas.getContext("2d")!;
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, 512, canvas.height);
		ctx.fillStyle = fg;
		ctx.font = "900 " + canvas.height * 0.76 + "px Arial";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(text, 256, canvas.height * 0.53, 470);
		const map = new T.CanvasTexture(canvas);
		map.colorSpace = T.SRGBColorSpace;
		map.anisotropy = 8;
		const m = new T.Mesh(
			new T.PlaneGeometry(w, h),
			new T.MeshBasicMaterial({ map }),
		);
		m.position.set(x, y, z);
		g.add(m);
		return m;
	}
	function shade(g: G, w: number, d: number, y: number) {
		const canvas = document.createElement("canvas");
		canvas.width = canvas.height = 128;
		const ctx = canvas.getContext("2d")!;
		ctx.filter = "blur(10px)";
		ctx.fillRect(19, 19, 90, 90);
		const m = new T.Mesh(
			new T.PlaneGeometry(w * 1.45, d * 1.45),
			new T.MeshBasicMaterial({
				map: new T.CanvasTexture(canvas),
				transparent: true,
				opacity: 0.36,
				depthWrite: false,
				color: ink,
			}),
		);
		m.rotation.x = -pi / 2;
		m.position.y = y;
		g.add(m);
	}
	function base(g: G, w: number, d: number, title: string) {
		shade(g, w, d, 0.006);
		shade(g, w * 0.82, d * 0.66, 0.542);
		box(g, ink, 0, 0.1, 0, w, 0.2, d, 0.09);
		box(g, blue, 0, 0.24, 0, w - 0.08, 0.17, d - 0.08, 0.07);
		box(g, navy, 0, 0.39, 0, w - 0.26, 0.2, d - 0.26);
		box(g, steel, 0, 0.51, 0, w - 0.24, 0.05, d - 0.24);
		const width = Math.min(w - 0.34, 2.49);
		box(g, steel, 0, 0.278, d / 2, width, 0.342, 0.078, 0.034);
		box(g, ink, 0, 0.278, d / 2 + 0.04, width - 0.04, 0.3, 0.031, 0.022);
		plate(g, title, 0, 0.278, d / 2 + 0.058, width - 0.283, 0.242);
		for (const side of pair)
			fitting(g, side * (width / 2 - 0.098), 0.278, d / 2 + 0.055, 0.039);
		for (const i of pair)
			for (const j of pair) {
				cyl(g, ink, i * (w / 2 - 0.32), 0.55, j * (d / 2 - 0.32), 0.105, 0.04);
				cyl(
					g,
					steel,
					i * (w / 2 - 0.32),
					0.59,
					j * (d / 2 - 0.32),
					0.072,
					0.06,
					"y",
					6,
				);
			}
	}
	function beacon(g: G, x: number, y: number, z: number) {
		cyl(g, ink, x, y + 0.08, z, 0.125, 0.16);
		cyl(g, brass, x, y + 0.28, z, 0.103, 0.25);
		cyl(g, cream, x, y + 0.397, z, 0.085, 0.028);
		for (let i = 0; i < 3; i++)
			ring(g, steel, x, y + 0.18 + i * 0.095, z, 0.107, 0.009).rotation.x =
				pi / 2;
		for (let i = 0; i < 4; i++)
			cyl(
				g,
				ink,
				x + 0.106 * Math.cos((pi * i) / 2),
				y + 0.283,
				z + 0.106 * Math.sin((pi * i) / 2),
				0.011,
				0.269,
			);
		cyl(g, navy, x, y + 0.42, z, 0.105, 0.038);
	}
	function belt(
		g: G,
		x: number,
		z: number,
		length: number,
		angle = 0,
		travel?: (p: number) => number,
	) {
		const b = group(g, x, 0, z);
		b.rotation.y = angle;
		shade(b, length * 0.73, 1.4, 0.005);
		const count = Math.round(length / 0.24);
		for (const j of pair) {
			box(b, navy, 0, 0.874, j * 0.65, length, 0.22, 0.115, 0.025);
			box(b, steel, 0, 0.992, j * 0.65, length, 0.037, 0.12);
			for (let a = -length / 2 + 0.45; a < length / 2; a += 2) {
				box(b, blue, a, 0.43, j * 0.58, 0.15, 0.8, 0.14);
				box(b, ink, a, 0.07, j * 0.58, 0.38, 0.14, 0.33);
				box(b, brass, a, 0.65, j * 0.652, 0.18, 0.13, 0.04);
			}
		}
		for (let i = 0; i < count; i++) {
			const ax = ((i + 0.5) * length) / count - length / 2;
			if (i % 4 === 0) {
				const stripe = group(b, ax, 0.947, 0);
				box(stripe, 0x59c7ae, 0, 0.109, 0, 0.024, 0.005, 1.16, 0);
				motions.push((p, r, f) => {
					if (travel) {
						stripe.rotation.z = -travel(p) / 0.11;
						return;
					}
					if (!r) {
						stripe.rotation.z = 0;
						return;
					}
					const m = f
						? track({
								phase: f.phase,
								hasLane: f.hasLane,
								dwell: f.cache.total > 0,
							})
						: { main: p * length, north: 0, south: 0 };
					const distance =
						angle && z === -0.2
							? x < 4
								? m.north
								: -m.south
							: z === -1.35
								? f?.hasLane
									? 2.78 * smooth(((f?.phase ?? p) - 0.673) / 0.082)
									: 0
								: m.main;
					stripe.rotation.z = -distance / 0.11;
				});
			}
			for (const j of pair)
				cyl(b, steel, ax, 0.947, j * 0.54, 0.111, 0.048, "z", 20);
			cyl(b, i % 4 === 0 ? 0x23867e : jade, ax, 0.947, 0, 0.11, 1.22, "z", 16);
			for (const j of pair) {
				cyl(b, steel, ax, 0.92, j * 0.71, 0.057, 0.045, "z", 10);
				cyl(b, ink, ax, 0.92, j * 0.736, 0.026, 0.02, "z", 6);
			}
		}
	}
	function gear(g: G, x: number, y: number, z: number, r: number, n: number) {
		const hub = group(g, x, y, z);
		const rim = mesh(
			hub,
			geometry("spur" + [r, n], () => spur(r, n, 0.116)),
			n === 13 ? steel : brass,
			0,
			0,
			0,
		);
		if (n === 24) rim.rotation.z = pi / 6;
		// Turned lands remain concentric as the web rotates.
		const track = r * (1 - 2.4 / n - 0.065);
		const trim = n === 13 ? navy : 0x904818;
		for (const face of pair) {
			ring(hub, trim, 0, 0, face * 0.064, track, 0.009 * r);
			ring(
				hub,
				n === 13 ? steel : 0xffcd71,
				0,
				0,
				face * 0.064,
				track - 0.034 * r,
				0.013 * r,
			);
			ring(hub, trim, 0, 0, face * 0.064, 0.307 * r, 0.012 * r);
		}
		const shoulder = 0.23 * r;
		cyl(hub, ink, 0, 0, 0, shoulder * 1.32, 0.204, "z");
		cyl(hub, steel, 0, 0, 0.109, shoulder, 0.056, "z");
		ring(hub, brass, 0, 0, 0.14, shoulder * 0.82, 0.012);
		cyl(hub, navy, 0, 0, 0.15, r * 0.132, 0.045, "z", 6);
		cyl(hub, steel, 0, 0, 0.182, r * 0.072, 0.03, "z", 12);
		for (let i = 0; i < (n >= 20 ? 6 : 5); i++) {
			const a = (2 * pi * i) / (n >= 20 ? 6 : 5) + (n === 24 ? pi / 6 : 0);
			const d = track;
			const radius = (track + 0.255 * r) / 2;
			box(
				hub,
				trim,
				Math.cos(a) * radius,
				Math.sin(a) * radius,
				0.064,
				track - 0.41 * r,
				0.065 * r,
				0.009,
				0.004,
			).rotation.z = a;
			cyl(
				hub,
				steel,
				Math.cos(a) * d,
				Math.sin(a) * d,
				0.072,
				0.045 * r,
				0.018,
				"z",
				16,
			);
			cyl(
				hub,
				ink,
				Math.cos(a) * d,
				Math.sin(a) * d,
				0.082,
				r * 0.023,
				0.018,
				"z",
				6,
			);
		}
		return hub;
	}
	function fitting(g: G, x: number, y: number, z: number, r: number) {
		cyl(g, ink, x, y, z, r, 0.034, "z");
		cyl(g, steel, x, y, z + 0.027, r * 0.78, 0.034, "z", 6);
		cyl(g, navy, x, y, z + 0.047, r * 0.355, 0.01, "z", 6);
	}
	function press(g: G, title?: string) {
		base(g, 3.55, 3.12, title ?? "01    /    API PRESS");
		for (const j of pair) {
			box(g, navy, j * 1.18, 2.13, -0.92, 0.48, 3.22, 0.5, 0.08);
			box(g, blue, j * 1.18, 1.12, -0.92, 0.68, 1.15, 0.72);
			box(g, navy, j * 1.18, 3.43, -0.05, 0.45, 0.56, 2.34);
			for (const z of [-0.72, 0.84]) {
				cyl(g, steel, j * 1.09, 1.97, z, 0.084, 2.91);
				for (const y of [0.64, 3.1]) {
					cyl(g, ink, j * 1.09, y, z, 0.18, 0.2);
					cyl(g, brass, j * 1.09, y + 0.116, z, 0.16, 0.05);
				}
			}
			pipe(
				g,
				brass,
				0.052,
				[j * 1.46, 1, -0.82],
				[j * 1.6, 1.4, -0.82],
				[j * 1.6, 3.54, -0.82],
				[j * 1.48, 3.93, -0.82],
				[j * 0.78, 3.93, -0.82],
			);
			for (const y of [1.56, 2.4, 3.22])
				box(g, blue, j * 1.5, y, -0.82, 0.36, 0.095, 0.18);
		}
		for (const i of pair) {
			const panel = group(g, i * 1.535, 3.6, 0);
			panel.rotation.y = (i * pi) / 2;
			box(panel, blue, 0, 0, 0, 1.75, 0.63, 0.06);
			for (let j = 0; j < 8; j++)
				box(panel, ink, -0.69 + j * 0.119, 0, 0.038, 0.06, 0.39, 0.022);
			cyl(panel, ink, 0.502, 0, 0.04, 0.26, 0.14, "z");
			cyl(panel, cream, 0.502, 0, 0.116, 0.208, 0.028, "z");
			for (let j = -3; j <= 3; j++)
				box(
					panel,
					navy,
					0.502 + 0.165 * Math.sin(j * 0.59),
					0.165 * Math.cos(j * 0.59),
					0.133,
					0.024,
					0.044,
					0.01,
					0,
				).rotation.z = -j * 0.59;
			const pointer = group(panel, 0.502, 0, 0.14);
			box(pointer, red, 0, 0.058, 0, 0.023, 0.183, 0.018);
			cyl(panel, navy, 0.502, 0, 0.158, 0.031, 0.017, "z");
			motions.push((p, _r, f) => {
				const pose = stroke(title ? p : f?.api ? f.phase : 0);
				pointer.rotation.z = 1.35 - (2.62 * (2.65 - pose.height)) / 0.68;
			});
			for (const k of pair)
				for (const h of pair)
					cyl(panel, steel, k * 0.81, h * 0.247, 0.043, 0.03, 0.028, "z", 6);
		}
		// Oil metering block on the operator side.
		box(g, ink, 1.293, 2.453, -1.22, 0.52, 1.12, 0.346);
		for (const y of [2.002, 2.91]) {
			box(g, steel, 1.309, y, -1.217, 0.609, 0.103, 0.409);
		}
		for (const i of [-1, 0, 1]) {
			const x = 1.319 + i * 0.183;
			cyl(g, brass, x, 2.45, -1.411, 0.058, 0.84);
			for (const y of [2.074, 2.78])
				cyl(g, navy, x, y, -1.41, 0.075, 0.083, "y", 6);
			pipe(
				g,
				steel,
				0.038,
				[x, 2.91, -1.41],
				[x, 3.174, -1.41],
				[x, 3.358, -1.27],
				[x, 3.36, -0.987],
			);
		}
		box(g, navy, 0, 3.6, 0, 3.05, 0.85, 2.18, 0.12);
		box(g, jade, 0, 4.05, 0, 3.08, 0.18, 2.2, 0.065);
		// Fin-cooled drive with separate reduction stage, saddle and output bearing.
		box(g, blue, -1.385, 4.013, 0, 0.88, 0.173, 1.862, 0.05);
		for (const j of pair)
			box(g, navy, -1.573, 3.913, j * 0.704, 0.378, 0.194, 0.136).rotation.z =
				0.52;
		const motor = group(g, -1.24, 3.63 + drivePitch * 31, 0);
		box(motor, navy, 0, -0.44, 0, 1.05, 0.16, 1.78);
		box(motor, steel, 0, -0.33, 0, 0.77, 0.13, 1.52);
		cyl(motor, blue, 0, 0, 0, 0.36, 1.62, "z", 48);
		for (let i = 0; i < 20; i++) {
			const a = (i * pi) / 10;
			box(
				motor,
				steel,
				0.37 * Math.sin(a),
				0.37 * Math.cos(a),
				0,
				0.045,
				0.087,
				1.33,
				0.012,
			).rotation.z = -a;
		}
		for (const j of pair) {
			cyl(motor, navy, 0, 0, j * 0.77, 0.425, 0.135, "z");
			cyl(motor, brass, 0, 0, j * 0.847, 0.37, 0.035, "z");
			cyl(motor, blue, 0, 0, j * 0.897, 0.338, 0.085, "z");
		}
		for (let i = 0; i < 8; i++)
			fitting(
				motor,
				0.267 * Math.cos((i * pi) / 4),
				0.267 * Math.sin((i * pi) / 4),
				0.95,
				0.043,
			);
		cyl(motor, steel, 0, 0, 1.128, 0.114, 0.384, "z");
		const drive = gear(motor, 0, 0, 1.33, drivePitch * 18, 18);
		box(g, navy, 0.44, 4.155, -0.08, 1.54, 0.086, 1.57);
		// Axial cooling impeller below a wire finger guard.
		const fan = group(g, 0.44, 4.2, -0.08);
		cyl(fan, ink, 0, 0, 0, 0.709, 0.034, "y", 72);
		const rotor = group(fan, 0, 0.073);
		for (let i = 0; i < 9; i++) {
			const blade = group(rotor);
			blade.rotation.y = (2 * pi * i) / 9;
			const vane = box(
				blade,
				blue,
				0.363,
				0,
				0.078,
				0.491,
				0.033,
				0.192,
				0.016,
			);
			vane.rotation.set(0.32, -0.25, 0);
		}
		cyl(rotor, steel, 0, 0, 0, 0.19, 0.141);
		cyl(rotor, brass, 0, 0.086, 0, 0.111, 0.066, "y", 6);
		for (let i = 0; i < 6; i++)
			ring(
				fan,
				i === 5 ? brass : steel,
				0,
				0.155,
				0,
				0.217 + 0.09 * i,
				i === 5 ? 0.028 : 0.011,
			).rotation.x = pi / 2;
		for (const j of pair) {
			box(fan, navy, 0, 0.181, 0, 1.92, 0.034, 0.046).rotation.y = (j * pi) / 4;
			for (const k of pair) {
				cyl(fan, blue, j * 0.676, 0.082, k * 0.676, 0.074, 0.19);
				cyl(fan, steel, j * 0.676, 0.195, k * 0.676, 0.049, 0.043, "y", 6);
			}
		}
		cyl(fan, navy, 0, 0.203, 0, 0.146, 0.048);
		cyl(fan, steel, 0, 0.24, 0, 0.084, 0.034, "y", 6);

		for (const j of pair) {
			pipe(
				g,
				brass,
				0.04,
				[-0.89, 4.65, j * 0.47],
				[-0.64, 4.65, j * 0.47],
				[-0.506, 4.53, j * 0.47],
				[-0.508, 4.12, j * 0.47],
			);
			cyl(g, steel, -0.51, 4.22, j * 0.47, 0.089, 0.144, "y", 6);
			cyl(g, brass, -0.51, 4.307, j * 0.47, 0.065, 0.042);
		}
		beacon(g, 1.34, 4.12, -0.57);
		cyl(g, steel, 0, 3.63, 1.17, 0.29, 0.38, "z");
		const wheel = gear(g, 0, 3.63, 1.33, drivePitch * 24, 24);
		const small = gear(g, -1.24, 3.63, 1.33, drivePitch * 13, 13);
		cyl(g, steel, -1.24, 3.63, 1.16, 0.2, 0.35, "z");
		for (let i = 0; i < 4; i++)
			box(g, steel, 1.13, 3.42 + i * 0.12, 1.1, 0.45, 0.046, 0.05);
		const ram = group(g);
		box(ram, blue, 0, 0, 0, 2.48, 0.32, 2, 0.07);
		box(ram, brass, 0, -0.19, 0, 2.35, 0.135, 1.92);
		box(ram, ink, 0, -0.31, 0, 1.55, 0.14, 1.2);
		box(ram, jade, 0, 0, 1.16, 0.72, 0.31, 0.43);
		for (const j of pair)
			for (const k of [-0.72, 0.84])
				cyl(ram, navy, j * 1.09, 0, k, 0.157, 0.47);
		for (let i = -4; i <= 4; i++)
			box(
				ram,
				navy,
				i * 0.237,
				-0.19,
				0.969,
				0.095,
				0.133,
				0.015,
				0,
			).rotation.z = -0.48;
		for (const j of pair) {
			box(g, blue, j * 1.09, 3.175, 0.84, 0.452, 0.167, 0.417);
			cyl(g, steel, j * 1.09, 2.988, 0.84, 0.152, 0.054);
			for (const k of pair) {
				cyl(g, navy, j * 1.09 + k * 0.127, 0.575, 0.84, 0.051, 0.055, "y", 6);
				cyl(g, steel, j * 1.09 + k * 0.127, 0.604, 0.84, 0.027, 0.018);
			}
			for (const h of [1.28, 2.63]) {
				cyl(g, steel, j * 1.6, h, -0.82, 0.078, 0.085, "y", 6);
				cyl(g, ink, j * 1.6, h + 0.064, -0.82, 0.063, 0.033);
			}
		}
		const rod = group(g);
		box(rod, steel, 0, -0.66, 0, 0.156, 1.32, 0.102);
		box(rod, blue, 0, -0.66, 0.055, 0.055, 1.01, 0.01);
		for (const y of [0, -1.32]) {
			cyl(rod, ink, 0, y, 0, 0.153, 0.194, "z");
			ring(rod, steel, 0, y, 0.099, 0.13, 0.017);
			cyl(rod, brass, 0, y, 0.094, 0.105, 0.083, "z", 6);
			cyl(rod, navy, 0, y, 0.141, 0.061, 0.018, "z");
			cyl(rod, steel, 0, y, 0.153, 0.046, 0.017, "z");
			box(rod, ink, 0, y, 0.163, 0.068, 0.014, 0.005, 0.002).rotation.z = 0.73;
		}
		box(wheel, brass, 0, 0.211, 0.098, 0.166, 0.331, 0.092);
		cyl(wheel, steel, 0, 0.34, 0.2, 0.089, 0.33, "z");
		// Balance weights bolt to the web opposite the throw.
		for (const j of pair) {
			const bridge = group(wheel, j * 0.093, -0.331, 0.055);
			bridge.rotation.z = (j * pi) / 12;
			box(bridge, brass, 0, 0, 0, 0.179, 0.312, 0.039, 0.019);
			const mass = group(wheel, j * 0.112, -0.39, 0.1);
			mass.rotation.z = (j * pi) / 12;
			box(mass, navy, 0, 0, 0, 0.181, 0.165, 0.073, 0.032);
			for (const side of pair) fitting(mass, side * 0.052, 0, 0.039, 0.036);
		}
		const coils: T.Mesh[] = [];
		for (const j of pair) {
			const points = Array.from(
				{ length: 169 },
				(_, i) =>
					new V(
						0.123 * Math.cos((i * pi) / 12),
						i / 168,
						0.123 * Math.sin((i * pi) / 12),
					),
			);
			const coil = mesh(
				g,
				new T.TubeGeometry(
					new T.CatmullRomCurve3(points),
					168,
					0.015,
					7,
					false,
				),
				steel,
				j * 1.09,
				0.79,
				0.84,
			);
			coils.push(coil);
			for (const y of [-0.234, 0.234])
				cyl(ram, brass, j * 1.09, y, 0.84, 0.165, 0.046);
			box(ram, steel, j * 0.697, 0.02, 1, 0.435, 0.145, 0.044);
			for (const k of pair)
				fitting(ram, j * 0.697 + k * 0.133, 0.02, 1.03, 0.051);
			for (const y of [3.301, 3.91]) fitting(g, j * 1.44, y, 1.084, 0.061);
		}
		cyl(ram, steel, 0, 0, 1.44, 0.1, 0.44, "z");
		motions.push((p, _run, f) => {
			const crank = stroke(title ? p : f?.api ? f.phase : 0);
			wheel.rotation.z = crank.angle;
			small.rotation.z = crank.pinion;
			drive.rotation.z = pi / 36 + (crank.angle * 24) / 18;
			rotor.rotation.y = drive.rotation.z * 2;
			rod.position.set(crank.x, crank.y, 1.64);
			rod.rotation.z = crank.tilt;
			ram.position.y = crank.height;
			for (const coil of coils) coil.scale.y = crank.height - 1.04;
		});
	}
	function carousel(g: G, title?: string) {
		base(g, 3.48, 3.94, title ?? "02    /    CACHE");
		for (const j of pair) {
			box(g, navy, j * 1.35, 0.95, 1.1, 0.38, 0.83, 0.42);
			box(g, blue, j * 1.35, 1.38, 1.1, 0.4, 0.11, 0.44);
			cyl(g, steel, j * 1.35, 1.52, 1.1, 0.096, 0.23);
			cyl(g, brass, j * 1.35, 1.65, 1.1, 0.127, 0.085);
			for (let i = 0; i < 3; i++)
				box(g, ink, j * 1.35, 0.77 + i * 0.116, 1.317, 0.23, 0.052, 0.02);
			pipe(
				g,
				jade,
				0.04,
				[j * 1.35, 1.18, 1.14],
				[j * 1.52, 1.05, 1.14],
				[j * 1.57, 0.7, 1.14],
				[j * 1.57, 0.61, 0.33],
				[j * 1.36, 0.66, 0.33],
			);
		}
		for (const j of pair) {
			box(g, steel, j * 1.35, 1.25, 1.328, 0.285, 0.134, 0.032);
			cyl(g, ink, j * 1.35, 1.24, 1.351, 0.059, 0.039, "z");
			cyl(g, j === 1 ? brass : mint, j * 1.35, 1.24, 1.375, 0.037, 0.028, "z");
			box(g, navy, j * 1.35, 0.68, 0.33, 0.235, 0.254, 0.226);
			for (const k of pair)
				cyl(g, steel, j * 1.35 + k * 0.126, 1.44, 1.1, 0.03, 0.061, "y", 6);
		}
		for (const j of pair) {
			const x = j * 1.35;
			cyl(g, navy, x, 1.525, 1.1, 0.122, 0.057);
			cyl(g, steel, x, 1.711, 1.1, 0.079, 0.052, "y", 6);
			box(g, ink, x, 0.566, 1.1, 0.479, 0.079, 0.528);
			for (const k of pair) fitting(g, x + k * 0.112, 1.051, 1.317, 0.031);
		}
		const gate = group(g, 1.35, 1.65, 1.1);
		box(gate, brass, 0, 0, -0.88, 0.104, 0.085, 1.82);
		for (let k = 0; k < 9; k++)
			box(gate, ink, 0, 0.054, -0.17 - k * 0.19, 0.11, 0.012, 0.09, 0);
		const signals = ["hit", "miss", "unknown", "write", "delete", "error"].map(
			(kind, i) => {
				const panel = group(g, 0, 0.817, 1.428);
				box(panel, ink, 0, 0, 0, 1.38, 0.398, 0.101);
				plate(
					panel,
					["HIT", "MISS", "GET ?", "STORE", "DELETE", "FAULT"][i],
					0,
					0,
					0.053,
					1.31,
					0.339,
					i === 5 ? "#ac2818" : i === 1 ? "#885519" : "#15564f",
				);
				return { kind, panel };
			},
		);
		motions.push((_p, _r, f) => {
			gate.rotation.y = (-pi / 2) * (1 - (f?.gate ?? 0));
			for (const { panel, kind } of signals) panel.visible = f?.kind === kind;
		});
		for (const sign of pair) {
			box(g, blue, sign * 0.51, 0.576, 1.427, 0.086, 0.18, 0.079);
			box(g, steel, sign * 0.51, 0.541, 1.427, 0.145, 0.066, 0.19);
		}
		const stand = group(g, 0, 0, -1.23);
		for (const i of pair) {
			box(stand, navy, i * 1.35, 2.15, -0.28, 0.235, 3.26, 0.37);
			for (const y of [0.78, 2.2, 3.46])
				box(stand, brass, i * 1.35, y, -0.28, 0.26, 0.09, 0.4);
			pipe(
				stand,
				steel,
				0.053,
				[i * 1.35, 0.95, -0.42],
				[i * 1.35, 0.99, -1],
				[i * 1.35, 3.52, -1],
				[i * 1.35, 3.62, -0.42],
			);
		}
		box(stand, blue, 0, 3.8, -0.28, 2.95, 0.24, 0.52);
		cyl(stand, ink, 0, 2.8, 0, 0.26, 2.31);
		cyl(stand, navy, 0, 3.68, 0, 1.28, 0.17, "y", 64);
		cyl(stand, jade, 0, 3.8, 0, 1.18, 0.12, "y", 64);
		// Vertical index drive. The rotating crown is keyed to the tray spindle.
		cyl(stand, navy, 0, 3.946, 0, 0.45, 0.17);
		cyl(stand, steel, 0, 4.061, 0, 0.254, 0.128);
		for (const radius of [0.853, 1.119, 1.249]) {
			ring(
				stand,
				radius > 1.2 ? steel : brass,
				0,
				radius > 1.2 ? 3.75 : 3.866,
				0,
				radius,
				0.014,
			).rotation.x = pi / 2;
		}
		for (let i = 0; i < 48; i++) {
			const a = (pi * i) / 24;
			if (i % 2)
				box(
					stand,
					navy,
					0.98 * Math.sin(a),
					3.868,
					0.98 * Math.cos(a),
					0.017,
					0.016,
					0.065,
					0.005,
				).rotation.y = a;
			if (i % 4 === 0)
				cyl(
					stand,
					steel,
					1.146 * Math.sin(a),
					3.865,
					1.146 * Math.cos(a),
					0.027,
					0.025,
					"y",
					6,
				);
		}
		const crown = group(stand, 0, 4.18, 0);
		crown.rotation.x = -pi / 2;
		const crownGear = gear(crown, 0, 0, 0, 0.768, 32);
		const index = group(stand, 1.128, 4.18, 0);
		index.rotation.x = -pi / 2;
		const driver = gear(index, 0, 0, 0, 0.36, 15);
		box(stand, navy, 1.19, 3.863, -0.07, 0.584, 0.237, 0.689);
		cyl(stand, steel, 1.128, 4.01, 0, 0.194, 0.242);
		for (let i = 0; i < 24; i++) {
			const a = (i * pi) / 12;
			const mark = box(
				stand,
				i % 4 === 0 ? brass : steel,
				0.978 * Math.sin(a),
				3.874,
				0.978 * Math.cos(a),
				i % 4 === 0 ? 0.074 : 0.031,
				0.032,
				i % 4 === 0 ? 0.196 : 0.1,
				0.009,
			);
			mark.rotation.y = a;
		}
		for (const j of pair) {
			for (const d of [0.27, 0.93])
				cyl(stand, steel, -d, 3.94, -0.28, 0.055, 0.071, "y", 6);
			cyl(stand, ink, 1.35 * j, 3.913, -0.28, 0.089, 0.069, "y", 6);
		}
		beacon(stand, -1.27, 3.93, -0.24);
		for (const j of pair) {
			cyl(stand, navy, j * 1.35, 0.67, -0.28, 0.192, 0.24);
			cyl(stand, steel, j * 1.35, 0.82, -0.28, 0.19, 0.045);
		}
		const drum = group(stand, 0, 0.135);
		drum.scale.y = 0.998;
		for (const y of [1.67, 3.36]) {
			cyl(drum, navy, 0, y, 0, 1.19, 0.17, "y", 64);
			cyl(drum, brass, 0, y + 0.096, 0, 1.2, 0.047, "y", 64);
		}
		for (let i = 0; i < 6; i++) {
			const tray = group(drum);
			tray.rotation.y = (i * pi) / 3;
			box(tray, blue, 0, 2.55, 0.66, 1.04, 1.55, 0.59);
			for (const j of pair)
				cyl(tray, steel, j * 0.542, 2.54, 0.916, 0.037, 1.65);
			box(tray, ink, 0, 2.54, 0.976, 0.93, 1.35, 0.05);
			const drawer = group(tray);
			box(
				drawer,
				i % 2 ? jade : 0x19947f,
				0,
				2.53,
				0.918,
				0.83,
				1.22,
				0.323,
				0.055,
			);
			box(drawer, brass, 0, 2.67, 1.079, 0.624, 0.489, 0.021, 0.009);
			for (const j of pair) {
				cyl(drawer, navy, j * 0.205, 2.14, 1.092, 0.069, 0.025, "z");
				for (const h of [1.96, 3.135])
					cyl(tray, brass, j * 0.542, h, 0.916, 0.054, 0.109);
				fitting(drawer, j * 0.31, 2.014, 1.083, 0.035);
			}
			plate(drawer, "0" + (i + 1), 0, 2.67, 1.092, 0.56, 0.43);
			box(drawer, steel, 0, 2.14, 1.163, 0.47, 0.063, 0.054);
			for (const j of pair) {
				cyl(drawer, steel, j * 0.205, 2.14, 1.117, 0.041, 0.112, "z");
				box(drawer, steel, j * 0.384, 2.525, 0.677, 0.042, 1.03, 0.41);
				box(tray, navy, j * 0.417, 2.52, 0.86, 0.044, 0.929, 0.358);
				box(drawer, ink, j * 0.312, 2.985, 1.081, 0.059, 0.064, 0.018);
			}
			for (let k = -2; k <= 2; k++)
				box(drawer, ink, k * 0.107, 2.345, 1.079, 0.064, 0.038, 0.018, 0.008);
			box(drawer, cream, 0, 2.96, 0.692, 0.636, 0.218, 0.25);
			for (let j = 0; j < 5; j++)
				box(
					drawer,
					brass,
					-0.24 + j * 0.119,
					3.073,
					0.67,
					0.038,
					0.01,
					0.146,
					0,
				);
			for (const j of pair)
				cyl(drawer, steel, j * 0.312, 3.037, 1.08, 0.035, 0.033, "z", 6);
			if (!i)
				motions.push((_p, _r, f) => {
					drawer.position.z = 0.41 * (f?.drawer ?? 0) - 0.105 * (f?.write ?? 0);
				});
		}
		motions.push((p, _r, f) => {
			const u = f ? f.cache.u : title ? smooth((p - 0.28) / 0.18) : 0;
			drum.rotation.y = f
				? f.kind === "hit"
					? 0
					: ((f.cache.completed + smooth(u)) * pi) / 3
				: title
					? ((2 * pi) / 3) * (1 - u)
					: 0;
			crownGear.rotation.z = drum.rotation.y;
			driver.rotation.z = (-drum.rotation.y * 32) / 15;
		});
	}
	function batch() {
		root.traverse((g) => {
			if (g instanceof T.Mesh) return;
			const sets = new Map<string, T.Mesh[]>();
			for (const m of g.children)
				if (m instanceof T.Mesh && !m.material.map) {
					const k = m.geometry.uuid + m.material.uuid;
					const list = sets.get(k) ?? [];
					list.push(m);
					sets.set(k, list);
				}
			for (const list of sets.values())
				if (list.length > 1) {
					const inst = new T.InstancedMesh(
						list[0].geometry,
						list[0].material,
						list.length,
					);
					list.forEach((m, i) => {
						m.updateMatrix();
						inst.setMatrixAt(i, m.matrix);
						g.remove(m);
					});
					inst.castShadow = inst.receiveShadow = true;
					g.add(inst);
				}
		});
	}
	function floor(w: number, d: number) {
		box(root, 0xd4cebf, 0, -0.112, 0, w, 0.055, d);
		box(root, 0xc0b9aa, 0, -0.22, 0, w + 0.14, 0.29, d + 0.14, 0.14);
		for (let i = 0.5; i < w; i++)
			for (let j = 0.5; j < d; j++)
				box(
					root,
					0xd1cabe,
					i - w / 2,
					-0.056,
					j - d / 2,
					0.994,
					0.11,
					0.994,
					0.006,
				);
	}
	function parcel(g: G) {
		box(g, 0xf36a20, 0, 0.26, 0, 0.78, 0.52, 0.62, 0.036);
		box(g, brass, 0, 0.27, 0, 0.2, 0.53, 0.635, 0.009);
		plate(g, "BF", 0.202, 0.31, 0.315, 0.235, 0.17);
		box(g, cream, -0.213, 0.528, 0, 0.179, 0.016, 0.37, 0.008);
		for (let k = 0; k < 9; k++)
			box(
				g,
				ink,
				-0.213,
				0.539,
				k * 0.034 - 0.142,
				0.122,
				0.007,
				k % 3 === 0 ? 0.021 : 0.012,
				0,
			);
		box(g, ink, 0, 0.537, 0.008, 0.198, 0.003, 0.012, 0);
		ring(g, 0xff8521, 0, 0.012, 0, 0.525, 0.038).rotation.x = pi / 2;
	}
	return {
		shade,
		fitting,
		root,
		group,
		box,
		plate,
		cyl,
		ring,
		gear,
		pipe,
		beacon,
		base,
		press,
		belt,
		carousel,
		floor,
		parcel,
		batch,
		motions,
	};
}
