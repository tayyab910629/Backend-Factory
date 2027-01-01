import { art } from "./matchArt";
import { matchScene } from "./matchScenes";
import { stadium, pins } from "./Stadium";
import { useRef, useLayoutEffect } from "react";
import type { Theme } from "../../../packages/core/src/story";
import type { Journey } from "../../../packages/core/src/map";
type Frame = {
	onExplore?: (index: number) => void;
	onPick?: (i: number) => void;
	payment: boolean;
	theme: Theme;
	project: string;
	title: string;
	steps: Journey["nodes"];
	index: number;
	phase: number;
	mode: string;
	error?: boolean;
};
const colors = {
	Sports: "#b3f66c",
	Commerce: "#ffb76f",
	Finance: "#70dcff",
	Messaging: "#d5acff",
	Learning: "#ffe474",
	Software: "#69ead7",
};
export function Film(props: Frame) {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => {
		const ctx = ref.current?.getContext("2d");
		if (ctx) {
			ctx.save();
			paint(ctx, props);
			ctx.restore();
		}
	}, [props]);
	return (
		<canvas
			onClick={(e) => {
				const b = e.currentTarget.getBoundingClientRect();
				const s = Math.min(b.width / 1440, b.height / 810),
					x = (e.clientX - b.left - b.width / 2) / s + 720,
					y = (e.clientY - b.top - b.height / 2) / s + 405;
				if (props.onExplore && props.theme === "Sports") {
					const marker = pins.findIndex(
						([a, b]) => Math.hypot(a - x, b - y) < 31,
					);
					if (marker >= 0 && marker < props.steps.length) {
						props.onExplore(marker);
						return;
					}
				}
				if (y > 700 && y < 784 && x >= 65 && x < 1375)
					props.onPick?.(Math.floor(((x - 65) * props.steps.length) / 1310));
			}}
			className="film"
			data-scene={props.payment ? props.steps[props.index]?.kind : undefined}
			data-theme={props.theme}
			ref={ref}
			width={1440}
			height={810}
			aria-label={props.theme + " · " + props.steps[props.index]?.name}
		/>
	);
}
function paint(
	c: CanvasRenderingContext2D,
	{
		onExplore,
		payment,
		theme,
		project,
		title,
		steps,
		index,
		phase,
		mode,
		error,
	}: Frame,
) {
	const n = steps[index];
	if (!n) return;
	const white = "#f1f6f6",
		muted = "#a1b8c7",
		ink = "#0a1722",
		accent = colors[theme],
		red = "#ff977d",
		signal =
			error || n.kind === "failure" || n.name.includes("Error handler")
				? red
				: accent;
	const ease = (v: number) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;
	const u = ease(phase * 2.4),
		pi = Math.PI;
	function box(
		x: number,
		y: number,
		w: number,
		h: number,
		r: number | number[],
		color: string,
	) {
		c.beginPath();
		c.roundRect(x, y, w, h, r);
		c.fillStyle = color;
		c.fill();
	}
	function circle(x: number, y: number, r: number, color: string, stroke = 0) {
		c.beginPath();
		c.arc(x, y, r, 0, 2 * pi);
		if (stroke) {
			c.lineWidth = stroke;
			c.strokeStyle = color;
			c.stroke();
		} else {
			c.fillStyle = color;
			c.fill();
		}
	}
	function line(
		x: number,
		y: number,
		X: number,
		Y: number,
		color: string,
		w = 2,
	) {
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(X, Y);
		c.lineWidth = w;
		c.strokeStyle = color;
		c.stroke();
	}
	function text(
		s: string,
		x: number,
		y: number,
		size: number,
		color = white,
		width = 1200,
		bold = false,
		mono = false,
	) {
		c.fillStyle = color;
		c.font =
			(bold ? "700 " : "500 ") +
			size +
			"px " +
			(mono ? "Consolas,monospace" : "Segoe UI,Arial");
		c.fillText(s, x, y, width);
	}
	function wrap(
		s: string,
		x: number,
		y: number,
		width: number,
		size: number,
		color: string,
		bold = false,
		max = 3,
	) {
		text("", x, y, size, color, width, bold);
		const rows: string[] = [];
		let row = "";
		for (const word of s.split(" ")) {
			if (row && c.measureText(row + " " + word).width > width) {
				rows.push(row);
				row = "";
			}
			row += (row ? " " : "") + word;
		}
		rows.push(row);
		for (const [i, r] of rows.slice(0, max).entries()) {
			text(
				r + (i === max - 1 && rows.length > max ? "…" : ""),
				x,
				y,
				size,
				color,
				width,
				bold,
			);
			y += size * 1.21;
		}
		return y;
	}
	c.fillStyle = ink;
	c.fillRect(0, 0, 1440, 810);
	const glow = c.createRadialGradient(1060, 380, 30, 1060, 380, 670);
	glow.addColorStop(0, theme === "Sports" ? "#1b4945" : accent + "29");
	glow.addColorStop(1, ink);
	c.fillStyle = glow;
	c.fillRect(0, 0, 1440, 810);
	for (let i = 660; i < 1440; i += 26)
		for (let j = 110; j < 710; j += 26) circle(i, j, 1.25, "#ffffff1a");
	text(
		theme.toUpperCase() + "   /   " + project,
		65,
		68,
		22,
		accent,
		820,
		true,
		true,
	);
	c.textAlign = "right";
	text(mode, 1370, 68, 20, muted, 470, false, true);
	c.textAlign = "left";
	line(65, 100, 1375, 100, "#ffffff26");
	const count = steps.length;
	const num = (i: number) => String(i + 1).padStart(2, "0");
	text(
		num(index) + "   /   " + num(count - 1) + "    " + title.toUpperCase(),
		67,
		189,
		21,
		signal,
		550,
		true,
		true,
	);
	if (payment) {
		const surface = art(c, phase);
		const left = 521,
			top = 117;
		c.save();
		c.translate(left, top);
		c.beginPath();
		c.roundRect(0, 0, 865, 596, 33);
		c.clip();
		c.translate(432, 298);
		const scale = 0.967 + 0.037 * ease(phase);
		c.scale(scale, scale);
		c.translate(-450, -325);
		matchScene(
			surface,
			n.kind,
			title === "Saved card",
			title === "Checkout failure",
		);
		c.restore();
		c.textAlign = "left";
		const base = wrap(
			n.name,
			64,
			272 + 10 * (1 - u),
			428,
			n.name.length > 26 ? 44 : 52,
			white,
			true,
		);
		wrap(n.detail, 66, base + 18, 410, 26, "#c8d8e3", false, 6);
		box(65, 603, 4, 73, 2, signal);
		text(n.method, 82, 630, 20, signal, 404, true, true);
		text(
			n.file.split("/").pop()! + " · L" + n.line,
			82,
			667,
			18,
			muted,
			406,
			false,
			true,
		);
		for (let i = 0; i < count; i++) {
			const span = 1310 / count;
			box(65 + i * span, 750, span - 6, 6, 3, "#ffffff32");
			if (i <= index)
				box(
					65 + i * span,
					750,
					(span - 6) * (i === index ? phase : 1),
					6,
					3,
					signal,
				);
		}
		return;
	}
	const baseline = wrap(
		n.name,
		62,
		279 + 12 * (1 - u),
		556,
		n.name.length > 32 ? 40 : n.name.length > 17 ? 49 : 65,
		white,
		true,
	);
	wrap(n.detail, 67, baseline + 17, 535, 27, "#c4d3dc", false, 4);
	box(66, 609, 4, 65, 2, signal);
	text(n.method || n.kind.toUpperCase(), 88, 631, 22, signal, 512, true, true);
	text(
		n.file.split("/").pop()! + (n.line ? "  ·  L" + n.line : ""),
		88,
		669,
		20,
		muted,
		510,
		false,
		true,
	);
	const w = 1310 / count;
	for (let i = 0; i < count; i++) {
		box(65 + i * w, 740, w - 7, 6, 3, "#ffffff29");
		if (i <= index)
			box(65 + i * w, 740, (w - 7) * (i === index ? phase : 1), 6, 3, signal);
	}
	c.save();
	c.translate(1030, 413);
	const topic = (title + " " + n.name + " " + n.method).toLowerCase();
	const money = /checkout|payment|invoice|billing|price|refund|ledger/.test(
		topic,
	);
	const identity = /auth|login|permission|token|password|identity|consent/.test(
		n.name.toLowerCase(),
	);
	const receipt = money || theme === "Finance";
	if (theme === "Sports") {
		c.restore();
		stadium(c, phase, index, n.name, onExplore ? count : 0);
		return;
	}
	if (theme === "Commerce") {
		box(-287, -172, 574, 381, 14, "#f9e5ca");
		box(-252, -92, 504, 259, 6, "#213541");
		for (let i = 0; i < 10; i++) {
			const x = -310 + i * 62;
			box(x, -225, 62, 123, [6, 6, 28, 28], i % 2 ? white : accent);
		}
		for (let i = 0; i < 3; i++) {
			const x = -219 + i * 154;
			const h = 99 + i * 25;
			box(x, 139 - h, 128, h, 7, i === index % 3 ? accent : "#b68865");
			box(x + 53, 139 - h, 22, h, 0, "#f9dbad");
			box(x + 12, 105, 48, 21, 3, white);
			for (let j = 0; j < 10; j++)
				line(x + 16 + 4 * j, 108, x + 16 + 4 * j, 122, ink, 1 + (j % 2));
		}
		line(-240, -59 + u * 205, 240, -59 + u * 205, accent, 4);
	} else if (theme === "Messaging") {
		for (let i = 0; i < 3; i++) {
			const x = i % 2 ? -135 : -290,
				y = -203 + i * 146;
			box(x, y, 420, 112, 30, i % 2 ? accent : "#29405a");
			circle(x + 53, y + 56, 28, i % 2 ? ink : white);
			text(
				steps[(index + i) % count].name,
				x + 101,
				y + 65,
				24,
				i % 2 ? ink : white,
				275,
				true,
			);
			line(x + 104, y + 83, x + 104 + 210 * u, y + 83, ink + "88", 3);
		}
	} else if (theme === "Learning") {
		for (const d of [-1, 1]) {
			box(d === 1 ? 0 : -289, -184, 289, 382, 14, d === 1 ? white : "#e6d9bc");
			for (let i = 0; i < 10; i++) {
				const x = d === 1 ? 35 : -254;
				line(x, -135 + i * 31, x + 205, -135 + i * 31, "#879499", 3);
			}
		}
		box(34, -149 + (index % 10) * 31, 206 * u, 26, 4, accent + "bd");
		box(-15, -189, 30, 414, 2, "#e17a45");
	} else if (theme === "Software") {
		box(-312, -198, 624, 396, 24, "#162d3d");
		for (let i = 0; i < 3; i++)
			circle(-275 + i * 28, -158, 8, [red, "#ffe474", accent][i]);
		for (
			let i = Math.max(0, index - 2), row = 0;
			i < Math.min(count, Math.max(0, index - 2) + 5);
			i++, row++
		) {
			const y = -87 + row * 55;
			if (index === i) box(-289, y - 34, 575, 48, 8, accent + "22");
			text(
				num(i) + "   " + (steps[i].method || steps[i].name),
				-267,
				y,
				24,
				i === index ? accent : muted,
				520,
				true,
				true,
			);
		}
	} else {
		for (let i = 0; i < 8; i++) circle(0, 0, 185 + i * 18, accent + "39", 2);
	}
	if (receipt || identity || error) {
		c.save();
		c.translate(5, 15 + (1 - u) * 42);
		c.rotate(0.045);
		c.shadowColor = "#020c19aa";
		c.shadowBlur = 36;
		c.shadowOffsetY = 16;
		box(-230, -158, 460, 316, 24, "#f6f6ed");
		c.shadowBlur = 0;
		c.shadowOffsetY = 0;
		box(-230, -158, 460, 65, 20, signal);
		box(-230, -125, 460, 32, 0, signal);
		text(
			error ? "REQUEST FAILED" : identity ? "ACCESS REVIEW" : "TRANSACTION",
			-195,
			-116,
			21,
			ink,
			385,
			true,
			true,
		);
		if (identity) {
			circle(-147, -15, 26, ink);
			box(-187, 16, 80, 39, 14, ink);
			for (let i = 0; i < 3; i++)
				box(-58, -34 + i * 35, 211 - 25 * i, 10, 5, "#71968b");
			line(-201, -57 + 120 * u, 192, -57 + 120 * u, "#098770", 4);
		} else {
			text(n.name, -196, -26, 32, ink, 391, true);
			text(n.method || n.kind, -196, 19, 20, "#3a5363", 390, false, true);
			line(-196, 48, 196, 48, "#cad6d1", 2);
		}
		for (let j = 0; j < 54; j++)
			line(
				-190 + j * 5,
				80,
				-190 + j * 5,
				118,
				ink,
				1 + ((j * 17 + index) % 3),
			);
		text(
			num(index) + " / " + num(count - 1),
			105,
			108,
			20,
			ink,
			90,
			true,
			true,
		);
		c.restore();
	}
	c.restore();
}
