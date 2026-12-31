import { test, expect } from "vitest";
import {
	stroke,
	drivePitch,
	spur,
} from "../../packages/factory/src/transmission";
test("the slider stays on its guide, the pin stays on its crank, and the reducer stays phased", () => {
	expect(drivePitch * (13 + 24)).toBeCloseTo(1.24, 10);
	for (let i = 0; i <= 200; i++) {
		const a = stroke(i / 200);
		expect(Math.hypot(a.x, a.y - 3.63)).toBeCloseTo(0.34, 10);
		expect(a.x + Math.sin(a.tilt) * 1.32).toBeCloseTo(0, 10);
		expect(a.y - Math.cos(a.tilt) * 1.32).toBeCloseTo(a.height, 10);
		expect(24 * a.angle + 13 * a.pinion).toBeCloseTo(Math.PI, 10);
		expect(a.height).toBeGreaterThanOrEqual(1.96999);
	}
	expect(stroke(0.25).height - 0.38).toBeCloseTo(1.59, 8);
	expect(stroke(0.41).height).toBeCloseTo(stroke(0).height, 8);
});
test("gears have finite faces and a constant axial thickness", () => {
	for (const n of [13, 18, 24, 32]) {
		const gear = spur(n * drivePitch, n, 0.116);
		gear.computeBoundingBox();
		expect(gear.attributes.position.array.every(Number.isFinite)).toBe(true);
		expect(gear.boundingBox!.max.z - gear.boundingBox!.min.z).toBeCloseTo(
			0.128,
		);
		gear.dispose();
	}
});
import { travel } from "../../packages/factory/src/transmission";
test("hold the parcel through stamping, drawer opening and four right-angle transfers", () => {
	expect(travel(0.195, true, false).x).toBeCloseTo(-3.45);
	expect(travel(0.305, true, false).x).toBeCloseTo(-3.45);
	for (const p of [0.467, 0.525, 0.57, 0.64])
		expect(travel(p, false, true).x).toBeCloseTo(0.7);
	for (const [p, x, z] of [
		[0.575, 2.78, 1.55],
		[0.66, 2.78, -1.35],
		[0.77, 5.56, -1.35],
		[0.858, 5.56, 1.55],
	]) {
		const pose = travel(p, true, false);
		expect(pose.x).toBeCloseTo(x);
		expect(pose.z).toBeCloseTo(z);
	}
	expect(travel(1, false, true).x).toBeCloseTo(travel(1, true, false).x);
});
