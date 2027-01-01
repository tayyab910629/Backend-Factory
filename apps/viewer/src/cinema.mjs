import { transit } from "./transit.mjs";
import { selector } from "./decision.mjs";
import { furnish } from "./workspace.mjs";
import { makeDesk, accessory } from "./desk.mjs";
import { interior, workstation } from "./interiors.mjs";
import { handheld } from "./handheld.mjs";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const deg = Math.PI / 180,
	up = vec(0, 1, 0);
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const ease = (x) => x * x * (3 - 2 * x);
const phase = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
function newScene(spec, environment) {
	const world = new T.Scene(),
		motion = [],
		matCache = new Map(),
		shapes = new Map();
	const mat = (color, metal = 0, rough = 0.48) => {
		const id = color + ":" + metal + ":" + rough;
		if (!matCache.has(id))
			matCache.set(
				id,
				new T.MeshStandardMaterial({
					color,
					metalness: metal,
					roughness: rough,
				}),
			);
		return matCache.get(id);
	};
	const geometry = (id, f) => {
		if (!shapes.has(id)) shapes.set(id, f());
		return shapes.get(id);
	};
	const add = (group, obj, x, y, z) => {
		group.add(obj);
		obj.position.set(x, y, z);
		return obj;
	};
	const group = (g, x, y, z) => add(g, new T.Group(), x, y, z);
	function mesh(g, geo, m, x, y, z) {
		const o = add(
			g,
			new T.Mesh(geo, typeof m === "string" ? mat(m) : m),
			x,
			y,
			z,
		);
		o.castShadow = o.receiveShadow = true;
		return o;
	}
	const ball = (g, x, y, z, w, h, d, m) => {
		const o = mesh(
			g,
			geometry("sphere", () => new T.SphereGeometry(1, 24, 16)),
			m,
			x,
			y,
			z,
		);
		o.scale.set(w, h, d);
		return o;
	};
	const box = (g, x, y, z, w, h, d, m, r = 4) =>
		mesh(
			g,
			geometry(
				[w, h, d, r].join(),
				() => new RoundedBoxGeometry(w, h, d, 2, r),
			),
			m,
			x,
			y,
			z,
		);
	const cylinder = (g, x, y, z, a, b, h, m) =>
		mesh(
			g,
			geometry(
				"c" + [a, b, h].join(),
				() => new T.CylinderGeometry(a, b, h, 28),
			),
			m,
			x,
			y,
			z,
		);
	const rod = (g, a, b, r, m) => {
		const o = cylinder(g, 0, 0, 0, r, r, 1, m);
		function set(start, end) {
			const axis = end.clone().sub(start);
			o.scale.y = axis.length();
			o.position.lerpVectors(start, end, 0.5);
			if (o.scale.y) o.quaternion.setFromUnitVectors(up, axis.normalize());
		}
		set(a, b);
		o.setEnds = set;
		return o;
	};
	const sweep = (g, points, r, m) =>
		mesh(
			g,
			new T.TubeGeometry(
				new T.CatmullRomCurve3(points.map((p) => vec(...p))),
				18,
				r,
				9,
				false,
			),
			m,
			0,
			0,
			0,
		);
	function texture(w, h, paint) {
		const c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		paint(c.getContext("2d"), w, h);
		const map = new T.CanvasTexture(c);
		map.colorSpace = T.SRGBColorSpace;
		return map;
	}
	const sky = texture(16, 512, (g, w, h) => {
		const fill = g.createLinearGradient(0, 0, 0, h);
		fill.addColorStop(0, spec.sky);
		fill.addColorStop(0.64, spec.horizon);
		fill.addColorStop(1, spec.horizon);
		g.fillStyle = fill;
		g.fillRect(0, 0, w, h);
	});
	world.background = sky;
	world.environment = environment;
	world.environmentIntensity = spec.desk ? 0.57 : 0.44;
	if (spec.desk) {
		const rim = new T.PointLight(
			spec.room === "archive" ? "#ffbf79" : "#94deff",
			92000,
			680,
			2,
		);
		add(world, rim, 170, 278, -134);
	}
	// Brushed floor tiles with a restrained satin reflection.
	const stone = texture(512, 512, (g, w, h) => {
		g.fillStyle = spec.floor;
		g.fillRect(0, 0, w, h);
		g.fillStyle = "#08132a35";
		g.fillRect(0, 0, w, 2);
		g.fillRect(0, 0, 2, h);
		g.fillStyle = "#ffffff2b";
		g.fillRect(2, 2, w, 1);
		g.fillRect(2, 2, 1, h);
		for (let i = 0; i < 7000; i++) {
			g.fillStyle = i % 2 ? "#fff1" : "#0001";
			g.fillRect(
				(i * 7919) % 512,
				Math.floor((i * i * 31.7) % 512),
				1 + (i % 4),
				1,
			);
		}
	});
	stone.wrapS = stone.wrapT = T.RepeatWrapping;
	stone.repeat.set(20, 20);
	stone.anisotropy = 4;
	world.fog = new T.Fog(spec.horizon, 1190, 1880);
	const floor = box(
		world,
		0,
		-10,
		0,
		3200,
		20,
		3200,
		new T.MeshStandardMaterial({ map: stone, roughness: 0.68 }),
		0,
	);
	floor.castShadow = false;
	const hemi = new T.HemisphereLight(0xfff7eb, 0xad8d93, 0.94);
	world.add(hemi);
	const key = add(
		world,
		new T.DirectionalLight(spec.light, 2.88),
		-310,
		610,
		380,
	);
	key.castShadow = true;
	Object.assign(key.shadow.camera, {
		near: 1,
		far: 1600,
		left: -490,
		right: 490,
		top: 490,
		bottom: -490,
	});
	key.shadow.camera.updateProjectionMatrix();
	key.shadow.mapSize.set(1024, 1024);
	key.shadow.normalBias = spec.desk ? 0.19 : 0.52;
	key.shadow.bias = -0.00028;
	key.shadow.radius = 3;
	add(world, new T.DirectionalLight(0x98dfff, 3.5), 260, 420, -350);
	const shadow = texture(128, 128, (g) => {
		const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		d.addColorStop(0, "#101329aa");
		d.addColorStop(1, "#10132900");
		g.fillStyle = d;
		g.fillRect(0, 0, 128, 128);
	});
	function contact(g, x, z, w, d) {
		const o = add(
			g,
			new T.Mesh(
				new T.PlaneGeometry(w, d),
				new T.MeshBasicMaterial({
					map: shadow,
					transparent: true,
					depthWrite: false,
				}),
			),
			x,
			0.3,
			z,
		);
		o.rotation.x = -Math.PI / 2;
	}
	let phoneMaps = [];
	function person(p) {
		const root = group(world, p.x, 0, p.z),
			shirt = mat(p.shirt, 0, 0.63),
			hair = mat(p.hair, 0, 0.69),
			skin = mat(p.skin, 0, 0.65),
			ink = "#222036",
			cream = "#fff7e5",
			trim = p.trim;
		root.scale.setScalar(p.scale);
		const body = group(root, 0, 0, 0);
		contact(root, 0, 0, 185, 92);
		for (const s of [-1, 1]) {
			const x = s * 24;
			const shoe = group(body, x, 0, 0);
			shoe.rotation.y = s * 0.13 + 0.19;
			box(shoe, 0, 7, 7, 34, 11, 57, cream, 5);
			box(shoe, 0, 15, 6, 32, 19, 54, p.pants, 8);
			box(shoe, 0, 16, 21, 33, 14, 25, shirt, 6);
			for (let j = 0; j < 3; j++)
				box(shoe, 0, 24, 10 + j * 5, 19, 2, 2.7, cream, 1);
			cylinder(body, x, 49, 0, 14, 12, 54, skin);
			cylinder(body, x, 37, 0, 13, 13, 31, cream);
			cylinder(body, x, 49, 0, 13.5, 13.5, 4, trim);
			ball(body, x, 76, 3, 14, 16, 15, skin);
			cylinder(body, x, 102, 0, 20, 15, 48, p.pants);
			cylinder(body, x, 83, 0, 16.5, 16, 3, trim);
		}
		box(body, 0, 118, 0, 82, 42, 54, p.pants, 16);
		cylinder(body, 0, 159, 0, 41, 44, 74, shirt).scale.z = 0.72;
		ball(body, 0, 190, 0, 46, 21, 30, shirt);
		cylinder(body, 0, 128, 0, 44, 44, 5, trim).scale.z = 0.73;
		cylinder(body, 0, 208, 0, 17, 17, 39, skin);
		cylinder(body, 0, 204, 0, 23, 23, 6, trim);
		ball(body, 15, 181, 28, 8, 9, 2, trim);
		for (const s of [-1, 1]) {
			ball(body, s * 39, 187, 0, 19, 20, 22, shirt);
			sweep(
				body,
				[
					[s * 22, 202, 6],
					[s * 35, 200, 10],
					[s * 46, 193, 13],
				],
				2,
				trim,
			);
		}
		const head = group(body, 0, 219, 0);
		ball(head, 0, 46, 0, 53, 58, 51, skin);
		const eyes = [],
			brows = [];
		for (const s of [-1, 1]) {
			ball(head, 51 * s, 32, -1, 10, 15, 10, skin);
			ball(head, 54 * s, 32, 6, 5, 9, 4, "#b46857");
			const eye = group(head, s * 20, 40, 45);
			eye.rotation.y = s * 0.38;
			ball(eye, 0, 0, 0, 10, 12, 5, cream);
			ball(eye, 2, 0, 4, 7, 9, 4, mat("#39273a", 0, 0.22));
			ball(eye, 3, 1, 7, 5, 6, 2, ink);
			ball(eye, 5, 5, 9, 2, 2, 1, cream);
			eyes.push(eye);
			const brow = group(head, s * 20, 58, 44);
			brow.rotation.y = s * 0.4;
			sweep(
				brow,
				[
					[-10, 0, 0],
					[0, 3, 1],
					[10, 0, 0],
				],
				2.7,
				hair,
			);
			brows.push(brow);
		}
		ball(head, 0, 28, 49, 6, 5.5, 6.5, skin);
		const lips = [0, -6, 5].map((y) =>
			sweep(
				head,
				Array.from({ length: 9 }, (_, i) => {
					const x = 3 * (i - 4),
						height = 16 + y * (1 - (x / 12) ** 2);
					return [
						x,
						height,
						51 * Math.sqrt(1 - (x / 53) ** 2 - ((height - 46) / 58) ** 2) +
							0.45,
					];
				}),
				1.9,
				"#71383b",
			),
		);
		ball(head, 0, 69, -8, 56, 43, 54, hair);
		ball(head, 0, 45, -25, 54, 53, 33, hair);
		for (const s of [-1, 1]) ball(head, s * 47, 58, 7, 9, 21, 16, hair);
		for (let j = 0; j < 10; j++) {
			const a = j * 0.32;
			const tuft = ball(
				head,
				43 * Math.cos(a),
				79 + 9 * Math.sin(a * 1.8),
				36 * Math.sin(a),
				14,
				16 + (j % 3) * 2,
				16,
				hair,
			);
			tuft.rotation.z = -0.47;
		}
		if (spec.framing === "handheld") {
			lips.forEach((o, i) => (o.visible = i === 0));
			motion.push((t) =>
				eyes.forEach(
					(e) =>
						(e.scale.y = 1 - 0.94 * Math.max(0, 1 - Math.abs(t - 0.82) * 30)),
				),
			);
			if (spec.outcome)
				motion.push((t) => {
					const resolved = spec.retryResult && t >= 0.78;
					const positive =
						(resolved ? spec.retryResult.kind : spec.outcome.kind) ===
						"confirmed";
					const reaction = resolved
						? phase(t, 0.82, 0.94)
						: phase(t, 0.26, 0.58) *
							(spec.outcome.kind === "retry" ? 1 - phase(t, 0.56, 0.78) : 1);
					lips.forEach(
						(m, i) =>
							(m.visible = i === (reaction > 0.36 ? (positive ? 1 : 2) : 0)),
					);
					brows.forEach(
						(b, i) =>
							(b.rotation.z =
								(i ? 1 : -1) * (positive ? 0.14 : -0.28) * reaction),
					);
				});
			phoneMaps = handheld({
				T,
				world,
				body,
				head,
				skin,
				shirt,
				trim,
				ink,
				scene: spec,
				motion,
				group,
				box,
				rod,
				ball,
				add,
				texture,
				mat,
				vec,
				phase,
			});
			return;
		}
		const left = vec(-43, 185, 0),
			el = vec(-60, 137, 6),
			wrist = vec(-51, 100, 20);
		rod(body, left, el, 14, skin);
		rod(body, left, left.clone().lerp(el, 0.62), 18, shirt);
		ball(body, ...el.toArray(), 14, 14, 14, skin);
		rod(body, el, wrist, 12, skin);
		ball(body, -51, 95, 21, 13, 17, 13, skin);
		const start = vec(43, 185, 0);
		const upper = rod(body, start, el, 15, skin),
			sleeve = rod(body, start, el, 19, shirt),
			seam = rod(body, start, el, 19.3, trim);
		const joint = ball(body, 0, 0, 0, 15, 15, 15, skin),
			fore = rod(body, el, wrist, 12.7, skin),
			band = rod(body, el, wrist, 14, p.pants);
		const hand = group(body, 0, 0, 0);
		ball(hand, 9, 0, 0, 16, 13, 11, skin);
		for (let k = 0; k < 4; k++) {
			const reach = p.pose === "touch" && k === 0;
			const n = reach ? 35 : 18;
			rod(hand, vec(10, 8 - k * 5, 0), vec(n, 8 - k * 5, 2), 3.9, skin);
			ball(hand, n, 8 - k * 5, 2, 4, 4, 4, skin);
		}
		ball(hand, 9, 7, 9, 11, 5, 5, skin).rotation.z = -0.35;
		const target = vec(...p.target)
			.sub(root.position)
			.divideScalar(p.scale);
		const touch = p.pose === "touch",
			sad = p.pose === "sad",
			happy = p.pose === "cheer";
		const goal = touch
			? target.clone().sub(vec(39, 8, 2))
			: happy
				? vec(98, 264, 26)
				: sad
					? vec(65, 95, 22)
					: vec(107, 163, 28);
		const resting = vec(71, 126, 37);
		motion.push((t) => {
			const f = phase(t, 0.08, 0.47) * (touch ? 1 - phase(t, 0.56, 0.92) : 1);
			const w = resting.clone().lerp(goal, f);
			w.y += 12 * Math.sin(f * Math.PI);
			const axis = w.clone().sub(start),
				distance = clamp(axis.length(), 1, 116);
			axis.normalize();
			w.copy(start).addScaledVector(axis, distance);
			const side = vec(0.52, -1, 0.23);
			side.addScaledVector(axis, -axis.dot(side)).normalize();
			const elbow = start
				.clone()
				.lerp(w, 0.5)
				.addScaledVector(side, Math.sqrt(58 * 58 - (distance * distance) / 4));
			upper.setEnds(start, elbow);
			sleeve.setEnds(start, start.clone().lerp(elbow, 0.56));
			seam.setEnds(
				start.clone().lerp(elbow, 0.53),
				start.clone().lerp(elbow, 0.61),
			);
			joint.position.copy(elbow);
			fore.setEnds(elbow, w);
			band.setEnds(elbow.clone().lerp(w, 0.77), elbow.clone().lerp(w, 0.94));
			hand.position.copy(w);
			hand.rotation.z = touch ? -0.83 * (1 - f) : happy ? 1.37 * f : -0.9;
			if (touch)
				world.userData.miss =
					w
						.clone()
						.add(vec(39, 8, 2))
						.distanceTo(target) * p.scale;
			head.rotation.y = 0.21 + 0.47 * f;
			head.rotation.x = 0.08 + (sad ? 0.32 : happy ? -0.26 : 0.13) * f;
			head.rotation.z = (happy ? 0.12 : sad ? -0.13 : 0) * f;
			eyes.forEach(
				(e) =>
					(e.scale.y = 1 - 0.96 * Math.max(0, 1 - Math.abs(t - 0.72) * 30)),
			);
			brows.forEach(
				(b, i) => (b.rotation.z = (i ? 1 : -1) * f * (sad ? -0.4 : 0.1)),
			);
			lips.forEach(
				(o, i) =>
					(o.visible = i === (f > 0.35 ? (sad ? 2 : happy ? 1 : 0) : 0)),
			);
		});
	}
	if (spec.actor) person(spec.actor);
	const solids = [],
		legends = [];
	// A local face texture follows its parent in all poses. Fit text by measured glyph width.
	function inscription(parent, text, x, y, z, w, h, color) {
		const ratio = Math.min(12, w / h),
			width = Math.ceil(112 * ratio);
		const map = texture(width, 112, (ctx, W, H) => {
			let size = 88;
			ctx.font = "bold " + size + "px Arial";
			size *= Math.min(1, (W - 12) / Math.max(1, ctx.measureText(text).width));
			ctx.font = "bold " + size + "px Arial";
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillStyle = color;
			ctx.fillText(text, W / 2, H * 0.54, W - 6);
		});
		return add(
			parent,
			new T.Mesh(
				new T.PlaneGeometry(w, h),
				new T.MeshBasicMaterial({
					map,
					transparent: true,
					depthWrite: false,
					toneMapped: false,
				}),
			),
			x,
			y,
			z,
		);
	}
	const dark = mat("#14273a", 0.36, 0.28),
		alloy = mat("#a7c0cf", 0.65, 0.26);
	function displayPanel(actor, d) {
		const [x, y, z] = actor.target,
			root = group(world, x + 66, y, z);
		const accent = mat(d.accent, 0.2, 0.25);
		const ink = new T.Color(d.accent);
		const contrast =
			ink.r * 0.2126 + ink.g * 0.7152 + ink.b * 0.0722 > 0.27
				? "#071726"
				: "#ffffff";
		contact(world, x + 66, z - 32, 250, 142);
		box(root, 0, -184, -32, 188, 12, 104, dark, 5);
		box(root, 0, -175, -32, 159, 7, 88, alloy, 3);
		for (const side of [-1, 1]) {
			box(root, side * 51, -122, -32, 18, 101, 27, alloy, 5);
			box(root, side * 51, -158, -32, 23, 30, 32, dark, 5);
			box(root, side * 51, -158, -15, 11, 5, 2, accent, 1);
		}
		box(root, 0, 10, -32, 232, 206, 44, dark, 18);
		box(root, 0, 10, -17, 228, 200, 20, alloy, 10);
		box(root, 0, 10, -12, 221, 193, 14, dark, 7);
		box(root, 0, 14, -6, 202, 153, 5, "#19314b", 2);
		box(root, 0, 46, -3, 178, 1, 1, alloy, 0.5);
		inscription(root, d.title, 0, 68, -2, 182, 29, "#f2faff");
		for (const side of [-1, 1])
			for (const cy of [-78, 98]) {
				const screw = cylinder(root, side * 97, cy, -4, 3, 3, 3, alloy);
				screw.rotation.x = Math.PI / 2;
				box(root, side * 97, cy, -2, 3, 0.8, 0.6, dark, 0.2);
			}
		for (let k = -5; k <= 5; k++) box(root, k * 8, -76, -4, 4, 7, 2, alloy, 1);
		const button = group(root, 0, 0, 0);
		box(button, 0, 0, -3, 185, 46, 6, accent, 3);
		solids.push(root);
		inscription(button, d.action, 14, 0, 0.45, 143, 27, contrast);
		const pulse = mesh(
			button,
			new T.TorusGeometry(9, 1.6, 8, 32),
			contrast,
			-66,
			0,
			0.6,
		);
		ball(button, -66, 0, 0.9, 3, 3, 1, contrast);
		const result = inscription(root, d.result, 0, -43, -2, 180, 22, "#f6f7d7");
		const meter = box(root, 0, 33, -2, 177, 3, 1, accent, 0.5);
		const touch = actor.pose === "touch";
		motion.push((t) => {
			const v = phase(t, touch ? 0.49 : 0.12, touch ? 0.79 : 0.59);
			button.position.z = touch
				? 1.8 * (1 - phase(t, 0.41, 0.465) + phase(t, 0.54, 0.65))
				: 0;
			pulse.scale.setScalar(1 + 0.24 * Math.sin(2 * Math.PI * v));
			result.material.opacity = v;
			meter.scale.x = 0.01 + 0.99 * v;
			meter.position.x = -88 * (1 - meter.scale.x);
		});
	}
	if (spec.actor && spec.display && spec.framing !== "handheld")
		displayPanel(spec.actor, spec.display);
	interior({ spec, world, group, box, mat, dark, alloy, sweep, ball, motion });
	if (spec.desk)
		makeDesk({
			spec,
			box,
			world,
			mat,
			alloy,
			dark,
			texture,
			T,
			group,
			contact,
		});
	if (spec.transit)
		transit({
			spec,
			world,
			box,
			group,
			cylinder,
			mat,
			inscription,
			motion,
			phase,
			dark,
			alloy,
			T,
			contact,
		});
	if (spec.decision)
		selector({
			solids,
			spec,
			world,
			box,
			group,
			ball,
			cylinder,
			mat,
			sweep,
			vec,
			inscription,
			legends,
			motion,
			phase,
			dark,
			alloy,
			T,
			add,
			contact,
		});
	const mounted = [];
	for (const item of spec.objects) {
		const { kind, at, size, color, rot, material, text, move } = item;
		const [a, b, c] = size;
		// Seat inset displays on the front of their enclosing housing. Keep the
		// animation relative to the adjusted mount, including the first frame.
		const origin = at.slice();
		if (kind === "box" && text && rot.every((r) => r === 0)) {
			for (const shell of spec.objects) {
				if (
					shell === item ||
					shell.kind !== "box" ||
					shell.text ||
					shell.rot.some(Boolean)
				)
					continue;
				const [w, h, d] = shell.size;
				if (
					w < a ||
					h < b ||
					w > a * 1.7 ||
					h > b * 2 ||
					Math.abs(shell.at[0] - at[0]) > (w - a) / 2 + 1 ||
					Math.abs(shell.at[1] - at[1]) > (h - b) / 2 + 1 ||
					Math.abs(shell.at[2] - at[2]) > d / 2
				)
					continue;
				origin[2] = Math.max(origin[2], shell.at[2] + d / 2 - c / 2 + 3);
			}
		}
		const g = group(world, ...origin);
		if (!item.footprint) mounted.push(g);
		if (kind !== "label") solids.push(g);
		const m = mat(
			color,
			material === "metal" ? 0.57 : 0,
			material === "gloss" ? 0.18 : 0.48,
		);
		if (["plant", "mug", "notebook", "lamp"].includes(kind)) {
			accessory({
				kind,
				g,
				a,
				b,
				c,
				box,
				ball,
				rod,
				cylinder,
				sweep,
				mat,
				m,
				alloy,
				dark,
				vec,
				T,
				add,
			});
		} else if (kind === "indicator") {
			const pole = group(g, 0, -b / 2, 0),
				r = a / 2;
			cylinder(pole, 0, b * 0.045, 0, r * 0.92, r, b * 0.09, dark);
			cylinder(pole, 0, b * 0.1, 0, r * 0.78, r * 0.8, b * 0.06, alloy);
			cylinder(pole, 0, b * 0.4, 0, r * 0.32, r * 0.4, b * 0.57, dark);
			for (let j = 0; j < 6; j++)
				cylinder(
					pole,
					0,
					b * (0.17 + 0.068 * j),
					0,
					r * 0.41,
					r * 0.41,
					b * 0.018,
					alloy,
				);
			cylinder(pole, 0, b * 0.64, 0, r * 0.8, r * 0.53, b * 0.14, alloy);
			const lens = mat(color, 0.14, 0.18).clone();
			lens.emissive.set(color);
			cylinder(pole, 0, b * 0.83, 0, r * 0.73, r * 0.73, b * 0.28, lens);
			for (let k = 0; k < 8; k++) {
				const angle = (k * Math.PI) / 4;
				cylinder(
					pole,
					r * 0.75 * Math.cos(angle),
					b * 0.83,
					r * 0.75 * Math.sin(angle),
					1.6,
					1.6,
					b * 0.29,
					dark,
				);
			}
			for (const f of [0.705, 0.95])
				cylinder(pole, 0, b * f, 0, r * 0.82, r * 0.82, b * 0.047, dark);
			cylinder(pole, 0, b * 0.975, 0, r * 0.54, r * 0.77, b * 0.05, alloy);
			const glow = add(
				pole,
				new T.PointLight(color, 0, a * 2.8, 2),
				0,
				b * 0.84,
				r * 0.79,
			);
			motion.push((t) => {
				const level =
					phase(t, item.signal?.[4] ?? 0.12, item.signal?.[5] ?? 0.58) *
					(0.76 + 0.24 * Math.sin(t * 20));
				lens.emissiveIntensity = level;
				glow.intensity = a * a * level;
			});
		} else if (kind === "workstation") {
			workstation({
				g,
				a,
				b,
				c,
				box,
				mat,
				alloy,
				dark,
				color,
				text,
				inscription,
				legends,
				motion,
				phase,
				sweep,
				ball,
			});
		} else if (kind === "laptop") {
			const base = group(g, 0, -b / 2, 0);
			box(base, 0, 4, 0, a, 8, c, alloy, 3);
			box(base, 0, 8, -c * 0.1, a * 0.91, 2, c * 0.52, dark, 1);
			for (let j = 0; j < 5; j++)
				for (let k = 0; k < 12; k++)
					box(
						base,
						(k - 5.5) * a * 0.073,
						10,
						(j - 3) * c * 0.092,
						a * 0.062,
						2,
						c * 0.076,
						"#4a5864",
						0.8,
					);
			box(base, 0, 8, c * 0.34, a * 0.35, 1, c * 0.23, "#93a3af", 0.4);
			const lid = group(base, 0, 8, -c * 0.45);
			lid.rotation.x = -0.14;
			box(lid, 0, b / 2, 0, a, b, 7, dark, 3);
			box(lid, 0, b / 2, 4, a * 0.93, b * 0.89, 2, "#10253c", 1);
			box(lid, 0, b * 0.85, 5.3, a * 0.86, b * 0.064, 0.5, m, 0.1);
			for (let j = 0; j < 3; j++)
				ball(lid, -a * 0.39 + j * 4, b * 0.85, 5.7, 1.2, 1.2, 0.5, "#fff1cb");
			const load = box(
				lid,
				0,
				b * 0.14,
				5.3,
				a * 0.74,
				b * 0.031,
				0.5,
				"#62dbbf",
				0.2,
			);
			motion.push((t) => {
				load.scale.x = 0.02 + 0.98 * phase(t, 0.1, 0.83);
				load.position.x = -a * 0.37 * (1 - load.scale.x);
			});
			if (text)
				legends.push({
					g: inscription(
						lid,
						text,
						0,
						b * 0.62,
						5.4,
						a * 0.8,
						b * 0.19,
						"#ffffff",
					),
					text,
				});
			for (let j = 0; j < 3; j++)
				box(
					lid,
					0,
					b * (0.23 + j * 0.08),
					5.3,
					a * (0.5 + j * 0.07),
					b * 0.025,
					0.4,
					"#adc6d3",
					0.1,
				);
		} else if (kind === "rack") {
			box(g, 0, 0, 0, a, b, c, dark, 5);
			for (let j = 0; j < 7; j++) {
				const y = b * (j - 3) * 0.13;
				box(g, 0, y, c / 2, a * 0.9, b * 0.115, 6, alloy, 2);
				box(g, -a * 0.1, y, c / 2 + 3, a * 0.58, b * 0.08, 2, dark, 1);
				for (let k = 0; k < 9; k++)
					box(
						g,
						a * (-0.34 + 0.054 * k),
						y,
						c / 2 + 4,
						a * 0.02,
						b * 0.06,
						1,
						"#060f18",
						0.4,
					);
				for (let k = 0; k < 2; k++)
					ball(
						g,
						a * (0.29 + k * 0.067),
						y,
						c / 2 + 4,
						2,
						2,
						1,
						k ? color : "#9effd7",
					);
			}
		} else if (kind === "document" || kind === "card") {
			const paper = kind === "document";
			box(g, 0, 0, 0, a, b, c, paper ? "#fff6e4" : color, 2);
			const front = c / 2 + 0.5;
			box(
				g,
				0,
				b * 0.34,
				front,
				a * 0.86,
				b * 0.13,
				1,
				paper ? color : dark,
				0.4,
			);
			if (text)
				inscription(
					g,
					text,
					0,
					b * 0.12,
					front + 0.5,
					a * 0.85,
					b * 0.17,
					paper ? "#182731" : "#ffffff",
				);
			if (paper)
				for (let j = 0; j < 5; j++)
					box(
						g,
						-a * 0.05,
						b * (-0.08 - j * 0.074),
						front,
						a * (j % 2 ? 0.68 : 0.77),
						b * 0.021,
						0.5,
						"#50667a",
						0.2,
					);
			else {
				box(
					g,
					-a * 0.28,
					-b * 0.2,
					front,
					a * 0.2,
					b * 0.24,
					1,
					"#ffce6c",
					0.5,
				);
				for (let j = 0; j < 4; j++)
					ball(g, a * (0.12 + j * 0.06), -b * 0.26, front, 2, 2, 1, "#ffffff");
			}
		} else if (kind === "label") {
			const w = Math.max(50, Math.min(240, Math.max(a, text.length * 9)));
			const h = clamp(b, 19, 36);
			solids.push(box(g, 0, 0, -3, w + 10, h + 6, 6, dark, 3));
			const tag = inscription(g, text, 0, 0, 0.5, w, h, "#ffffff");
			legends.push({ g: tag, text, panel: !move ? g : null });
		} else if (kind === "orb") ball(g, 0, 0, 0, a / 2, b / 2, c / 2, m);
		else if (kind === "ring")
			mesh(g, new T.TorusGeometry(a / 2, b / 2, 10, 44), m, 0, 0, 0);
		else if (kind === "drum")
			cylinder(g, 0, 0, 0, a / 2, a / 2, b, m).scale.z = c / a;
		else box(g, 0, 0, 0, a, b, c, m, Math.min(a, b, c, 24) * 0.28);
		if (kind === "box" && text) {
			if (origin[2] > at[2] && a > 65 && b > 36) {
				// Brushed bezel, recessed screen and corner fasteners.
				const front = c / 2;
				box(g, 0, 0, front, a, b, 2, alloy, 1);
				box(g, 0, 0, front + 1, a - 9, b - 9, 2, m, 1);
				for (const x of [-1, 1])
					for (const y of [-1, 1])
						ball(
							g,
							x * (a / 2 - 3),
							y * (b / 2 - 3),
							front + 1,
							1.2,
							1.2,
							0.6,
							dark,
						);
			}
			const tag = inscription(
				g,
				text,
				0,
				0,
				c / 2 + (origin[2] > at[2] && a > 65 && b > 36 ? 2.5 : 0.5),
				a * 0.92,
				Math.min(b * 0.8, 31),
				new T.Color(color).g > 0.4 ? "#101a29" : "#ffffff",
			);
			legends.push({ g: tag, text, panel: !move ? g : null });
		}
		if (material === "lit") {
			m.emissive.set(color);
			m.emissiveIntensity = 0.55;
		}
		if (at[1] - b / 2 < 5 && at[1] > 1 && a < 500)
			contact(world, at[0], at[2], a * 1.8, c * 1.8);
		g.rotation.set(...rot.map((r) => r * deg), item.footprint ? "YXZ" : "XYZ");
		if (move)
			motion.push((t) => {
				const [x, y, z, spin, begin, end, minScale] = move;
				const k = 1 - phase(t, begin, end);
				g.position.set(origin[0] + x * k, origin[1] + y * k, origin[2] + z * k);
				g.rotation.z = (rot[2] + spin * k) * deg;
				g.scale.setScalar(1 + (minScale - 1) * k);
			});
	}
	// Connect each isolated assembly to its plinth. Resolve final poses before animation.
	const clusters = mounted
		.map((g) => ({ g, bounds: new T.Box3().setFromObject(g, true) }))
		.filter((o) => !o.bounds.isEmpty());
	const free = new Set(clusters);
	for (const start of clusters) {
		if (!free.delete(start)) continue;
		const parts = [start];
		for (const part of parts) {
			const bounds = part.bounds.clone().expandByScalar(0.8);
			for (const next of free)
				if (bounds.intersectsBox(next.bounds)) {
					parts.push(next);
					free.delete(next);
				}
		}
		const base = parts.reduce((a, b) =>
			a.bounds.min.y < b.bounds.min.y ? a : b,
		);
		const height = base.bounds.min.y;
		if (height <= 0.7) continue;
		const mid = base.bounds.getCenter(vec()),
			width = base.bounds.max.x - base.bounds.min.x;
		const radius = clamp(width * 0.047, 2.2, 7);
		// Find a real point on the underside, including for hollow or rotated geometry.
		const ray = new T.Raycaster(vec(mid.x, -10, mid.z), up);
		const hit = ray.intersectObject(base.g, true)[0];
		if (!hit) {
			let low = Infinity;
			base.g.traverse((m) => {
				if (!m.isMesh) return;
				const p = m.geometry.attributes.position;
				for (let i = 0; i < p.count; i++) {
					const v = vec().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
					if (v.y < low) {
						mid.copy(v);
						low = v.y;
					}
				}
			});
		}
		const h = hit ? hit.point.y : height;
		cylinder(world, mid.x, h / 2, mid.z, radius, radius + 1, h + 0.6, dark);
		cylinder(world, mid.x, 1, mid.z, radius * 2, radius * 2.4, 2, alloy);
		contact(world, mid.x, mid.z, radius * 8, radius * 8);
	}
	const ray = new T.Raycaster();
	function blocked(tag, camera) {
		const { width, height } = tag.geometry.parameters;
		for (const x of [-0.36, 0, 0.36])
			for (const y of [-0.19, 0.19]) {
				const sample = tag.localToWorld(vec(width * x, height * y, 0));
				const ndc = sample.clone().project(camera);
				if (Math.abs(ndc.x) > 0.98 || ndc.y < -0.8 || ndc.y > 0.95) return true;
				const axis = sample.sub(camera.position);
				ray.far = axis.length() - 0.05;
				ray.set(camera.position, axis.normalize());
				if (
					ray
						.intersectObjects(solids, true)
						.some((h) => !legends.some((l) => l.g === h.object))
				)
					return true;
			}
		return false;
	}
	// Resolve blocked static signs once against the whole planned camera sweep.
	// Move the physical housing and bolt it to a support. Never draw a HUD copy.
	if (spec.framing && legends.some((l) => l.panel)) {
		const [yaw, pitch, span, x, y, orbit] = spec.camera;
		const cameras = [0, 0.5, 1].map((t) => {
			const eye = new T.PerspectiveCamera(26, 620 / 456, 2, 2500);
			const a = (yaw + orbit * (t - 0.5)) * deg,
				b = pitch * deg,
				r = span * 1.58 * (1.05 - 0.08 * t);
			eye.position.set(
				x + r * Math.sin(a) * Math.cos(b),
				y + r * Math.sin(b),
				r * Math.cos(a) * Math.cos(b),
			);
			eye.lookAt(x, y, 0);
			eye.updateMatrixWorld();
			return eye;
		});
		world.updateMatrixWorld(true);
		for (const { g, panel } of legends) {
			if (!panel || !cameras.some((c) => blocked(g, c))) continue;
			const origin = panel.position.clone();
			const size = new T.Box3().setFromObject(panel).getSize(vec());
			if (size.x > span * 0.57 || size.z > span * 0.22) continue;
			const positions = [
				[0, size.y + 12, 0],
				[0, 0, size.z + 40],
				[0, 0, size.z + 90],
			];
			for (const side of [1, -1]) {
				const edge = x + side * (span * 0.39 - size.x * 0.5);
				for (const row of [0.08, -0.12, 0.19])
					positions.push([
						edge - origin.x,
						y + span * row - origin.y,
						Math.max(0, -100 - origin.z),
					]);
			}
			let placed = false;
			for (const delta of positions) {
				panel.position.copy(origin).add(vec(...delta));
				panel.updateMatrixWorld(true);
				if (
					panel.position.y < size.y * 0.5 ||
					cameras.some((c) => blocked(g, c))
				)
					continue;
				const end = panel.position.clone();
				end.y -= size.y * 0.5;
				if (end.y > 0) {
					cylinder(world, end.x, end.y / 2, end.z, 3, 4, end.y + 1, alloy);
					cylinder(world, end.x, 2, end.z, 13, 16, 4, dark);
				}
				placed = true;
				break;
			}
			if (!placed) {
				panel.position.copy(origin);
				panel.updateMatrixWorld(true);
			}
		}
	}
	return {
		world,
		paint(renderer, camera) {
			world.updateMatrixWorld(true);
			camera.updateMatrixWorld();

			for (const { g } of legends) {
				g.visible = true;
				g.userData.blocked = blocked(g, camera);
			}
			renderer.render(world, camera);
		},
		update: (t) => motion.forEach((fn) => fn(t)),
		inspect(camera, t) {
			const warnings = [];
			// Compare the declared contact with the actual nearest front surface, excluding the character.
			const gap = (point) => {
				const ray = new T.Raycaster(
					point.clone().add(vec(0, 0, 10)),
					vec(0, 0, -1),
					0,
					240,
				);
				const hit = ray.intersectObjects(solids, true)[0];
				return hit ? Math.round(hit.distance - 10) : null;
			};
			if (t === 0.5 && spec.actor?.pose === "touch") {
				const delta =
					spec.framing === "handheld"
						? world.userData.phoneHit
						: gap(vec(...spec.actor.target));
				if (delta === null || Math.abs(delta) > 4)
					warnings.push(
						"No surface at touch " +
							spec.actor.target.join(",") +
							"; front gap " +
							(delta ?? "unbounded"),
					);
			}
			if (t === 1 || t === 0.5)
				for (const { g, text } of legends) {
					if (g.getWorldScale(vec()).x < 0.1) continue;
					if (g.userData.blocked) {
						warnings.push(
							"Obstructed or outside frame, reposition the object: " +
								text +
								" at " +
								g.getWorldPosition(vec()).toArray().map(Math.round).join(","),
						);
						continue;
					}
					const pos = g.getWorldPosition(vec()),
						p = pos.clone().project(camera),
						delta = gap(pos);
					if (Math.abs(p.x) > 0.94 || Math.abs(p.y) > 0.93)
						warnings.push("Label outside safe frame: " + text);
					else if (delta === null || delta > 9 || delta < 0)
						warnings.push("Label lacks flush backing: " + text);
				}
			return warnings;
		},
		dispose() {
			const all = new Set([
				sky,
				shadow,
				key.shadow,
				...phoneMaps,
				...matCache.values(),
				...shapes.values(),
			]);
			for (const scene of [world])
				scene.traverse((o) => {
					if (o.isMesh) {
						all.add(o.geometry);
						all.add(o.material);
						if (o.material.map) all.add(o.material.map);
					}
				});
			all.forEach((o) => o.dispose());
		},
	};
}
window.createCinema = function (img) {
	const renderer = new T.WebGLRenderer({
		antialias: true,
		preserveDrawingBuffer: true,
		alpha: false,
	});
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = T.PCFShadowMap;
	const pm = new T.PMREMGenerator(renderer),
		room = new RoomEnvironment();
	const env = pm.fromScene(room, 0.045);
	room.dispose();
	pm.dispose();
	// Match the actual review sheet. The interactive viewer keeps supersampling.
	if (window.__bfFrameReview) renderer.setSize(620, 456, false);
	else renderer.setSize(868, 638, false);
	renderer.toneMapping = T.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.06;
	const canvas = renderer.domElement;
	canvas.style.cssText =
		"display:block;width:100%;max-height:49vh;object-fit:contain;aspect-ratio:620/456;cursor:grab";
	canvas.setAttribute(
		"aria-label",
		"3D illustration. Drag to orbit, scroll to zoom.",
	);
	img.after(canvas);
	img.hidden = true;
	img.style.display = "none";
	const camera = new T.PerspectiveCamera(26, 620 / 456, 2, 2500);
	const controls = new OrbitControls(camera, canvas);
	controls.enablePan = false;
	controls.minDistance = 320;
	controls.maxDistance = 1700;
	controls.maxPolarAngle = 1.55;
	let current,
		last,
		manual = false;
	controls.addEventListener("start", () => (manual = true));
	const draw = () => {
		if (current) current.paint(renderer, camera);
	};
	controls.addEventListener("change", () => {
		if (manual) draw();
	});
	return (spec, t) => {
		if (last !== spec) {
			current?.dispose();
			const arranged = furnish(spec);
			current = newScene(arranged, env.texture);
			current.camera = arranged.camera;
			last = spec;
			manual = false;
		}
		current.update(t);
		if (!manual) {
			const [yaw, pitch, span, x, y, orbit] = current.camera;
			const a = (yaw + orbit * (ease(t) - 0.5)) * deg,
				b = pitch * deg;
			const radius =
				span *
				1.58 *
				(spec.framing === "handheld"
					? 1.33 - 0.41 * phase(t, 0, 0.44) + 0.12 * phase(t, 0.68, 1)
					: 1.05 - 0.08 * ease(t));
			controls.target.set(x, y, 0);
			camera.position.set(
				x + radius * Math.sin(a) * Math.cos(b),
				y + radius * Math.sin(b),
				radius * Math.cos(a) * Math.cos(b),
			);
			controls.update();
		}
		draw();
		if (t === 0.5 || t === 1)
			canvas.dataset.issues = JSON.stringify(current.inspect(camera, t));
		canvas.dataset.miss = String(current.world.userData.miss ?? "");
	};
};
