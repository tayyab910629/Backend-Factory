import { test, expect } from "vitest";
import {
	Vector3,
	Object3D,
	OrthographicCamera,
	Box3,
	CylinderGeometry,
	Mesh,
	Raycaster,
} from "three";
import {
	inspectFraming,
	joint,
	profile,
	span,
	passage,
} from "../../skills/backend-factory/scripts/spatial.mjs";

import { portrait } from "../../skills/backend-factory/scripts/figure3d.mjs";
import {
	finishes,
	sprungGuide,
	hardLine,
} from "../../skills/backend-factory/scripts/finishes.mjs";

test("spring stays seated and pipe fittings land on both ports", () => {
	const m = finishes({ paint: 0x777777, accent: 0xffcc00 });
	const g = sprungGuide({ radius: 1, length: 12, travel: 6, materials: m });
	for (const t of [0, 0.5, 1, 2, -1, 0]) {
		g.compress(t);
		const height = 12 - 6 * Math.min(1, Math.max(0, t));
		expect(g.carriage.position.y).toBe(height);
		expect(g.coil.position.y + g.coil.scale.y * (12 - 1.07)).toBeCloseTo(
			height - 0.25,
		);
	}
	const ports = [
		new Vector3(1, 2, 3),
		new Vector3(4, 5, 6),
		new Vector3(7, 7, 7),
	];
	const pipe = hardLine(ports, 0.1, m.brass, m.steel);
	expect(pipe.children[1].position.distanceTo(ports[0])).toBeCloseTo(0);
	expect(pipe.children[2].position.distanceTo(ports[2])).toBeCloseTo(0);
	expect(m.steel.roughnessMap).not.toBe(m.paint.roughnessMap);
});
import {
	assembly,
	balanceWeb,
	shellCover,
	journal,
	flange,
	studioFloor,
	gearPair,
	sliderCrank,
} from "../../skills/backend-factory/scripts/mechanics.mjs";

test("service covers seat on the gasket and leave an open cavity", () => {
	const m = finishes({ paint: 0x226688, accent: 0xffbb33 });
	for (const [w, h, d, ribs] of [
		[6, 1, 2, 5],
		[1, 0.25, 2, 0],
		[4, 0.22, 1, 2],
	]) {
		const cover = shellCover(w, h, d, m, { ribs, bolts: 3 });
		const box = new Box3().setFromObject(cover);
		expect(box.min.y).toBeCloseTo(0, 5);
		expect(box.max.y).toBeCloseTo(h, 5);
		expect(box.getSize(new Vector3()).x).toBeCloseTo(w, 5);
		expect(box.getSize(new Vector3()).z).toBeCloseTo(d, 5);
		const hits = new Raycaster(
			new Vector3(0, -1, 0),
			new Vector3(0, 1, 0),
		).intersectObject(cover, true);
		expect(hits.length).toBeGreaterThan(0);
		expect(hits[0].point.y).toBeGreaterThan(h * 0.4);
		expect(cover.children).toHaveLength(4 + ribs + 6);
	}
	expect(() => shellCover(1, 0, 2, m)).toThrow();
});

test("turned bearings fit between paired webs at every phase", () => {
	const m = finishes({ paint: 0xa36b17, accent: 0x113322 });
	for (const scale of [0.1, 1, 4]) {
		const length = scale * 0.8,
			thickness = scale * 0.35;
		const web = balanceWeb(scale, thickness, m);
		const pair = new Object3D();
		const pin = journal(0.28 * scale, length, m);
		pin.position.y = scale;
		pair.add(pin);
		for (const sign of [-1, 1]) {
			const cheek = web.clone();
			cheek.position.z = (sign * (length + thickness)) / 2;
			pair.add(cheek);
			pair.updateMatrixWorld();
			const box = new Box3().setFromObject(cheek.children[0]);
			expect(sign < 0 ? box.max.z : box.min.z).toBeCloseTo(
				(sign * length) / 2,
				6,
			);
		}
		for (let i = 0; i < 12; i++) {
			pair.rotation.z = (i * Math.PI) / 6;
			pair.updateMatrixWorld();
			const bounds = new Box3().setFromObject(pin);
			expect(bounds.max.z).toBeCloseTo(length / 2, 6);
			expect(bounds.min.z).toBeCloseTo(-length / 2, 6);
			expect(pin.getWorldPosition(new Vector3()).length()).toBeCloseTo(
				scale,
				6,
			);
		}
	}
	expect(() => journal(0, 1, m)).toThrow();
	expect(() => balanceWeb(1, -1, m)).toThrow();
});

test("studio metals separate reflections and the contact shade fades to zero", () => {
	const m = finishes({ paint: 0xb4321a, accent: 0xffcc00 });
	expect(m.polished.roughness).toBeLessThan(m.steel.roughness);
	expect(m.steel.roughness).toBeLessThan(m.cast.roughness);
	expect(m.cast.bumpMap).not.toBe(m.steel.bumpMap);
	const [ground, shade] = studioFloor(3, 2).children;
	expect(ground.receiveShadow).toBe(false);
	expect(ground.position.x).toBeGreaterThan(0);
	const material = (
		shade as Mesh<
			import("three").PlaneGeometry,
			import("three").MeshBasicMaterial
		>
	).material;
	const texture = material.map as import("three").DataTexture;
	const { data, width } = texture.image;
	const alpha = (x: number) =>
		data![4 * ((width * width) / 2 + x) + 3] as number;
	expect(alpha(0)).toBe(0);
	expect(alpha(width / 2)).toBeGreaterThan(250);
	for (let i = 1; i < width / 2; i++)
		expect(alpha(i)).toBeGreaterThanOrEqual(alpha(i - 1));
	expect(material.depthWrite).toBe(false);
	expect(() => studioFloor(0, 2)).toThrow();
});

test("inspection reverses mid-travel without changing joint poses", () => {
	const root = new Object3D();
	const rack = assembly(root);
	const front = rack.part("face", [0, 0, 4]);
	const side = rack.part("rail", [-2, 0, 0]);
	const joint = new Object3D();
	joint.position.set(1, 0, 2);
	joint.rotation.x = 1;
	front.add(joint);
	const position = () => joint.getWorldPosition(new Vector3()).toArray();
	expect(() => rack.part("face", [1, 1, 1])).toThrow();
	expect(() => rack.toggle("missing")).toThrow();
	rack.toggle("face");
	rack.update(0.31);
	expect(position()).toEqual([1, 0, 4]);
	expect(rack.selected("face")).toBe(true);
	expect(rack.full).toBe(false);
	rack.all(true);
	rack.update(0.04);
	expect(side.position.length()).toBe(0);
	rack.update(2);
	expect(rack.full).toBe(true);
	expect(position()).toEqual([1, 0, 6]);
	expect(side.position.x).toBe(-2);
	rack.all(false);
	rack.update(0.2);
	expect(rack.active).toBe(true);
	const interrupted = position();
	rack.toggle("face");
	rack.update(0);
	expect(position()).toEqual(interrupted);
	rack.update(0.1);
	expect(position()[2]).toBeGreaterThan(interrupted[2]);
	rack.all(false);
	rack.update(1.5);
	expect(rack.active).toBe(false);
	expect(position()).toEqual([1, 0, 2]);
	expect(joint.rotation.x).toBe(1);
	expect(side.position.length()).toBe(0);
});

test("flange keeps an open bore and shares hardware across the bolt circle", () => {
	const m = finishes({ paint: 0x777777, accent: 0xffcc00 });
	const part = flange(2, 1, 0.4, 8, m.paint, m.steel);
	expect(part.children).toHaveLength(10);
	for (const bolt of part.children.slice(0, 8)) {
		expect(Math.hypot(bolt.position.x, bolt.position.y)).toBeCloseTo(1.58);
		expect((bolt.children[0] as Mesh).geometry).toBe(
			(part.children[0].children[0] as Mesh).geometry,
		);
	}
	for (const piece of part.children.slice(8)) {
		piece.updateMatrix();
		const vertices = (piece as Mesh).geometry.clone().applyMatrix4(piece.matrix)
			.attributes.position;
		let min = Infinity;
		for (let i = 0; i < vertices.count; i++)
			min = Math.min(min, Math.hypot(vertices.getX(i), vertices.getY(i)));
		expect(min).toBeGreaterThanOrEqual(0.99999);
	}
	expect(() => flange(1, 1, 1, 4, m.paint, m.steel)).toThrow();
});

test("the connecting rod stays rigid over a complete stroke", () => {
	for (let degree = 0; degree <= 360; degree++) {
		const { pin, slide, stroke } = sliderCrank(
			0.3,
			0.84,
			(degree * Math.PI) / 180,
		);
		expect(pin.length()).toBeCloseTo(0.3, 8);
		expect(slide.distanceTo(pin)).toBeCloseTo(0.84, 8);
		expect(slide.x).toBe(0);
		expect(stroke).toBeGreaterThanOrEqual(-1e-9);
		expect(stroke).toBeLessThanOrEqual(1 + 1e-9);
		if (degree === 90 || degree === 270)
			expect(stroke).toBeCloseTo(degree === 90 ? 1 : 0);
	}
	expect(() => sliderCrank(1, 0.9, 0)).toThrow(RangeError);
});

test("meshed wheels share a pitch point and rewind at the correct ratio", () => {
	for (const n of [15, 16]) {
		const { wheels, turn, bores } = gearPair({
			teeth: [24, n],
			pitch: 0.04,
			depth: 0.08,
		});
		const [driver, follower] = wheels;
		const phase = follower.rotation.z;
		expect(follower.position.x).toBeCloseTo((24 + n) * 0.02);
		expect(Math.cos(n * (Math.PI - phase))).toBeCloseTo(-1);
		expect(bores[1]).toBeGreaterThan(0);
		expect(
			new Box3().setFromObject(driver, true).getSize(new Vector3()).z,
		).toBeCloseTo(0.08);
		turn(Math.PI / 12);
		expect(follower.rotation.z - phase).toBeCloseTo((-2 * Math.PI) / n);
		turn(0);
		expect(follower.rotation.z).toBe(phase);
	}
});
test("portrait is neck-mounted at anatomical scale", () => {
	const { head } = portrait({ skin: "#995530", hair: "#291a17", curls: 70 });
	const size = new Box3().setFromObject(head).getSize(new Vector3());
	expect(size.y).toBeGreaterThan(0.22);
	expect(size.y).toBeLessThan(0.29);
	expect(size.x).toBeLessThan(size.y);
});
test("framing projects both soles and crown after moving the camera", () => {
	const cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 15);
	cam.position.set(0, 1, 6);
	const canvas = { dataset: { subjectFrame: "" } },
		top = new Vector3(0, 1.8, 0),
		feet = [new Vector3(-0.2, 0.1, 0), new Vector3(0.2, 0.1, 0)];
	const measure = () => inspectFraming(cam, canvas, top, feet);
	expect(measure().visible).toBe(true);
	expect(measure().height).toBeCloseTo(0.85);
	feet[0].x = -2;
	expect(measure().visible).toBe(false);
	feet[0].x = 0;
	cam.position.y = 0;
	expect(measure().visible).toBe(false);
	expect(JSON.parse(canvas.dataset.subjectFrame).visible).toBe(false);
});
test("bend solver keeps limb lengths and reports unreachable targets", () => {
	const start = new Vector3(1, 0, 1),
		pole = new Vector3(1, -1, 1);
	for (const [distance, miss] of [
		[0, 1],
		[1, 0],
		[1.5, 0],
		[3, 0],
		[4, 1],
	]) {
		const target = start.clone().add(new Vector3(distance, 0, 0));
		const pose = joint(start, target, pole, 2, 1);
		expect(pose.miss).toBeCloseTo(miss);
		expect(pose.middle.distanceTo(start)).toBeCloseTo(2);
		expect(pose.middle.distanceTo(pose.tip)).toBeCloseTo(1);
		const obj = span(new Object3D(), start, pose.middle);
		expect(
			obj.localToWorld(new Vector3(0, -0.5, 0)).distanceTo(start),
		).toBeCloseTo(0);
		expect(
			obj.localToWorld(new Vector3(0, 0.5, 0)).distanceTo(pose.middle),
		).toBeCloseTo(0);
	}
	const end = new Vector3(1, -1, 1);
	expect(joint(start, end, pole, 1, 1).middle.distanceTo(end)).toBeCloseTo(1);
});
test("span fits a non-unit cylinder to its actual endpoints", () => {
	const a = new Vector3(0.3, 0.9, 0.2),
		b = new Vector3(0.7, 0.65, 0.4);
	const obj = span(new Mesh(new CylinderGeometry(0.04, 0.05, 14)), a, b);
	expect(obj.localToWorld(new Vector3(0, -7, 0)).distanceTo(a)).toBeCloseTo(0);
	expect(obj.localToWorld(new Vector3(0, 7, 0)).distanceTo(b)).toBeCloseTo(0);
});
test("closed profiles have outward normals and reject inverted sections", () => {
	const g = profile(
		[
			[0, 1],
			[1, 1],
		],
		12,
	);
	const n = g.attributes.normal;
	expect(n.getX(0)).toBeGreaterThan(0.9);
	expect(n.getY(24)).toBeCloseTo(-1);
	expect(n.getY(36)).toBeCloseTo(1);
	expect(() =>
		profile([
			[1, 1],
			[0, 1],
		]),
	).toThrow();
});
test("path is seekable in both directions with fixed endpoints", () => {
	const points = [
		new Vector3(1, 2, 3),
		new Vector3(3, 6, 1),
		new Vector3(4, 2, 1),
	];
	const move = passage(points),
		item = new Object3D();
	const middle = move(item, 0.4).position.clone();
	expect(move(item, 1.5).position.distanceTo(points[2])).toBeCloseTo(0);
	expect(move(item, -1).position.distanceTo(points[0])).toBeCloseTo(0);
	expect(move(item, 0.4).position.distanceTo(middle)).toBeCloseTo(0);
});
