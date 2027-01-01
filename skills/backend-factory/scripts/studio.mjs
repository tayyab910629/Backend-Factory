// Orthographic illustration primitives. Coordinates use a horizontal xy plane and z up.
const n = (x) => Number(x.toFixed(2));
const point = (x, y, z) => [n(0.866 * (x - y)), n(0.45 * (x + y) - z)];
const escape = (s) =>
	String(s)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
const tint = (color, k) => {
	if (!/^#[a-f\d]{6}$/i.test(color)) throw Error("Use six-digit hex colours");
	return (
		"#" +
		color
			.slice(1)
			.match(/../g)
			.map((h) => {
				const v = parseInt(h, 16);
				return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)
					.toString(16)
					.padStart(2, "0");
			})
			.join("")
	);
};
export const palette = {
	ink: "#203448",
	steel: "#90a7ba",
	pearl: "#f3f2e9",
	sea: "#13b498",
	brass: "#f7ae43",
	signal: "#c5ff73",
	coral: "#ff6954",
};
export function studio() {
	let paint = [],
		defs = "",
		css = "",
		serial = 0;
	const gradients = new Map();
	const put = (s) => paint.push(s);
	const gradient = (color, stops, vertical = false) => {
		const key = [color, ...stops, vertical].join();
		if (!gradients.has(key)) {
			const id = "g" + serial++;
			defs +=
				'<linearGradient id="' +
				id +
				'" x2="' +
				(vertical ? 0 : 1) +
				'" y2="' +
				(vertical ? 1 : 0) +
				'">' +
				stops
					.map(
						(v, i) =>
							'<stop offset="' +
							n(i / (stops.length - 1)) +
							'" stop-color="' +
							tint(color, v) +
							'"/>',
					)
					.join("") +
				"</linearGradient>";
			gradients.set(key, "url(#" + id + ")");
		}
		return gradients.get(key);
	};
	function path(d, fill, stroke = "none", w = 1) {
		put(
			'<path d="' +
				d +
				'" fill="' +
				fill +
				'" stroke="' +
				stroke +
				'" stroke-width="' +
				w +
				'" stroke-linejoin="round" stroke-linecap="round"/>',
		);
	}
	function flat(x, y, z, inner) {
		put(
			'<g transform="matrix(.866 .45 -.866 .45 ' +
				point(x, y, z).join(" ") +
				')">' +
				inner +
				"</g>",
		);
	}
	function tile(x, y, z, w, d, color, r = 0) {
		tint(color, 0);
		flat(
			x,
			y,
			z,
			'<rect width="' +
				w +
				'" height="' +
				d +
				'" rx="' +
				r +
				'" fill="' +
				color +
				'"/>',
		);
	}
	function box(x, y, z, w, d, h, color, r = 3) {
		if (!(w > 0 && d > 0 && h > 0)) throw Error("Positive dimensions required");
		r = Math.max(0, Math.min(r, w / 2, d / 2));
		const pt = (a, b) => point(x + a, y + b, z + h);
		const a = pt(0, d - r),
			b = pt(r, d),
			c = pt(w - r, d),
			e = pt(w, d - r),
			f = pt(w, r),
			g = pt(w - r, 0);
		const lower = (q) => [q[0], n(q[1] + h)];
		const edge = (t) =>
			"M" +
			t(a) +
			"Q" +
			t(pt(0, d)) +
			" " +
			t(b) +
			"L" +
			t(c) +
			"Q" +
			t(pt(w, d)) +
			" " +
			t(e) +
			"L" +
			t(f) +
			"Q" +
			t(pt(w, 0)) +
			" " +
			t(g);
		const rim = edge((v) => v);
		// Soft contact on the plane below a substantial solid.
		if (w >= 26 && d >= 22 && h >= 3) {
			const lift = Math.min(6, h * 0.14);
			flat(
				x + lift * 0.8,
				y + lift * 0.3,
				z,
				'<rect x="-2" y="-2" width="' +
					(w + 5) +
					'" height="' +
					(d + 5) +
					'" rx="' +
					(r + 2) +
					'" fill="#020b16" opacity=".48" filter="url(#contact)"/>',
			);
		}
		path(
			rim +
				"L" +
				lower(g) +
				"Q" +
				lower(pt(w, 0)) +
				" " +
				lower(f) +
				"L" +
				lower(e) +
				"Q" +
				lower(pt(w, d)) +
				" " +
				lower(c) +
				"L" +
				lower(b) +
				"Q" +
				lower(pt(0, d)) +
				" " +
				lower(a) +
				"Z",
			gradient(color, [-0.23, 0.06, -0.16, -0.38, -0.45]),
			"#061825",
			0.8,
		);
		path(
			"M" +
				c +
				"Q" +
				pt(w, d) +
				" " +
				e +
				"L" +
				f +
				"Q" +
				pt(w, 0) +
				" " +
				g +
				"L" +
				lower(g) +
				"Q" +
				lower(pt(w, 0)) +
				" " +
				lower(f) +
				"L" +
				lower(e) +
				"Q" +
				lower(pt(w, d)) +
				" " +
				lower(c) +
				"Z",
			gradient(color, [-0.27, -0.5, -0.36]),
		);
		path(edge(lower), "none", "#081725", 0.8);
		if (h >= 8 && Math.min(w, d) > 16) {
			const bevel = Math.min(2.6, h * 0.11);
			const inset = (offset) => edge(([u, v]) => [u, n(v + offset)]);
			path(inset(h - bevel), "none", tint(color, 0.12), 0.72);
			path(inset(bevel), "none", tint(color, -0.58), 1.1);
			path(inset(bevel + 0.95), "none", tint(color, 0.22), 0.55);
			path("M" + c + "L" + lower(c), "none", tint(color, 0.28), 0.72);
		}
		flat(
			x,
			y,
			z + h,
			'<rect width="' +
				w +
				'" height="' +
				d +
				'" rx="' +
				r +
				'" fill="' +
				gradient(color, [0.24, 0.04, -0.1], true) +
				'" stroke="' +
				tint(color, 0.44) +
				'" stroke-width=".85"/>',
		);
		path(rim, "none", tint(color, 0.58), 0.85);
	}
	// Removable enclosure with a recessed gasket, service seam and four captive fasteners.
	function shell(x, y, z, w, d, h, color, r = 8) {
		if (w < 42 || d < 42 || h < 10)
			throw Error("Shell needs at least 42 × 42 × 10");
		const top = Math.min(6, h * 0.25);
		box(x + 1, y + 1, z, w - 2, d - 2, h - top - 2, color, r);
		box(x + 2, y + 2, z + h - top - 2, w - 4, d - 4, 2, "#121f2a", r);
		box(x, y, z + h - top, w, d, top, color, r);
		for (const a of [x + 8, x + w - 8])
			for (const b of [y + 8, y + d - 8]) {
				disc(a, b, z + h, 4, 0, palette.ink);
				bolt(a, b, z + h, 3);
			}
	}
	function vent(x, y, z, w, count, pitch = 5) {
		for (let i = 0; i < count; i++) {
			const b = y + i * pitch;
			tile(x, b, z, w, pitch * 0.65, palette.steel, pitch * 0.3);
			tile(x, b, z, w, pitch * 0.45, "#091727", pitch * 0.22);
		}
	}
	function disc(x, y, z, r, h, color, ribs = 0) {
		const [a, b] = point(x, y, z + h),
			w = n(1.225 * r),
			v = n(0.6364 * r);
		const oval = (s, fill, stroke) =>
			put(
				'<ellipse cx="' +
					a +
					'" cy="' +
					b +
					'" rx="' +
					n(w * s) +
					'" ry="' +
					n(v * s) +
					'" fill="' +
					fill +
					'" stroke="' +
					stroke +
					'" stroke-width=".75"/>',
			);
		if (h > 0) {
			path(
				"M" +
					(a - w) +
					" " +
					b +
					"v" +
					h +
					"a" +
					w +
					" " +
					v +
					" 0 0 0 " +
					2 * w +
					" 0v-" +
					h +
					"Z",
				gradient(color, [-0.58, -0.22, 0.18, -0.16, -0.49, -0.14, -0.6]),
				"#102532",
				0.7,
			);
			for (let i = 0; i < ribs; i++) {
				const t = (Math.PI * (i + 0.5)) / ribs;
				path(
					"M" + n(a + w * Math.cos(t)) + " " + n(b + v * Math.sin(t)) + "v" + h,
					"none",
					tint(color, -0.53),
					0.8,
				);
			}
		}
		oval(1, gradient(color, [0.14, 0.48, -0.09]), tint(color, 0.7));
		if (r >= 6) oval(1 - 1.5 / r, "none", tint(color, -0.24));
	}
	function bolt(x, y, z, r = 2.6) {
		disc(x, y, z, r, 1.4, palette.steel);
		line(
			[
				[x - r * 0.72, y, z + 1.5],
				[x + r * 0.72, y, z + 1.5],
			],
			palette.ink,
			0.95,
		);
	}
	function line(points, color, width = 1) {
		tint(color, 0);
		path("M" + points.map((q) => point(...q)).join("L"), "none", color, width);
	}
	function label(
		x,
		y,
		z,
		text,
		size = 14,
		color = palette.ink,
		face = "front",
	) {
		tint(color, 0);
		const axes = {
			front: ".866 .45 0 1",
			right: ".866 -.45 0 1",
			top: ".866 .45 -.866 .45",
			screen: "1 0 0 1",
		}[face];
		if (!axes) throw Error("Unknown face");
		put(
			'<text transform="matrix(' +
				axes +
				" " +
				point(x, y, z).join(" ") +
				')" font-size="' +
				size +
				'" text-anchor="middle" dy=".35em" fill="' +
				color +
				'" font-weight="700">' +
				escape(text) +
				"</text>",
		);
	}
	function motion(
		[dx, dy, dz],
		draw,
		{ delay = 0, duration = 1.45, loop = false } = {},
	) {
		const id = "m" + serial++,
			[x, y] = point(dx, dy, dz);
		css +=
			"@keyframes " +
			id +
			"{0%{transform:translate(" +
			x +
			"px," +
			y +
			"px)}75%,100%{transform:translate(0,0)}}." +
			id +
			"{animation:" +
			id +
			" " +
			duration +
			"s cubic-bezier(.22,.72,.27,1) " +
			delay +
			"s " +
			(loop ? "infinite alternate" : "1") +
			" both}";
		put('<g class="' + id + '">');
		draw();
		put("</g>");
	}

	// A change in a real input can replace any subset of the scene, in painter order.
	// Only inert, encoded descriptions cross into the page. No draft JS is shipped.
	let experiment;
	function choice(prompt, states) {
		if (
			experiment ||
			!Array.isArray(states) ||
			states.length < 2 ||
			states.length > 4
		)
			throw Error("Use one experiment with 2–4 states per scene");
		const text = (v, max) => {
			if (typeof v !== "string" || !v.trim() || v.length > max)
				throw Error("Expected a short description of the experiment");
			return v;
		};
		experiment = {
			prompt: text(prompt, 96),
			states: states.map(({ label, detail }) => ({
				label: text(label, 32),
				detail: text(detail, 240),
			})),
		};
		states.forEach(({ draw }, i) => {
			put(
				'<g data-option="' + i + '" display="' + (i ? "none" : "inline") + '">',
			);
			draw();
			put("</g>");
		});
	}
	function shadow(x, y, z, rx, ry = rx * 0.52, opacity = 0.64) {
		const [a, b] = point(x, y, z);
		put(
			`<ellipse cx="${a}" cy="${b}" rx="${rx}" ry="${ry}" opacity="${opacity}" fill="url(#shade)"/>`,
		);
	}
	function orb(x, y, z, r, color) {
		const key = "o" + serial++,
			[a, b] = point(x, y, z);
		defs += `<radialGradient id="${key}" cx=".31" cy=".23" r=".78">${[0.87, 0.22, -0.1, -0.54, -0.3].map((k, i) => '<stop offset="' + [0, 0.19, 0.53, 0.91, 1][i] + '" stop-color="' + tint(color, k) + '"/>').join("")}</radialGradient>`;
		put(
			`<circle cx="${a}" cy="${b}" r="${r}" fill="url(#${key})" stroke="${tint(color, -0.6)}" stroke-width=".55"/>`,
		);
	}
	function lamp(x, y, z, r, color, lit = true) {
		disc(x, y, z, r, 2, palette.ink);
		const key = "l" + serial++,
			[a, b] = point(x, y, z + 3);
		if (lit) {
			defs += `<radialGradient id="${key}"><stop stop-color="${tint(color, 0.45)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
			put(
				`<circle cx="${a}" cy="${b}" r="${r * 3.8}" opacity=".62" fill="url(#${key})"/>`,
			);
		}
		orb(x, y, z + 3, r * 0.78, lit ? color : tint(color, -0.68));
	}
	// Round the elbows only, preserving the exact end points.
	function tube(points, width, color, bend = 12) {
		if (points.length < 2) throw Error("Tube needs two endpoints");
		const pts = points.map((q) => point(...q));
		const near = ([x, y], [a, b]) => {
			const ratio = Math.min(0.45, bend / (Math.hypot(a - x, b - y) || 1));
			return [n(x + (a - x) * ratio), n(y + (b - y) * ratio)];
		};
		const d =
			"M" +
			pts[0] +
			pts
				.slice(1, -1)
				.map(
					(q, i) =>
						"L" + near(q, pts[i]) + " Q" + q + " " + near(q, pts[i + 2]),
				)
				.join("") +
			" L" +
			pts.at(-1);
		for (const [k, size, dy] of [
			[-0.8, 1.12, 0.04],
			[-0.39, 1, 0],
			[0.04, 0.72, -0.1],
			[0.63, 0.2, -0.22],
		]) {
			put('<g transform="translate(0 ' + n(width * dy) + ')">');
			path(d, "none", tint(color, k), n(width * size));
			put("</g>");
		}
	}
	// Sample motion in world coordinates, then project. Offsets are relative to the drawn pose.
	function travel(
		[dx, dy, dz],
		draw,
		{
			delay = 0,
			duration = 1.6,
			lift = 0,
			turn = 0,
			pivot = [0, 0, 0],
			bounce = 0,
			loop = false,
		} = {},
	) {
		const id = "m" + serial++,
			[u, v] = point(...pivot);
		const frames = [];
		for (let i = 0; i <= 32; i++) {
			const t = i / 32;
			const a = bounce ? Math.min(1, t / 0.75) : t;
			const s = a * a * (3 - 2 * a),
				fall =
					bounce && t > 0.75
						? bounce *
							Math.abs(Math.sin((t - 0.75) * 8 * Math.PI)) *
							(1 - t) *
							4
						: 0;
			const [x, y] = point(
				dx * (1 - s),
				dy * (1 - s),
				dz * (1 - s) + 4 * lift * a * (1 - a) + fall,
			);
			frames.push(
				`${i * 3.125}%{transform:translate(${x}px,${y}px) rotate(${n(turn * (1 - s))}deg)}`,
			);
		}
		css += `@keyframes ${id}{${frames.join("")}}.${id}{transform-origin:${u}px ${v}px;animation:${id} ${duration}s linear ${delay}s ${loop ? "infinite alternate" : "1"} both}`;
		put('<g class="' + id + '">');
		draw();
		put("</g>");
	}
	function svg({ title = "", origin = [310, 269], scale = 1 } = {}) {
		return (
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456" font-family="Arial,sans-serif"><title>' +
			escape(title) +
			"</title>" +
			(experiment
				? '<metadata id="experiment">' +
					Buffer.from(JSON.stringify(experiment)).toString("base64") +
					"</metadata>"
				: "") +
			"<defs>" +
			defs +
			'<filter id="contact" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.5"/></filter><radialGradient id="stage"><stop stop-color="#29495c"/><stop offset="1" stop-color="#0e2331"/></radialGradient><radialGradient id="shade"><stop stop-color="#020b13" stop-opacity=".76"/><stop offset="1" stop-color="#020b13" stop-opacity="0"/></radialGradient><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#c4eeff" opacity=".14"/></pattern></defs><style>@media (prefers-reduced-motion:no-preference){' +
			css +
			'}</style><rect width="620" height="456" fill="url(#stage)"/><rect width="620" height="456" fill="url(#dots)"/><ellipse cx="310" cy="331" rx="281" ry="99" fill="url(#shade)"/><g transform="translate(' +
			origin.join(" ") +
			") scale(" +
			scale +
			')">' +
			paint.join("") +
			"</g></svg>"
		);
	}
	return {
		shell,
		vent,
		choice,
		travel,
		orb,
		tube,
		shadow,
		lamp,
		box,
		tile,
		disc,
		bolt,
		line,
		label,
		flat,
		motion,
		svg,
		put,
		point,
	};
}
