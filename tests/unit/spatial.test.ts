import { test, expect } from "vitest";
import {
	Vector3,
	Object3D,
	OrthographicCamera,
	Box3,
	CylinderGeometry,
	Mesh,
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
	gearPair,
	sliderCrank,
} from "../../skills/backend-factory/scripts/mechanics.mjs";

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
