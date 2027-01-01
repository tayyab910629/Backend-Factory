import { studio, palette as p } from "./studio.mjs";
// Shared object geometry. The model supplies composition, motion and engraving.
// World units are relative to the surface. No repository labels or routes here.
export function illustrate(scene, title, index = 0, source) {
	const { setting, subject, item, motion } = scene;
	const {
		choice,
		box,
		tile,
		disc,
		line,
		orb,
		tube,
		travel,
		bolt,
		shadow,
		lamp,
		svg,
		put,
		point,
		flat,
		vent,
		label,
	} = studio();
	const { ink, pearl, brass, sea, steel, coral, signal } = p;
	const black = "#0c1d2b",
		navy = "#25485f",
		ivory = "#fff1cd",
		tan = "#d89161",
		blue = "#4086b9",
		jade = "#08685e",
		pale = "#b1dbd3";
	const red = motion === "reject",
		active = red ? coral : signal,
		trim = [sea, brass, blue, sea][index % 4];
	const text = scene.inscription.toUpperCase().slice(0, 14);
	const repeat = (n, fn) => {
		for (let i = 0; i < n; i++) fn(i);
	};
	const group = (x, y, z, k, draw) => {
		put(
			'<g transform="translate(' +
				point(x, y, z).join(" ") +
				") scale(" +
				k +
				')">',
		);
		draw();
		put("</g>");
	};
	const paper = (x, y, z, w, d) => {
		box(x, y, z, w, d, 2, ivory, 1);
		tile(x + 6, y + 6, z + 2, w * 0.55, 5, jade);
		repeat(5, (i) =>
			tile(x + 6, y + 18 + i * 7, z + 2, w - 13 - (i % 3) * 5, 2, steel),
		);
		repeat(Math.floor((w - 14) / 3), (i) =>
			tile(x + 7 + i * 3, y + d - 16, z + 2, 1 + (i % 2), 10, ink),
		);
	};
	const inscription = (x, y, z, w, face = "top") =>
		label(x, y, z, text, Math.min(15, w / (0.66 * text.length)), active, face);
	function stand(x, y) {
		shadow(x, y, 0, 20);
		disc(x, y, 0, 11, 5, steel);
		disc(x, y, 5, 8, 12, ink);
		disc(x, y, 17, 3, 86, steel);
		box(x - 27, y - 4, 103, 54, 8, 24, ink, 3);
		repeat(12, (i) => {
			const a = x - 21 + 8.4 * (i % 6),
				b = 110 + 10 * Math.floor(i / 6);
			orb(a, y + 4, b, 3.6, ivory);
		});
	}
	function leaves(x, y) {
		shadow(x, y, 0, 29);
		disc(x, y, 0, 13, 23, steel, 18);
		disc(x, y, 22, 15, 3, pearl);
		disc(x, y, 25, 12, 1, ink);
		repeat(12, (i) => {
			const a = i * 2.4;
			tube(
				[
					[x, y, 26],
					[x + Math.sin(a) * 10, y + Math.cos(a) * 10, 42],
					[x + Math.sin(a) * 19, y + Math.cos(a) * 19, 46 + (i % 4) * 7],
				],
				6,
				i % 2 ? sea : jade,
				12,
			);
		});
	}
	function stage() {
		if (setting === "studio") return;
		const turf = setting === "pitch",
			color = turf
				? "#178565"
				: setting === "garden"
					? "#84a962"
					: setting === "office"
						? "#b5855e"
						: setting === "counter"
							? "#75939d"
							: "#72818b";
		box(-166, -110, -18, 332, 220, 12, ink, 11);
		box(-165, -109, -6, 330, 218, 2, turf ? sea : brass, 9);
		box(-164, -108, -4, 328, 216, 4, color, 8);
		if (turf) {
			repeat(12, (i) =>
				tile(-156 + i * 26, -101, 0, 26, 202, i % 2 ? "#127357" : "#1c8968"),
			);
			flat(
				0,
				0,
				0.3,
				'<path d="M-149 -92H149V92H-149Z M0 -92V92 M-149 -51H-108V51H-149 M149 -51H108V51H149 M-149 -24H-132V24H-149 M149 -24H132V24H149" fill="none" stroke="#d4f7cd" stroke-width="2"/><circle r="32" stroke="#d4f7cd" stroke-width="2" fill="none"/><circle r="3" fill="#ffffff"/>',
			);
			for (const x of [-151, 151]) stand(x, -95);
			repeat(11, (i) =>
				line(
					[
						[-158, -35 + i * 7, 0],
						[-149, -35 + i * 7, 36],
					],
					pale,
					1,
				),
			);
			repeat(6, (i) =>
				line(
					[
						[-158 + i * 1.8, -35, i * 7.2],
						[-158 + i * 1.8, 35, i * 7.2],
					],
					pale,
					1,
				),
			);
			tube(
				[
					[-149, -35, 0],
					[-149, -35, 36],
					[-149, 35, 36],
					[-149, 35, 0],
				],
				4,
				pearl,
				3,
			);
		} else {
			repeat(8, (i) =>
				line(
					[
						[-159, -89 + i * 25, 0],
						[159, -89 + i * 25, 0],
					],
					setting === "office" ? "#966947" : "#5c777b",
					0.8,
				),
			);
			if (setting === "garden" || setting === "office") {
				leaves(-136, -78);
				leaves(126, -77);
			} else if (setting === "warehouse") {
				repeat(10, (i) => tile(-154 + i * 30, -101, 1, 17, 6, brass));
			} else {
				for (const x of [-150, 150])
					for (const y of [-94, 94]) bolt(x, y, 0, 4);
			}
		}
	}
	function card(x, y, z) {
		box(x, y, z, 86, 54, 3, sea, 5);
		tile(x + 3, y + 3, z + 3, 80, 48, jade, 4);
		tile(x + 9, y + 14, z + 3, 17, 13, brass, 2);
		repeat(3, (i) =>
			line(
				[
					[x + 13 + i * 4, y + 14, z + 3],
					[x + 13 + i * 4, y + 27, z + 3],
				],
				ivory,
				0.7,
			),
		);
		line(
			[
				[x + 9, y + 21, z + 3],
				[x + 26, y + 21, z + 3],
			],
			ivory,
			1,
		);
		repeat(16, (i) =>
			tile(
				x + 9 + i * 3.6 + Math.floor(i / 4) * 3,
				y + 36,
				z + 3,
				1.9,
				4,
				pearl,
				1,
			),
		);
		disc(x + 65, y + 13, z + 3, 7, 1, coral);
		disc(x + 73, y + 13, z + 3, 7, 1, brass);
	}
	function phone(x, y, z, k) {
		group(x, y, z, k, () => {
			box(-49, -83, 0, 98, 166, 10, steel, 12);
			box(-48, -82, 10, 96, 164, 3, black, 11);
			tile(-43, -77, 13, 86, 154, pearl, 9);
			tile(-15, -74, 13, 30, 6, black, 3);
			disc(9, -71, 13, 2, 1, blue);
			tile(-34, -58, 13, 68, 40, jade, 4);
			inscription(0, -38, 14, 60);
			repeat(3, (i) => {
				tile(-34, -7 + i * 16, 13, 9, 9, i === 1 ? brass : sea, 3);
				tile(-17, -6 + i * 16, 13, 46 - i * 6, 3, ink, 1);
				tile(-17, -1 + i * 16, 13, 30, 2, steel, 1);
			});
			tile(-32, 46, 13, 64, 18, ink, 7);
			travel(
				[0, 0, 7],
				() => {
					disc(0, 55, 13, 10, 1, jade);
				},
				{ delay: 0.55, duration: 0.44, bounce: 1 },
			);
			line(
				[
					[-6, 54, 14],
					[-1, 59, 14],
					[7, 50, 14],
				],
				active,
				3,
			);
			tile(-13, 70, 13, 26, 2, ink, 1);
			box(49, -47, 4, 2, 25, 4, pearl, 1);
		});
	}
	function person() {
		shadow(0, 0, 0, 64, 24);
		for (const y of [-14, 14]) {
			box(-9, y - 8, 0, 34, 16, 6, pearl, 5);
			box(-9, y - 8, 6, 32, 16, 7, ink, 5);
			repeat(3, (i) =>
				line(
					[
						[7 + i * 3, y - 6, 13],
						[7 + i * 3, y + 5, 13],
					],
					pearl,
					1,
				),
			);
			tube(
				[
					[0, y, 12],
					[4, y, 34],
					[0, y, 57],
				],
				14,
				tan,
			);
			tube(
				[
					[0, y, 12],
					[2, y, 28],
				],
				16,
				pearl,
			);
			tube(
				[
					[2, y, 27],
					[3, y, 30],
				],
				16,
				trim,
			);
			tube(
				[
					[0, y, 43],
					[0, y, 65],
				],
				21,
				navy,
			);
		}
		disc(0, 0, 57, 18, 9, ink);
		disc(0, 0, 65, 19, 40, trim);
		disc(0, 0, 65, 19.5, 3, pearl);
		tube(
			[
				[2, -20, 92],
				[24, -35, 75],
				[50, -16, 88],
			],
			10,
			tan,
		);
		tube(
			[
				[0, -18, 102],
				[12, -27, 87],
			],
			16,
			trim,
		);
		disc(0, 0, 104, 14, 4, pearl);
		disc(0, 0, 108, 10, 8, tan);
		orb(3, 0, 130, 23, tan);
		orb(-3, -2, 139, 21, ink);
		orb(0, 17, 138, 9, ink);
		orb(-10, 12, 130, 10, ink);
		orb(5, 19, 128, 5, tan);
		for (const y of [-7, 7]) orb(24, y, 129, 2, black);
		phone(53, -6, 87, 0.32);
		travel(
			[-8, 4, 12],
			() => {
				tube(
					[
						[3, 21, 94],
						[20, 30, 76],
						[48, 14, 93],
					],
					11,
					tan,
				);
				orb(49, 13, 94, 6, tan);
				tube(
					[
						[49, 13, 95],
						[55, 9, 94],
					],
					3,
					tan,
				);
			},
			{ duration: 1.05, turn: -9, pivot: [3, 21, 94] },
		);
		tube(
			[
				[0, 18, 100],
				[12, 26, 84],
			],
			17,
			trim,
		);
		tube(
			[
				[11, 25, 86],
				[13, 27, 83],
			],
			17,
			pearl,
		);
	}
	function terminal() {
		box(-63, -91, 0, 126, 182, 24, black, 13);
		box(-63, -91, 24, 126, 182, 5, steel, 12);
		box(-62, -90, 29, 124, 180, 12, navy, 11);
		box(-51, -80, 41, 102, 65, 5, black, 5);
		tile(-46, -75, 46, 92, 55, jade, 5);
		inscription(0, -47, 47, 83);
		repeat(12, (i) => {
			const x = -50 + (i % 3) * 26,
				y = -5 + Math.floor(i / 3) * 19;
			const key = () => {
				box(x, y, 41, 22, 15, 5, pearl, 3);
				label(x + 11, y + 7, 47, "123456789·0←"[i], 10, ink, "top");
			};
			if (i === 4)
				travel([0, 0, 4], key, { delay: 0.73, duration: 0.5, bounce: 1 });
			else key();
		});
		repeat(3, (i) => {
			box(31, -4 + i * 25, 41, 19, 20, 6, [coral, brass, sea][i], 4);
			tile(36, 5 + i * 25, 47, 10, 2, pearl);
		});
		box(-46, 90, 8, 92, 3, 12, steel, 2);
		box(-42, 93, 11, 84, 2, 5, black, 1);
		repeat(7, (i) =>
			line(
				[
					[62, -66 + i * 5, 10],
					[62, -66 + i * 5, 20],
				],
				steel,
				2,
			),
		);
		for (const x of [-52, 52]) bolt(x, 79, 41);
		lamp(0, 78, 41, 4, steel);
		travel([0, 0, 2], () => lamp(0, 78, 41, 4, active), {
			delay: 1.15,
			duration: 0.48,
		});
	}
	function ledger() {
		box(-90, -66, 0, 180, 132, 9, "#643d31", 6);
		for (const x of [-85, 4]) {
			box(x, -61, 9, 81, 122, 10, ivory, 3);
			for (let z = 10; z < 19; z += 3)
				line(
					[
						[x, 61, z],
						[x + 80, 61, z],
					],
					"#ad8e61",
					0.7,
				);
			tile(x + 6, -54, 19, 69, 19, ink, 2);
			repeat(9, (i) => {
				tile(x + 8, -26 + i * 9, 19, 46 - (i % 3) * 11, 2, steel);
				tile(x + 58, -26 + i * 9, 19, 14, 3, i === 8 ? jade : ink);
			});
		}
		inscription(-45, -44, 20, 63);
		line(
			[
				[58, -49, 20],
				[63, -41, 20],
				[70, -51, 20],
			],
			active,
			3,
		);
		repeat(7, (i) =>
			tube(
				[
					[-6, -50 + i * 16, 19],
					[-5, -50 + i * 16, 27],
					[6, -50 + i * 16, 27],
					[6, -50 + i * 16, 19],
				],
				3,
				brass,
				4,
			),
		);
		tube(
			[
				[94, -45, 4],
				[94, 41, 4],
			],
			8,
			navy,
		);
		tube(
			[
				[94, -49, 4],
				[94, -29, 4],
			],
			9,
			brass,
		);
	}
	function vault() {
		for (const x of [-67, 46]) box(x, 26, 0, 21, 25, 9, black, 3);
		box(-76, -52, 9, 152, 104, 119, navy, 9);
		box(-68, 52, 15, 136, 6, 106, steel, 6);
		box(-63, 58, 20, 126, 4, 96, black, 4);
		box(-60, 62, 23, 120, 6, 90, ink, 4);
		for (const z of [32, 84]) disc(-61, 64, z, 6, 23, brass, 8);
		label(0, 69, 102, text, 11, pearl);
		const dial = (radius, color) => {
			const [a, b] = point(0, 70, 64);
			put(
				'<ellipse cx="' +
					a +
					'" cy="' +
					b +
					'" rx="' +
					radius * 0.84 +
					'" ry="' +
					radius +
					'" fill="' +
					color +
					'"/>',
			);
		};
		dial(29, steel);
		dial(26, black);
		repeat(24, (i) => {
			const a = (i * Math.PI) / 12;
			line(
				[
					[21 * Math.cos(a), 70, 64 + 21 * Math.sin(a)],
					[24 * Math.cos(a), 70, 64 + 24 * Math.sin(a)],
				],
				pearl,
				1,
			);
		});
		travel(
			[0, 0, 0],
			() => {
				repeat(3, (i) => {
					const a = i * 2.094;
					tube(
						[
							[0, 73, 64],
							[19 * Math.cos(a), 73, 64 + 19 * Math.sin(a)],
						],
						6,
						brass,
					);
				});
				orb(0, 73, 64, 8, steel);
			},
			{ pivot: [0, 73, 64], turn: -85, duration: 1.8 },
		);
		vent(-55, -30, 128, 43, 7);
		lamp(53, 29, 128, 5, active);
	}
	function parcel(small = false) {
		const w = small ? 72 : 146,
			d = w * 0.79,
			h = w * 0.61;
		box(-w / 2, -d / 2, 0, w, d, h, "#d99350", 3);
		tile(-w * 0.08, -d / 2, h, w * 0.16, d, ivory);
		line(
			[
				[0, -d / 2, h],
				[0, d / 2, h],
			],
			"#996d46",
			1,
		);
		tile(-w * 0.44, -d * 0.3, h, w * 0.3, d * 0.44, pearl);
		repeat(8, (i) =>
			tile(-w * 0.41 + i * w * 0.03, -d * 0.24, h, w * 0.016, d * 0.24, ink),
		);
		box(-w * 0.4, d / 2, h * 0.34, w * 0.8, 1, h * 0.4, ink, 1);
		label(0, d / 2 + 1, h * 0.54, text, small ? 6 : 12, pearl);
	}
	function laptop() {
		box(-102, -52, 0, 204, 115, 9, steel, 6);
		box(-100, -54, 9, 200, 8, 119, ink, 5);
		box(-93, -46, 16, 186, 2, 103, jade, 3);
		label(0, -43, 81, text, 18, signal);
		repeat(3, (i) =>
			tube(
				[
					[-61, -43, 60 - i * 10],
					[44 - i * 14, -43, 60 - i * 10],
				],
				3,
				pale,
			),
		);
		repeat(5, (j) =>
			repeat(13, (i) => box(-91 + i * 14, -38 + j * 13, 9, 12, 10, 3, ink, 1)),
		);
		tile(-34, 32, 9, 68, 26, navy, 3);
		tile(-32, 33, 9, 64, 24, steel, 3);
		orb(0, -46, 123, 2, steel);
	}
	function printer() {
		box(-75, -58, 0, 150, 116, 52, ink, 10);
		box(-75, -58, 52, 150, 116, 13, pearl, 7);
		box(-53, 58, 9, 106, 4, 19, black, 3);
		vent(39, -34, 65, 22, 8);
		box(-57, -34, 65, 85, 49, 4, black, 3);
		inscription(-14, -10, 70, 76);
		lamp(48, 31, 65, 6, active);
		travel([0, -70, 0], () => paper(-43, 61, 13, 86, 84), {
			delay: 0.5,
			duration: 1.8,
		});
	}
	function lock() {
		tube(
			[
				[-40, 0, 69],
				[-40, 0, 136],
				[40, 0, 136],
				[40, 0, 69],
			],
			17,
			steel,
			33,
		);
		box(-61, -29, 0, 122, 58, 80, brass, 10);
		repeat(6, (i) =>
			line(
				[
					[-58, 29, 5 + i * 3],
					[58, 29, 5 + i * 3],
				],
				"#986d39",
				1,
			),
		);
		orb(0, 30, 44, 10, black);
		line(
			[
				[0, 31, 41],
				[0, 31, 25],
			],
			black,
			8,
		);
		label(0, 30, 67, text, 12, ink);
	}
	function archive() {
		box(-68, -54, 0, 136, 108, 116, navy, 7);
		repeat(3, (i) => {
			const drawer = () => {
				box(-61, 54, 5 + i * 37, 122, 6, 32, steel, 3);
				box(-37, 60, 11 + i * 37, 74, 2, 16, ink, 1);
				label(0, 62, 19 + i * 37, i === 2 ? text : "—", 9, pearl);
			};
			if (i === 2) travel([0, 18, 0], drawer, { duration: 1.2 });
			else drawer();
		});
	}
	function mailbox() {
		box(-72, -44, 0, 144, 88, 97, blue, 12);
		box(-61, 44, 58, 122, 4, 15, black, 3);
		label(0, 45, 28, text, 13, pearl);
		tube(
			[
				[-63, -32, 97],
				[-63, -32, 145],
			],
			5,
			steel,
		);
		box(-63, -34, 124, 42, 4, 21, coral, 2);
	}
	function prop() {
		if (item === "card") card(-43, -27, 0);
		if (item === "coins")
			for (const [x, y, count] of [
				[-22, -9, 4],
				[14, 0, 6],
				[-9, 17, 2],
			]) {
				repeat(count, (i) => disc(x, y, i * 5, 14, 5, brass, 12));
				disc(x, y, count * 5, 9, 1, ivory);
			}
		if (item === "receipt") paper(-33, -44, 0, 66, 88);
		if (item === "ticket") {
			paper(-38, -36, 0, 76, 72);
			tile(-38, -36, 3, 76, 8, sea);
		}
		if (item === "letter") {
			box(-41, -27, 0, 82, 54, 5, ivory, 3);
			line(
				[
					[-41, -27, 5],
					[0, 5, 5],
					[41, -27, 5],
				],
				steel,
				2,
			);
			disc(0, 4, 6, 8, 2, coral);
		}
		if (item === "folder") {
			box(-46, -28, 0, 92, 56, 7, brass, 3);
			tile(-36, -39, 7, 39, 13, brass, 3);
			tile(-36, -18, 7, 42, 9, ivory);
		}
		if (item === "ball") {
			orb(0, 0, 20, 20, pearl);
			orb(13, 12, 26, 6, black);
			orb(-5, 4, 38, 5, ink);
			orb(2, 18, 15, 5, ink);
		}
		if (item === "phone") phone(0, 0, 0, 0.54);
		if (item === "package") parcel(true);
		if (item === "key") {
			disc(-26, 0, 0, 17, 5, brass);
			disc(-26, 0, 5, 8, 1, ink);
			box(-12, -5, 0, 53, 10, 5, brass);
			for (const x of [23, 36]) box(x, 3, 0, 5, 10, 5, brass);
		}
	}
	const tall = [
		"vault",
		"lock",
		"person",
		"archive",
		"mailbox",
		"laptop",
	].includes(subject);
	const larger = ["laptop", "ledger"].includes(subject);
	const x = larger ? -52 : -47,
		y = subject === "printer" ? -38 : -18;
	const scale = setting === "studio" ? (tall ? 1.08 : 1.25) : 1.06;
	const draw = {
		person,
		phone: () => phone(0, 0, 0, 1.06),
		terminal,
		ledger,
		vault,
		parcel: () => parcel(),
		laptop,
		lock,
		printer,
		archive,
		mailbox,
	}[subject];
	function composition() {
		stage();
		const handheld = subject === "phone" && setting === "pitch";
		const closeup = subject === "person" && item === "phone";
		if (handheld || closeup) {
			shadow(-54, 0, 0, 59, 22);
			group(-54, 0, 0, 1, person);
			if (item !== "phone") {
				travel([20, 22, 28], () => group(73, 33, 1, 0.91, prop), {
					delay: 0.96,
					duration: 1.3,
					lift: 9,
				});
			} else {
				const [u, v] = point(-1, -6, 87);
				put(
					'<path d="M' +
						u +
						" " +
						v +
						' l52 -48 h24" stroke="#bcfee2" stroke-width="1" stroke-dasharray="3 2" fill="none"/>',
				);
				group(72, -97, 87, 0.84, () => phone(0, 0, 0, 1));
			}
			return;
		}
		if (subject === "terminal" && item === "card") {
			shadow(0, -39, 0, 143, 71);
			group(0, -39, 0, 1.12, terminal);
			travel(
				[0, red ? -46 : 64, 0],
				() => group(0, red ? 141 : 95, 14, 1.08, prop),
				{ duration: 1.36, delay: 0.08 },
			);
			return;
		}
		shadow(x, y, 0, tall ? 114 : 128, 54);
		group(x, y, 0, 1, draw);
		const px = subject === "printer" ? 106 : 95,
			py = subject === "terminal" ? 73 : 47;
		shadow(px, py, 0, 61, 25);
		const emit = motion === "issue" || red;
		const delta = emit
			? [-61, -29, 27]
			: motion === "collect"
				? [40, 25, 63]
				: [48, 12, 23];
		travel(delta, () => group(px, py, 1, 0.98, prop), {
			duration: 1.55,
			delay: subject === "person" ? 0.7 : 0.12,
			lift: motion === "deliver" ? 46 : 11,
			turn: red ? -17 : 9,
			pivot: [px, py, 1],
			bounce: item === "ball" ? 13 : 0,
		});
	}
	if (source) {
		choice("Inspect this step", [
			{
				label: "Scene",
				detail:
					source.method +
					" · " +
					source.file.split("/").pop().slice(-85) +
					":" +
					source.line,
				draw: composition,
			},
			{
				label: "Close-up",
				detail: source.evidence,
				draw: () => {
					const actor = subject === "person" || subject === "phone";
					const zoom = actor ? 1.52 : tall ? 1.35 : 1.45;
					const shift = actor ? -17 : tall ? 14 : 28;
					group(shift, shift, 0, zoom / scale, () => {
						shadow(0, 0, 0, 125, 66);
						travel([0, 0, 13], actor ? () => phone(0, 0, 0, 1.25) : draw, {
							duration: 1.08,
							bounce: 1,
						});
					});
				},
			},
		]);
	} else composition();
	return svg({
		title,
		origin: [310, tall || setting === "pitch" ? 282 : 248],
		scale,
	});
}
