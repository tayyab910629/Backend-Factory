import {
	type Art,
	ink,
	dark,
	blue,
	lime,
	teal,
	mint,
	red,
	light,
	skin,
	shade,
	sun,
	cream,
	ease,
} from "./matchArt";
function device(a: Art, k: string, saved: boolean) {
	const { c, r, o, l, p, label, t, tick, card, group, ball } = a;
	const selectTime = k === "select" ? t * 2 : t;
	const moment = selectTime > 1 ? selectTime - 1 : selectTime;
	const tap = ease((moment - 0.13) * 3.4) - ease((moment - 0.48) * 3.9),
		done = selectTime > (k === "select" ? 1.4 : 0.4);
	r(-149, -267, 304, 552, 48, dark);
	r(-151, -273, 302, 550, 48, "#8ea7b3");
	r(-148, -270, 296, 545, 46, ink);
	r(-139, -261, 278, 525, 40, cream);
	r(-155, -157, 6, 45, 3, "#b5c8c9");
	r(-155, -97, 6, 42, 3, "#b5c8c9");
	r(148, -136, 6, 70, 3, "#9eb4ba");
	c.save();
	c.beginPath();
	c.roundRect(-139, -261, 278, 525, 40);
	c.clip();
	const isPay = k === "pay",
		select = k === "select",
		notify = k === "notify";
	const paint = isPay ? "#5644ae" : teal;
	r(-139, -261, 278, 145, 0, paint);
	r(-42, -250, 84, 21, 11, dark);
	o(28, -240, 4, 4, blue);
	for (let j = 0; j < 4; j++)
		r(71 + j * 5, -234 - j * 3, 3, 5 + j * 3, 1, cream);
	r(100, -239, 17, 8, 2, cream);
	l(-110, -238, -92, -238, 3, cream);
	l(-110, -232, -96, -232, 3, cream);
	label(
		isPay
			? "Checkout"
			: notify
				? "Team news"
				: select
					? "Matchday"
					: "Match payment",
		0,
		-165,
		27,
		cream,
		233,
	);
	let button = "Pay now",
		x = 0,
		y = 178;
	if (select || notify) {
		r(-120, -130, 240, 197, 18, "#d5ecde");
		r(-113, -123, 226, 183, 13, "#fffdf4");
		ball(0, -71, 0.62, t * 0.25);
		label(notify ? "Payment update" : "Upcoming match", 0, -5, 20, ink);
		label(
			notify ? "Contribution confirmed" : "Squad invitation",
			0,
			28,
			16,
			teal,
		);
		if (select && selectTime <= 1) {
			x = 64;
			y = 16;
			r(-110, 92, 220, 86, 14, "#e8eee7");
			label("Past matches", 0, 142, 19, "#5c776f");
			if (moment > 0.4) {
				r(-115, -126, 230, 189, 15, "#138e6b2a");
				tick(85, -88, 0.68, teal);
			}
		} else if (select) {
			label("Can you play?", 0, 106, 20, ink);
			r(-111, 141, 100, 65, 14, "#e3e7df");
			label("Out", -61, 181, 20, ink);
			x = 57;
			r(4, 141, 109, 65, 14, done ? teal : lime);
			label(done ? "In ✓" : "In", 58, 181, 22, done ? cream : ink);
		} else {
			const v = ease(t * 2);
			o(0, 146, 50 * v, 50 * v, teal);
			tick(0, 146, v * 1.35, cream);
		}
	} else {
		if (k === "method") {
			label("How will you pay?", 0, -69, 22);
			for (let i = 0; i < 2; i++) {
				const yy = -30 + i * 92;
				r(-117, yy, 234, 77, 14, i && done ? "#c4ecd4" : "#e7ebe5");
				label(
					i ? "Just this match" : "Save a card",
					-101,
					yy + 45,
					17,
					ink,
					161,
					"left",
				);
				o(87, yy + 37, 13, 13, i && done ? teal : "#b6c8c3");
				if (i && done) tick(87, yy + 37, 0.52, cream);
			}
			x = 85;
			y = 97;
		} else if (isPay) {
			card(0, -38, 0.75, -0.055);
			label("Card payment", 0, 73, 21, ink);
			label("Match contribution", 0, 106, 16, teal);
			button = "Pay";
		} else {
			const items = ["Match contribution", "Service fee", "Total"];
			for (const [i, s] of items.entries()) {
				const yy = -69 + i * 42;
				label(s, -113, yy, i === 2 ? 21 : 17, ink, 185, "left");
				if (i === 2) l(87, yy - 3, 105, yy - 3, 3, teal);
				l(87, yy - 9, 105, yy - 9, 3, teal);
				if (i === 1) l(96, yy - 18, 96, yy, 3, teal);
				if (i === 0) a.coin(96, yy - 8, 0.27);
			}
			l(-112, -13, 112, -13, 1, "#abb8ad");
			const checked = k === "player" || (k === "agree" && done);
			r(-112, 48, 26, 26, 6, checked ? teal : "#c3d3ca");
			if (checked) tick(-99, 61, 0.47, cream);
			label("I agree to pay", -73, 69, 18, ink, 177, "left");
			label(
				saved
					? "Saved card"
					: k === "player"
						? "Just this match"
						: "Choose a method",
				0,
				117,
				16,
				teal,
			);
			if (k === "agree") {
				x = -100;
				y = 61;
			}
		}
		const enabled = k === "player" || isPay;
		r(-115, 144, 230, 61, 14, enabled ? paint : "#ccd6ce");
		label(
			enabled && done ? "Processing…" : button,
			0,
			182,
			21,
			enabled ? cream : "#637b72",
		);
	}
	r(-48, 244, 96, 5, 3, ink);
	c.restore();
	if (k === "quote") {
		for (let j = 0; j < 3; j++) {
			const yy = -87 + j * 42;
			r(
				-120,
				yy,
				237,
				26,
				6,
				"#dbb242" +
					Math.round(64 * Math.max(0, 1 - Math.abs(t * 3 - j - 0.5) * 2))
						.toString(16)
						.padStart(2, "0"),
			);
		}
	}
	if (!notify && k !== "quote") {
		if (moment > 0.395 && moment < 0.66) {
			const v = (moment - 0.395) / 0.265;
			c.save();
			c.globalAlpha = 1 - v;
			o(x, y, 16 + 47 * v, 16 + 47 * v, sun);
			c.restore();
		}
		group(x - 13 + 88 * (1 - tap), y - 6 + 121 * (1 - tap), 1, 0, () => {
			p(
				"M5 24 Q-6 -1 7 -11Q18 -19 38 5L91 56Q97 35 114 43L167 66Q197 76 211 121L265 210H139L123 174Q94 156 73 117L37 93Q22 65 47 66L59 68Z",
				shade,
			);
			p(
				"M6 17 Q-4 -3 9 -10Q22 -18 39 7L92 57Q104 38 121 51L169 72Q197 81 208 121L265 210H154L137 167Q98 143 78 111L44 90Q22 65 55 71L69 78Z",
				light,
			);
			p("M92 57L113 80M124 54L144 75M154 66L170 84M67 78L88 97", skin, 4);
			group(21, 7, 1, -0.73, () => r(-10, -11, 19, 22, 7, "#f8c198"));
			p("M147 200L234 150L310 242L196 282Z", ink);
			l(164, 209, 242, 166, 7, lime);
		});
	}
}
export function matchScene(
	a: Art,
	k: string,
	saved: boolean,
	failure: boolean,
) {
	const {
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
	} = a;
	const u = ease(t * 1.55),
		v = ease((t - 0.28) * 1.8),
		bounce = Math.sin(t * Math.PI);
	const bg = (a: string, b: string) =>
		r(0, 0, 900, 650, 0, grad(0, 0, 900, 650, a, b));
	const wood = () => {
		bg("#9e5736", "#e6a966");
		for (let i = 0; i < 9; i++) {
			l(0, 85 * i, 900, 85 * i, 3, "#67342770");
			for (let j = 0; j < 5; j++)
				p(
					"M0 " + (85 * i + j * 11 + 7) + "q320 -8 540 0t380 0",
					"#63382428",
					1.5,
				);
		}
		p("M0 0H210L590 650H310Z", "#fff6ae23");
	};
	const check = (x: number, y: number, s: number) => {
		o(x, y, 48 * s, 48 * s, lime);
		tick(x, y, s * 1.35, ink);
	};
	const cap = (s: string, x: number, y: number, w = 220) => {
		r(x - w / 2, y - 23, w, 46, 22, ink);
		label(s, x, y + 7, 19, cream, w - 25);
	};
	const shadow = (x: number, y: number, w: number) =>
		o(x, y, w, 24, "#03192840");
	const envelope = (x: number, y: number, s: number) =>
		group(x, y, s, 0, () => {
			r(-74, -39, 148, 94, 8, "#b26b28");
			r(-74, -44, 148, 94, 8, sun);
			p("M-72 -40L0 19L72 -40Z", "#fff0a1");
			p("M-70 47L-15 1M70 47L15 1", "#bd712c", 3);
		});
	const book = (x: number, y: number, s: number) =>
		group(x, y, s, -0.08, () => {
			r(-212, -157, 424, 326, 15, ink);
			r(-204, -154, 408, 310, 13, cream);
			l(0, -148, 0, 151, 8, "#d0c5aa");
			for (let j = 0; j < 8; j++)
				for (const d of [-1, 1])
					l(22 * d, -82 + j * 28, 181 * d, -82 + j * 28, 1.5, "#a9c1b9");
			label("MATCH", -97, -111, 21, teal);
			label("LEDGER", 100, -111, 21, teal);
		});
	const safe = (x: number, y: number, s: number, open: number) =>
		group(x, y, s, 0, () => {
			r(-152, -125, 305, 280, 26, dark);
			r(
				-147,
				-134,
				294,
				276,
				25,
				grad(-147, -134, 123, 98, "#739099", "#2e5266"),
			);
			r(-119, -110, 238, 222, 17, dark);
			for (let j = 0; j < 3; j++)
				for (let h = 0; h < 5; h++) coin(-70 + j * 70, 78 - h * 12, 0.68);
			c.save();
			c.translate(-121, 0);
			c.scale(1 - 0.87 * open, 1);
			r(0, -111, 240, 224, 15, blue);
			r(8, -102, 224, 207, 12, "#53767d");
			o(120, 0, 80, 80, ink);
			o(120, 0, 72, 72, "#729499");
			group(120, 0, 1, t * 3, () => {
				for (let j = 0; j < 6; j++)
					group(0, 0, 1, (j * Math.PI) / 3, () => l(0, 0, 0, 57, 12, cream));
				o(0, 0, 22, 22, sun);
			});
			c.restore();
		});
	const stamp = (s: string, x: number, y: number) =>
		group(x, y, 1, -0.16, () => {
			c.strokeStyle = teal;
			c.lineWidth = 5;
			c.strokeRect(-113, -31, 226, 62);
			label(s, 0, 10, 29, teal, 204);
		});
	if (k === "select" || k === "player" || k === "notify") {
		locker();
		ball(76, 548, 0.94, 0.28);
		person(32, 49, 0.94, k === "notify", k === "select");
		if (k === "notify") {
			for (let j = 0; j < 26; j++)
				group(
					60 + ((j * 73) % 395),
					48 + ((j * 117 + t * 438) % 476),
					1,
					t * 10 + j,
					() => r(-4, -9, 8, 18, 2, [sun, mint, red, lime][j % 4]),
				);
		}
		halo(655, 298, 320, "#ffefac66");
		group(646, 321 + 8 * (1 - u), 0.99, k === "select" ? 0.034 : -0.035, () =>
			device(a, k, saved),
		);
		return;
	}
	if (k === "quote" || k === "agree" || k === "method" || k === "pay") {
		wood();
		r(0, 0, 900, 650, 0, "#08213348");
		group(112, 140, 1.7, -0.32, () => shirt(0, 0, 1, teal));
		ball(74, 495, 1.8, 0.26);
		card(759, 199, 1.13, 0.39);
		if (k === "pay") {
			coin(760, 454, 1.3);
			coin(681, 517, 1);
		}
		group(
			414 + (1 - u) * 36,
			325,
			1.015,
			k === "quote" ? -0.16 : k === "agree" ? 0.04 : -0.025,
			() => {
				p(
					"M-220 320L-205 201 Q-219 81 -166 -11L-135 -55L-108 48L9 200L-86 374Z",
					skin,
				);
				for (let i = 0; i < 4; i++)
					l(-167, 7 + 37 * i, -126, 17 + 37 * i, 31, light);
				device(a, k, saved);
				l(-169, 114, -134, 27, 43, light);
				o(-135, 25, 15, 16, "#f2b288");
			},
		);
		return;
	}
	if (k === "identity" || k === "confirmed" || k === "fixture") {
		bg("#16404d", "#1a836e");
		for (let j = 0; j < 12; j++) r(j * 80, 0, 40, 650, 0, "#d1ffd809");
		c.strokeStyle = "#defdcb66";
		c.lineWidth = 4;
		c.strokeRect(60, 57, 780, 532);
		l(450, 58, 450, 589, 3, "#defdcb66");
		c.beginPath();
		c.arc(450, 323, 96, 0, Math.PI * 2);
		c.stroke();
		if (k === "identity") {
			halo(410, 310, 320, "#8af5cb69");
			group(115, 58, 0.86, 0, () => person(0, 0, 1));
			for (let i = 0; i < 4; i++)
				group(296, 151, 1, (i * Math.PI) / 2, () =>
					p("M-105 -55V-105H-55", lime, 6),
				);
			l(189, 53 + 196 * u, 402, 53 + 196 * u, 4, lime);
			shirt(635, 279, 2.12, ink);
			if (v > 0.1) check(636, 443, v);
		} else {
			for (const [j, [x, y]] of [
				[154, 320],
				[317, 173],
				[316, 457],
				[565, 177],
				[565, 450],
				[731, 313],
			].entries()) {
				const focus = j === 5;
				shadow(x, y + 61, 64);
				if (!focus || k === "confirmed")
					shirt(
						x,
						focus ? y - 180 * (1 - u) : y,
						0.98,
						focus ? "#e67534" : ink,
					);
				else {
					o(x, y, 48 + 10 * bounce, 48 + 10 * bounce, "#11363a");
					l(x - 18, y, x + 18, y, 7, lime);
					l(x, y - 18, x, y + 18, 7, lime);
				}
			}
			if (k === "confirmed") check(791, 355, 0.85 * v);
			cap(k === "confirmed" ? "Squad confirmed" : "Squad space", 450, 579);
		}
		return;
	}
	if (["consent", "ledger", "amount", "record"].includes(k)) {
		wood();
		ball(43, 57, 1.7);
		coin(792, 497, 1.1);
		coin(755, 555, 0.8);
		if (k === "consent") {
			group(449, 329, 1, -0.09, () => {
				r(-200, -257, 400, 519, 20, ink);
				paper(-178, -233, 356, 478);
				r(-82, -266, 164, 60, 12, blue);
				label("MATCH TERMS", 0, -140, 30);
				for (let j = 0; j < 6; j++)
					r(-142, -97 + j * 32, j === 5 ? 172 : 278, 8, 4, "#87a39a");
				r(-137, 122, 42, 42, 6, teal);
				if (t > 0.29) tick(-116, 143, 1, cream);
				for (let i = 0; i < 140 * u; i++)
					o(
						-55 + i,
						145 + Math.sin(i * 0.18) * 15 + Math.cos(i * 0.24) * 9,
						1.9,
						1.9,
						teal,
					);
				group(-55 + u * 140, 145 + Math.sin(u * 25) * 15, 1, 0.57, () => {
					p("M-11 -31L0 0L11 -31Z", sun);
					r(-11, -212, 22, 182, 6, ink);
					r(-11, -195, 22, 7, 1, sun);
				});
			});
		} else if (k === "amount") {
			group(397, 323, 1, -0.12, () => {
				r(-156, -206, 312, 441, 27, dark);
				r(-156, -222, 312, 439, 27, blue);
				r(-127, -189, 254, 86, 10, mint);
				label(t < 0.4 ? "FEE + SHARE" : "TOTAL", 0, -135, 30, ink);
				for (let i = 0; i < 12; i++) {
					const x = -121 + (i % 3) * 84,
						y = -77 + Math.floor(i / 3) * 68;
					const down = i === 11 && Math.abs(t - 0.45) < 0.1;
					r(x, y, 72, 60, 10, ink);
					r(x, y + (down ? 7 : 0), 72, 51, 10, i === 11 ? sun : cream);
					label("123456789+0="[i], x + 36, y + 36, 26);
				}
			});
			for (let i = 0; i < 6; i++)
				coin(686, 463 - 20 * i - 160 * (1 - ease(t * 3 - i * 0.27)), 1.18);
		} else {
			book(450, 331, 1.45);
			if (k === "ledger") envelope(135 + 464 * u, 246 - 100 * bounce, 1.1);
			else {
				for (let j = 0; j < 5; j++) {
					const q = ease(t * 4 - j * 0.49);
					r(224, 257 + j * 38, 145 * q, 8, 3, teal);
					r(495, 237 + j * 38, 132 * q, 8, 3, blue);
				}
				if (t > 0.65) stamp("RECORDED", 602, 428);
			}
		}
		return;
	}
	if (k === "choice" || k === "hosted" || k === "card") {
		bg("#172341", "#5443a4");
		halo(435, 298, 450, "#9281ef9a");
		if (k !== "card") {
			group(
				k === "choice" ? 239 : 450,
				325 + 35 * (1 - u),
				k === "choice" ? 0.73 : 1.26,
				0,
				() => {
					paper(-209, -160, 418, 299);
					r(-209, -164, 418, 49, 11, ink);
					for (let j = 0; j < 3; j++)
						o(-182 + j * 18, -140, 5, 5, [red, sun, mint][j]);
					label("Hosted checkout", 0, -60, 29);
					r(-154, -29, 308, 42, 8, "#d9e1e5");
					l(-138, -9, -15, -9, 6, "#6f9398");
					r(-154, 38, 308, 61, 12, "#5443a4");
					label(failure ? "Request session" : "Continue", 0, 77, 23, cream);
					if (k === "hosted")
						group(162 - 105 * u, 116 - 46 * u, 1.3, 0, () =>
							p("M0 0V37L10 27L21 47L29 41L17 22L32 21Z", ink),
						);
				},
			);
		}
		if (k !== "hosted") {
			if (k === "card") safe(272, 322, 1.13, u);
			card(
				k === "choice" ? 653 : 301 + 324 * u,
				k === "choice" ? 316 : 304 - 113 * bounce,
				k === "choice" ? 1.15 : 1.26,
				-0.1,
			);
			cap("Saved method", 650, 476);
		}
		if (k === "choice") {
			const x = saved ? 652 : 238;
			check(x, 154, v);
			l(450, 577, x, 514, 5, lime);
		}
		return;
	}
	if (k === "team" || k === "fee") {
		bg("#063a42", "#337668");
		shadow(440, 568, 370);
		for (const j of [-1, 1]) {
			const x = 450 + j * 199;
			r(x - 142, 339, 284, 189, 22, ink);
			r(x - 142, 323, 284, 193, 22, j === 1 ? "#304769" : "#006357");
			r(x - 122, 342, 244, 152, 16, "#0c293e");
			r(x - 70, 335, 140, 17, 8, dark);
			if (j < 0) shirt(x, 412, 0.76, teal);
			else
				for (let i = 0; i < 3; i++)
					r(x - 45 + i * 35, 430 - 19 * i, 23, 21 + 19 * i, 3, mint);
			cap(j < 0 ? "Team wallet" : "Platform fee", x, 552);
		}
		for (let j = 0; j < 4; j++) {
			const q = ease(t * 2.6 - j * 0.38);
			if (q < 1)
				coin(
					449 + (k === "team" ? -199 : 199) * q,
					80 + 246 * q,
					1.03,
					Math.sin(q * 6) * 0.24,
				);
		}
		return;
	}
	if (k === "webhook" || k === "failure") {
		bg("#112133", "#24536a");
		for (let j = 0; j < 80; j++)
			o((j * 113) % 900, (j * j * 29) % 650, 1.6, 1.6, "#bef8ed61");
		const fail = k === "failure";
		for (const j of [-1, 1]) {
			const x = 451 + j * 262;
			shadow(x, 463, 138);
			for (let h = 0; h < 4; h++) {
				r(x - 106, 350 - h * 55, 212, 68, 9, dark);
				r(x - 106, 340 - h * 55, 212, 56, 9, j === 1 ? teal : "#6650be");
				for (let g = 0; g < 5; g++)
					r(x - 87 + g * 14, 353 - h * 55, 6, 25, 2, ink);
				o(x + 80, 365 - h * 55, 7, 7, fail ? red : lime);
			}
			cap(j === 1 ? "App server" : "Stripe", x, 493);
		}
		const f = fail ? bounce * 0.52 : u;
		envelope(195 + 517 * f, 191 - 89 * bounce, 0.85);
		if (fail && t > 0.34) {
			o(450, 288, 59, 59, red);
			p("M428 266L472 310M428 310L472 266", cream, 9);
		}
		return;
	}
	if (k === "claim" || k === "release") {
		bg("#3c5c70", "#092235");
		shadow(452, 537, 270);
		safe(451, 300, 1.56, k === "release" ? u : 1 - u);
		cap(k === "release" ? "Token released" : "Attempt reserved", 450, 573);
		return;
	}
	if (k === "replay" || k === "paid") {
		bg("#184056", "#08202d");
		paper(253, 105, 394, 426);
		label("PAYMENT EVENT", 450, 165, 28);
		for (let j = 0; j < 5; j++)
			r(302, 204 + j * 31, 283 - (j % 2) * 63, 10, 4, "#a6bcb2");
		for (let i = 0; i < 52; i++)
			r(302 + i * 5.5, 422, 1 + ((i * 7) % 4), 64, 0, ink);
		if (k === "replay") {
			l(273, 145 + 330 * u, 626, 145 + 330 * u, 5, red);
			group(535 - 180 * u, 295 + 72 * u, 1, 0, () => {
				l(49, 49, 135, 135, 29, sun);
				o(0, 0, 91, 91, ink);
				o(0, 0, 79, 79, "#d7f5ea");
				label("Event ID", 0, 8, 26);
			});
		} else {
			if (t > 0.44) stamp("PAID", 453, 365);
			group(
				450 + 234 * ease((t - 0.58) * 3),
				-38 + 406 * (ease(t * 2.15) - ease((t - 0.55) * 2.8)),
				1,
				-0.1,
				() => {
					r(-90, -38, 180, 49, 8, teal);
					r(-30, -134, 60, 113, 20, "#b76934");
					o(0, -136, 59, 31, sun);
				},
			);
		}
		return;
	}
	// Pending and provider wait are different clocks in the journey.
	if (k === "pending") {
		bg("#4c4630", "#1e3440");
		paper(228, 111, 444, 431);
		label("SQUAD  /  RSVP", 450, 173, 29);
		for (let j = 0; j < 4; j++) {
			const y = 236 + j * 74;
			r(258, y - 27, 384, 58, 10, j === 2 ? "#ffdc96" : "#dce7da");
			shirt(299, y, 0.4, teal);
			r(350, y - 4, 124, 10, 5, blue);
			if (j === 2) label("Pending", 562, y + 6, 19);
			else tick(587, y, 0.7, teal);
		}
		for (let j = 0; j < 3; j++)
			o(542 + j * 18, 410 + 5 * Math.sin(j * 1.6 + t * 12), 5, 5, teal);
	} else {
		bg("#102c46", "#006b6f");
		shadow(449, 553, 225);
		o(450, 329, 211, 211, dark);
		o(450, 316, 207, 207, sun);
		o(450, 316, 190, 190, cream);
		for (let i = 0; i < 60; i++)
			group(450, 316, 1, (i * Math.PI) / 30, () =>
				l(0, -170, 0, i % 5 ? -162 : -149, i % 5 ? 2 : 6, ink),
			);
		l(450, 316, 395, 245, 13, ink);
		group(450, 316, 1, t * 6.28, () => l(0, 17, 0, -138, 5, red));
		o(450, 316, 11, 11, ink);
		envelope(605, 437 + 11 * bounce, 1.05);
	}
}
