import type { Project } from "../../core/src/map";
import { plant, layout } from "./project";
import { Studio } from "./lighting";
import { useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { Run } from "../../core/src";
import { depot } from "./depot";
import * as T from "three";
const stress = location.search.includes("fixture=parallel&stress");
const args = new URLSearchParams(location.search),
	angle = args.get("angle"),
	preview = args.has("preview");
export interface Props {
	map?: Project;
	running?: boolean;
	light?: boolean;
	run?: Run;
	services?: string;
	time: () => number;
	selected?: string;
	follow?: boolean;
	fit?: number;
	view?: string;
	choose?: (role: string, run?: Run, spanId?: string) => void;
	camera?: {
		pos: T.Vector3;
		target: T.Vector3;
		zoom: number;
		views: Set<() => void>;
	};
}
function World({
	light,
	map,
	run,
	time,
	selected,
	follow,
	fit,
	view,
	choose,
	camera,
	services = "",
}: Props) {
	const invalidate = useThree((s) => s.invalidate);
	// A paused comparison only needs another frame when the peer camera moves.
	useEffect(() => {
		if (!camera) return;
		camera.views.add(invalidate);
		return () => {
			camera.views.delete(invalidate);
		};
	}, [camera, invalidate]);
	useLayoutEffect(() => {
		invalidate();
	});
	const rows = Math.ceil((services ? services.split(",").length : 0) / 3);
	const w = useMemo(
			() =>
				map ? plant(map) : depot(preview, services ? services.split(",") : []),
			[services, map],
		),
		size = useThree((x) => x.size);
	const control = useRef<any>(null),
		cam = useThree((x) => x.camera),
		gl = useThree((x) => x.gl);
	const bench = useMemo(() => {
		if (!stress) return;
		const second = depot(false);
		w.root.position.z = 5.6;
		second.root.position.z = -5.6;
		const batches = new T.InstancedMesh(
			new T.BoxGeometry(0.24, 0.24, 0.32),
			new T.MeshStandardMaterial({ color: 0xef8137 }),
			100,
		);
		batches.frustumCulled = false;
		return { second, batches };
	}, [w]);
	const init = useRef(false);
	function hint(e: { object: T.Object3D }) {
		let m: T.Object3D | null = e.object;
		while (m && !m.userData.role) m = m.parent;
		const role = m?.userData.role;
		const operations =
			run?.ops.filter((o) => o.role === role || "@" + o.service === role) ?? [];
		gl.domElement.title =
			role?.startsWith("#") && map
				? map.nodes[Number(role.slice(1))]?.detail
				: role === "follow"
					? "Follow this parcel"
					: role
						? role.toUpperCase() +
							" · " +
							(operations.length
								? operations
										.slice(0, 5)
										.map((o) => o.label + " " + (o.b - o.a).toFixed(2) + " ms")
										.join(", ")
								: "No recorded operation")
						: "Drag to rotate · Scroll to zoom";
		gl.domElement.style.cursor = role ? "pointer" : "grab";
	}
	const tween = useRef<((t: number) => void) | null>(null);
	const mounted = useRef(false);
	useLayoutEffect(() => {
		const c = control.current;
		const startPos = cam.position.clone(),
			startZoom = cam.zoom,
			startTarget = c?.target.clone() ?? new T.Vector3();
		const dest = new T.Vector3(
			...((angle === "side"
				? [16, 6, 6]
				: angle === "front"
					? [1, 5, 18]
					: size.width < size.height
						? [12, 16, 12]
						: [7.3, 10.2, 18]) as [number, number, number]),
		);
		let zoom = stress
			? 40
			: angle === "close"
				? Math.min(size.width / 10.6, size.height / 7.4)
				: Math.min(
						size.width / (preview ? 15 : 21.7 + rows * 3.8),
						size.height / (preview ? 10.7 : 11.75 + rows * 4.6),
					);
		const target = new T.Vector3(
			preview ? -1.33 : 0,
			preview ? 2.53 : 1.06,
			preview ? 1.3 : -3 * rows,
		);
		const cuts: Record<string, number[]> = {
			press: [-3.45, 2.68, 1.55, 7, 6.4, 17, 6.96],
			cache: [0.7, 2.28, 1.4, -3.6, 4.2, 17, 5.48],
			store: [4.15, 2.54, -2.65, 7, 7, 17, 6.48],
			return: [7.23, 2.27, 2.28, 2.3, 4, 17, 4.85],
			drive: [-4.02, 3.8, 2.67, 7, 5.8, 18, 4.06],
		};
		if (map) {
			const { points, width, depth } = layout(map);
			const point =
				(map.guided && follow) || points.length === 1
					? points[0]
					: points[Number(view?.slice(1) || "-1")];
			target.set(point?.x ?? 0, point ? 2.48 : 1.84, point?.z ?? 0);
			dest.set(6.2, point ? 7 : 12, 18);
			zoom = Math.min(
				size.width /
					(point ? (map.guided ? 6.4 : 7) : width + 0.34 * depth + 1),
				size.height /
					(point
						? map.guided
							? 7.1
							: 7.9
						: 4.7 + 0.55 * depth + 0.155 * width),
			);
		}
		const cut = cuts[view ?? ""];
		if (cut) {
			target.set(cut[0], cut[1], cut[2]);
			dest.set(cut[3], cut[4], cut[5]);
			zoom = Math.min(size.width / (cut[6] * 0.9), size.height / cut[6]);
		}
		dest.add(target);
		const t0 = performance.now();
		const move = (now: number) => {
			const t = Math.min(1, Math.max(0, (now - t0) / 580)),
				u = t * t * (3 - 2 * t);
			cam.position.lerpVectors(startPos, dest, u);
			cam.zoom = startZoom * (zoom / startZoom) ** u;
			cam.updateProjectionMatrix();
			if (c) {
				c.target.lerpVectors(startTarget, target, u);
				c.update();
			} else cam.lookAt(target);
			if (t >= 1) tween.current = null;
		};
		if (
			!mounted.current ||
			matchMedia("(prefers-reduced-motion: reduce)").matches ||
			stress
		)
			move(t0 + 600);
		else tween.current = move;
		mounted.current = true;
		init.current = true;
		gl.shadowMap.needsUpdate = true;
	}, [size, fit, cam, gl, rows, view, map, map?.guided && follow]);
	useEffect(
		() => () => {
			w.root.traverse((m) => {
				if (m instanceof T.Mesh) {
					m.geometry.dispose();
					m.material.map?.dispose();
					m.material.dispose();
					if (m instanceof T.InstancedMesh) m.dispose();
				}
			});
		},
		[w],
	);
	useEffect(() => {
		init.current = true;
	}, [run, selected]);
	const prev = useRef(-1);
	useFrame(() => {
		tween.current?.(performance.now());
		if (tween.current) invalidate();
		const p = stress ? (performance.now() % 4000) / 4000 : time();
		if (bench) {
			bench.second.update(p, run);
			bench.second.parcel.visible = false;
			const matrix = new T.Matrix4();
			for (let i = 0; i < 100; i++)
				bench.batches.setMatrixAt(
					i,
					matrix.makeTranslation(
						((((i % 50) / 50 + p) % 1) - 0.5) * 16,
						1.19,
						1.55 + (i < 50 ? 5.6 : -5.6),
					),
				);
			bench.batches.instanceMatrix.needsUpdate = true;
		}
		if (p !== prev.current || init.current) {
			gl.shadowMap.needsUpdate = true;
			prev.current = p;
			init.current = false;
		}
		const rendered = w.update(p, run, selected);
		if (rendered) {
			const el = gl.domElement;
			const attributes = [
				rendered.kind,
				rendered.hasLane ? "warehouse" : "direct",
				rendered.outcome,
				rendered.faults.map((o) => o.role).join(","),
				rendered.drawer > 0 ? "drawer" : rendered.gate > 0 ? "gate" : "rest",
			].join("|");
			if (el.dataset.machine !== attributes) el.dataset.machine = attributes;
		}
		if (stress) w.parcel.visible = false;
		const c = control.current;
		if (c && follow && map?.guided) {
			const delta = w.parcel.position.x - c.target.x;
			cam.position.x += delta;
			c.target.x += delta;
			c.update();
		} else if (c && follow && run) {
			cam.position.add(w.parcel.position).sub(c.target);
			c.target.copy(w.parcel.position);
			c.update();
		}
		if (camera && c && !follow) {
			if (c._active) {
				camera.pos.copy(cam.position);
				camera.target.copy(c.target);
				camera.zoom = cam.zoom;
				for (const redraw of camera.views) if (redraw !== invalidate) redraw();
			} else if (camera.zoom) {
				cam.position.copy(camera.pos);
				c.target.copy(camera.target);
				cam.zoom = camera.zoom;
				cam.updateProjectionMatrix();
				c.update();
			}
		}
	});
	return (
		<>
			{!stress && !light && gl.extensions.has("EXT_color_buffer_float") && (
				<Studio />
			)}
			<hemisphereLight
				args={[
					0xfff9ed,
					0xe3efff,
					stress || light || !gl.extensions.has("EXT_color_buffer_float")
						? 1.68
						: 0.49,
				]}
			/>
			<directionalLight
				position={[-7, 10, 5]}
				color="#fff1dc"
				intensity={2.65}
				shadow-radius={3.6}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-camera-left={-13}
				shadow-camera-right={13}
				shadow-camera-top={13}
				shadow-camera-bottom={-13}
				shadow-normalBias={0.012}
				shadow-bias={-0.000065}
			/>
			<directionalLight
				position={[3, 6, -5]}
				color="#d8efff"
				intensity={0.98}
			/>
			{bench && (
				<>
					<primitive object={bench.second.root} />
					<primitive object={bench.batches} />
				</>
			)}
			<primitive
				object={w.root}
				onPointerMove={hint}
				onClick={(e: {
					object: T.Object3D;
					delta: number;
					stopPropagation?: () => void;
				}) => {
					if (e.delta > 4) return;
					let m: T.Object3D | null = e.object;
					while (m && !m.userData.role) m = m.parent;
					if (m && choose) {
						e.stopPropagation?.();
						const role = m.userData.role;
						const at = time() * (run?.duration ?? 0);
						const candidates = run?.ops.filter((o, i) =>
							role.startsWith("#")
								? map?.nodes[+role.slice(1)]?.indices?.includes(i)
								: role.startsWith("@")
									? "@" + o.service === role
									: o.service === run.root.service && o.role === role,
						);
						const op =
							role === "return" || role === "intake" || role === "follow"
								? run?.root
								: (candidates?.find((o) => o.a <= at && at < o.b) ??
									candidates?.[0]);
						choose(role, run, op?.spanId);
					}
				}}
			/>
			<OrbitControls
				ref={control}
				makeDefault
				maxPolarAngle={1.54}
				minZoom={6}
				maxZoom={400}
				onStart={() => {
					tween.current = null;
					control.current._active = true;
				}}
				onEnd={() => {
					control.current._active = false;
				}}
			/>
		</>
	);
}
export function Factory(props: Props) {
	return (
		<Canvas
			orthographic
			frameloop={stress || props.running ? "always" : "demand"}
			shadows={stress || props.light ? false : "percentage"}
			camera={{ near: 0.1, far: 150 }}
			dpr={
				stress || props.light
					? 1
					: Math.min(
							1.5,
							Math.max(
								1,
								Math.sqrt(4_000_000 / (window.innerWidth * window.innerHeight)),
							),
						)
			}
			gl={{ antialias: true, preserveDrawingBuffer: true }}
			onCreated={(s) => {
				s.gl.shadowMap.autoUpdate = false;
				s.gl.shadowMap.needsUpdate = true;
			}}
		>
			<color attach="background" args={["#ffffff"]} />
			<World {...props} />
		</Canvas>
	);
}
