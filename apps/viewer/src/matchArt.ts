// Local vector artwork in a 900 × 650 stage. Poses use the film clock so seeking
// produces exactly the same frame as playback.
export const ink = "#10243a",
	dark = "#081728",
	cream = "#fffae9",
	mint = "#a2f4cc",
	lime = "#d7fa6a",
	teal = "#007569",
	sun = "#ffba57",
	red = "#ff6849",
	skin = "#c86b43",
	light = "#eb9461",
	shade = "#88412e",
	blue = "#284963";
export const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const ease = (t: number) => {
	const a = clamp(t);
	return a * a * (3 - 2 * a);
};
export function art(c: CanvasRenderingContext2D, t: number) {
	c.lineJoin = "round";
	c.lineCap = "round";
	type Paint = string | CanvasGradient;
	function r(
		x: number,
		y: number,
		w: number,
		h: number,
		d: number,
		color: Paint,
	) {
		c.fillStyle = color;
		c.beginPath();
		c.roundRect(x, y, w, h, d);
		c.fill();
	}
	function o(x: number, y: number, rx: number, ry: number, color: Paint) {
		c.fillStyle = color;
		c.beginPath();
		c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		c.fill();
	}
	function l(
		x: number,
		y: number,
		X: number,
		Y: number,
		size: number,
		color: Paint,
	) {
		c.strokeStyle = color;
		c.lineWidth = size;
		c.beginPath();
		c.moveTo(x, y);
		c.lineTo(X, Y);
		c.stroke();
	}
	function p(s: string, color: Paint, width = 0) {
		const a = new Path2D(s);
		if (width) {
			c.strokeStyle = color;
			c.lineWidth = width;
			c.stroke(a);
		} else {
			c.fillStyle = color;
			c.fill(a);
		}
	}
	function label(
		s: string,
		x: number,
		y: number,
		size: number,
		color = ink,
		max = 400,
		align: CanvasTextAlign = "center",
	) {
		c.fillStyle = color;
		c.font = "bold " + size + "px Segoe UI,Arial";
		c.textAlign = align;
		c.fillText(s, x, y, max);
	}
	function grad(
		x: number,
		y: number,
		X: number,
		Y: number,
		...colors: string[]
	) {
		const g = c.createLinearGradient(x, y, X, Y);
		colors.forEach((k, i) => g.addColorStop(i / (colors.length - 1), k));
		return g;
	}
	function group(
		x: number,
		y: number,
		scale: number,
		rot: number,
		draw: () => void,
	) {
		c.save();
		c.translate(x, y);
		c.rotate(rot);
		c.scale(scale, scale);
		draw();
		c.restore();
	}
	function halo(x: number, y: number, size: number, color: string) {
		const a = c.createRadialGradient(x, y, 0, x, y, size);
		a.addColorStop(0, color);
		a.addColorStop(1, color.slice(0, 7) + "00");
		r(x - size, y - size, size * 2, size * 2, 0, a);
	}
	function tick(x: number, y: number, scale: number, color = ink) {
		group(x, y, scale, 0, () => p("M-16 0 L-5 11 L17 -13", color, 6));
	}
	function ball(x: number, y: number, s: number, angle = 0) {
		group(x, y, s, angle, () => {
			o(0, 0, 48, 48, grad(-30, -39, 30, 44, cream, "#d3e4dc", "#789797"));
			for (let i = 0; i < 5; i++)
				group(0, 0, 1, (i * 2 * Math.PI) / 5, () => {
					p("M-12 -40 L-7 -46 L7 -46 L14 -38 L0 -29Z", ink);
					l(0, -29, 0, -15, 2, ink);
					l(13, -39, 33, -25, 1.5, ink);
				});
			p("M0 -17 L16 -5 L10 13 L-10 13 L-16 -5Z", ink);
			o(-17, -24, 12, 6, "#ffffff55");
		});
	}
	function coin(x: number, y: number, s: number, tilt = 0) {
		group(x, y, s, tilt, () => {
			o(0, 8, 44, 27, "#9b4c25");
			for (let i = -40; i < 42; i += 5)
				l(i, 2, i, 7 + 26 * Math.sqrt(1 - (i * i) / 1936), 2, "#ed9732");
			o(0, 0, 44, 27, grad(-30, -20, 30, 24, "#fff7b1", "#f9b93c", "#ffee97"));
			o(0, 0, 35, 21, "#bd7226");
			o(0, 2, 34, 20, sun);
			p("M-14 2 L0 -10 L15 0 L0 11Z", "#fff4ae");
		});
	}
	function shirt(x: number, y: number, s: number, col: string) {
		group(x, y, s, 0, () => {
			p(
				"M-23 -47 L-60 -26 L-47 3 L-31 -4 L-33 54 H33 L31 -4 L47 3 L60 -26 L23 -47Z",
				col,
			);
			p("M-20 -47 Q0 -16 20 -47Z", ink);
			p("M-23 -46 Q0 -15 23 -46", cream, 5);
			label("7", 0, 31, 48, cream);
		});
	}
	function card(x: number, y: number, s: number, angle: number) {
		group(x, y, s, angle, () => {
			r(-133, -76, 266, 162, 18, dark);
			r(
				-133,
				-80,
				266,
				160,
				18,
				grad(-130, -80, 130, 90, "#89dbc8", "#148775", "#124157"),
			);
			for (let i = 0; i < 13; i++)
				p(
					"M" +
						(i * 7 - 30) +
						" 79 Q" +
						(i * 7 + 10) +
						" -31 130 " +
						(i * 6 - 68),
					"#dbfff738",
					1.5,
				);
			r(-110, -32, 43, 30, 6, "#ffe397");
			l(-110, -17, -68, -17, 2, "#ad782d");
			r(-97, -32, 17, 30, 4, "#e4ad50");
			for (let i = 0; i < 12; i++)
				o(-106 + i * 12 + Math.floor(i / 4) * 12, 33, 3, 3, cream);
			o(80, 42, 18, 18, red);
			o(100, 42, 18, 18, "#ffca55dc");
			label("DEBIT", 77, -45, 16, cream);
		});
	}
	function paper(x: number, y: number, w: number, h: number) {
		r(x + 7, y + 15, w, h, 12, "#061a2866");
		r(x, y + 5, w, h, 12, "#bbbaa8");
		r(x, y, w, h, 12, grad(x, y, x + w, y + h, "#fffef5", "#f0e9d1"));
	}
	function locker() {
		r(0, 0, 900, 650, 0, grad(0, 0, 680, 650, "#195051", "#447c6a", "#edaf69"));
		for (let i = 0; i < 6; i++) {
			const x = 8 + i * 149;
			r(x, 0, 144, 497, 3, grad(x, 0, x + 130, 420, "#275659", "#092c35"));
			r(x + 4, 4, 136, 483, 3, grad(x, 0, x + 122, 401, "#30716c", "#124850"));
			for (let j = 0; j < 5; j++) {
				r(x + 39, 58 + j * 10, 69, 6, 3, "#508a7d");
				r(x + 39, 57 + j * 10, 69, 5, 3, "#102f3a");
			}
			r(x + 114, 221, 16, 59, 5, ink);
			r(x + 117, 223, 6, 50, 3, "#b4cebe");
			r(x + 52, 131, 42, 27, 4, "#103b40");
			label(String(i + 1).padStart(2, "0"), x + 73, 151, 16, "#a7c9b6");
			for (let j = 0; j < 3; j++) r(x, 86 + j * 151, 7, 22, 2, "#6e9c8e");
		}
		r(0, 490, 900, 160, 0, grad(0, 490, 0, 650, "#102b34", "#496364"));
		for (let j = 0; j < 10; j++)
			l(445 + (j - 4) * 100, 493, 445 + (j - 4) * 167, 650, 2, "#0c243c65");
		p("M435 0H687L250 650H0Z", "#ffefa31c");
		p("M716 0H782L345 650H275Z", "#ffefa31c");
		for (const x of [81, 380, 764]) {
			r(x, 428, 23, 153, 4, ink);
			r(x - 15, 575, 57, 10, 3, dark);
		}
		r(0, 420, 900, 39, 4, "#774029");
		for (let i = 0; i < 3; i++) {
			r(
				0,
				395 + i * 13,
				900,
				12,
				2,
				grad(0, 396, 550, 435, "#b56336", "#fac27d", "#aa5234"),
			);
		}
		for (let x = 43; x < 900; x += 171) o(x, 443, 4, 4, "#ecac63");
		o(256, 596, 286, 28, "#07172977");
	}
	function person(
		x: number,
		y: number,
		s: number,
		celebrate = false,
		select = false,
	) {
		const h = Math.sin(t * Math.PI * 2),
			phase = select ? (t * 2) % 1 : t,
			tap = celebrate
				? 0
				: ease((phase - 0.13) * 3.4) - ease((phase - 0.48) * 3.9);
		group(x, y, s, 0, () => {
			// Seated legs, taped socks and laced boots.
			for (const j of [1, 0])
				group(j * 70, -j * 13, 1, 0, () => {
					p(
						"M181 343 Q276 330 307 373 Q318 392 291 476 L237 477 L242 419 L137 412Z",
						j ? shade : skin,
					);
					p("M235 457L296 457L269 565L207 559Z", j ? "#8da9ac" : cream);
					for (let k = 0; k < 2; k++)
						l(237 - k * 3, 468 + k * 11, 289 - k * 3, 468 + k * 11, 6, teal);
					p(
						"M208 537 Q243 553 269 539 Q276 556 319 568 Q344 583 316 593 L196 592 Q188 581 208 537Z",
						j ? dark : ink,
					);
					l(198, 592, 321, 592, 6, lime);
					for (let i = 0; i < 4; i++)
						l(255 + i * 8, 570 + i * 2, 267 + i * 8, 556 + i * 4, 3, cream);
				});
			p(
				"M106 301L222 289L306 334L284 390L236 368L227 425L115 419Q58 399 106 301",
				grad(100, 310, 245, 422, blue, ink, dark),
			);
			p("M111 324 Q83 403 179 408 L223 411", mint, 6);
			group(0, h * 3, 1, 0, () => {
				l(248, 208, 293, 310, 53, shade);
				l(293, 310, 388, 255, 43, skin);
				p(
					"M180 134L249 147L285 209L244 239L227 224L228 325Q160 347 83 315L102 206Q116 147 180 134",
					grad(104, 186, 249, 291, "#48b290", "#007a68", "#075659"),
				);
				p("M102 225L186 332L105 321Z", "#085b55");
				p("M151 151L235 177", lime, 8);
				label("7", 189, 286, 102, "#dff578");
				p("M179 104L224 104L214 158Q193 183 163 144Z", shade);
				group(208, 112, 1, celebrate ? -0.19 : 0.12 + 0.075 * h, () => {
					p(
						"M-35 -58Q6 -104 48 -58L53 -25L64 -6L54 0Q53 36 32 37Q2 35 -17 10L-39 -6Z",
						grad(-33, -14, 50, 8, shade, skin, light),
					);
					p(
						"M-27 10Q-68 -29 -47 -64 Q-29 -105 25 -91 Q76 -86 51 -51 Q22 -49 1 -60 L-6 -21 L-19 -18Z",
						dark,
					);
					for (let i = 0; i < 10; i++)
						o(
							-47 + i * 11,
							-55 - Math.sin(i * 0.33) * 29,
							14,
							15,
							i % 3 ? dark : "#192a39",
						);
					o(-15, -12, 12, 15, skin);
					o(-12, -11, 6, 7, shade);
					l(23, -32, 41, -32, 5, dark);
					o(38, -20, 4, Math.abs(t - 0.35) < 0.02 ? 1 : 6, dark);
					p("M29 12 Q41 21 51 12", shade, 3);
					p(
						"M-8 -2Q4 20 21 18 Q47 32 53 11Q52 49 22 39 Q-6 30 -8 -2",
						"#452c28",
					);
				});
				group(373, 259, 1, 0.34 - 0.06 * h, () => {
					r(-28, -52, 57, 103, 10, dark);
					r(-25, -52, 52, 99, 9, "#476577");
					r(-19, -46, 21, 26, 6, ink);
					o(-12, -38, 4, 4, dark);
					o(-5, -28, 4, 4, dark);
					for (let i = 0; i < 3; i++)
						l(16, 5 + 10 * i, 30, 4 + 10 * i, 10, light);
				});
				const X = 312 + 24 * tap,
					Y = 290 - 13 * tap - (select ? 30 * (1 - ease((t - 0.36) * 4)) : 0);
				p(
					"M129 201Q134 249 167 307 Q192 342 230 319 L" + X + " " + Y,
					skin,
					48,
				);
				l(222, 309, X, Y, 31, light);
				l(X - 7, Y + 1, X + 14, Y - 22, 13, light);
				o(X - 7, Y + 5, 18, 19, light);
				p(
					"M103 168Q122 142 159 172L190 232L117 257Q86 219 103 168",
					grad(99, 168, 177, 244, "#46b392", "#028675"),
				);
				l(115, 248, 182, 226, 9, lime);
				l(112, 236, 178, 214, 3, mint);
				p("M123 174Q143 172 157 195", "#9be0be", 3);
				p("M134 155L151 174M126 159L142 178M118 165L134 183", cream, 3);
				l(X - 51, Y + 10, X - 40, Y + 32, 12, teal);
				l(X - 48, Y + 10, X - 37, Y + 31, 3, lime);
			});
		});
	}
	return {
		c,
		t,
		r,
		o,
		l,
		p,
		label,
		grad,
		group,
		halo,
		tick,
		ball,
		coin,
		shirt,
		card,
		paper,
		locker,
		person,
	};
}
export type Art = ReturnType<typeof art>;
