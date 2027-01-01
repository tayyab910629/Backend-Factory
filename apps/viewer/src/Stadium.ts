// A projected match-day arena. All artwork is built locally from paths.
type C = CanvasRenderingContext2D;
const lime = "#c5fb69",
	snow = "#f7faf2",
	night = "#0a1b2c",
	coral = "#ff9576";
function rect(
	c: C,
	x: number,
	y: number,
	w: number,
	h: number,
	r: number,
	color: string,
) {
	c.fillStyle = color;
	c.beginPath();
	c.roundRect(x, y, w, h, r);
	c.fill();
}
function dot(c: C, x: number, y: number, r: number, color: string) {
	c.fillStyle = color;
	c.beginPath();
	c.arc(x, y, r, 0, Math.PI * 2);
	c.fill();
}
function path(c: C, points: number[][], ink: string, w = 0) {
	c.beginPath();
	for (const [x, y] of points) c.lineTo(x, y);
	if (w) {
		c.lineWidth = w;
		c.strokeStyle = ink;
		c.stroke();
	} else {
		c.closePath();
		c.fillStyle = ink;
		c.fill();
	}
}
function type(
	c: C,
	s: string,
	x: number,
	y: number,
	px: number,
	ink: string,
	max = 360,
) {
	c.fillStyle = ink;
	c.font = "bold " + px + "px Segoe UI, Arial";
	c.textAlign = "center";
	c.fillText(s, x, y, max);
}
function plane(c: C, z = 0) {
	c.setTransform(0.87, 0.39, -0.64, 0.51, 1035, 436 - z);
}
function point(x: number, y: number) {
	return [1035 + 0.87 * x - 0.64 * y, 436 + 0.39 * x + 0.51 * y];
}
function arena() {
	const canvas = document.createElement("canvas");
	canvas.width = 1440;
	canvas.height = 810;
	const c = canvas.getContext("2d")!;
	plane(c, -42);
	c.shadowColor = "#01080efa";
	c.shadowBlur = 42;
	rect(c, -312, -219, 624, 438, 90, "#071017");
	c.shadowBlur = 0;
	for (let z = -38; z < 1; z += 2) {
		plane(c, z);
		rect(
			c,
			-312,
			-219,
			624,
			438,
			86,
			z === -12 || z === -32 ? "#417284" : "#162d3d",
		);
	}
	plane(c);
	rect(c, -310, -218, 620, 436, 86, "#90b7b9");
	rect(c, -307, -215, 614, 430, 84, "#233e4a");
	for (let j = 0; j < 3; j++) {
		c.strokeStyle = "#94aab988";
		c.lineWidth = 1;
		c.beginPath();
		c.roundRect(-273 - j * 4, -174 - j * 4, 546 + j * 8, 348 + j * 8, 60);
		c.stroke();
	}
	function stands(side: number) {
		for (let row = 0; row < 10; row++) {
			plane(c, 6 + row * (side === 1 ? 2.2 : 5.3));
			const y = side * (174 + row * 5);
			rect(c, -231, y - 4, 462, 9, 2, "#152d40");
			for (let i = 0; i < 82; i++) {
				if (i % 14 === 0) continue;
				const color = [
					"#4a8096",
					"#328a91",
					"#bbdee3",
					"#80b6ce",
					"#ffbd64",
					"#498092",
				][(i * 73 + row * 29 + i * row) % 6];
				rect(c, -231 + i * 5.6, y, 4.8, 4, 1, color);
			}
		}
	}
	stands(-1);
	for (const side of [-1, 1])
		for (let r = 0; r < 6; r++) {
			plane(c, r * (side === 1 ? 3 : 6));
			const x = side * (266 + 6 * r);
			rect(c, x, -128, 8, 256, 1, night);
			for (let j = 1; j < 43; j++)
				if (j % 11)
					rect(
						c,
						x,
						-128 + j * 5.9,
						6,
						5,
						1,
						(r + j) % 4 ? "#5491a6" : "#e1e7d2",
					);
		}
	plane(c, 60);
	rect(c, -244, -237, 488, 38, 5, "#c8dde0");
	for (let i = -237; i < 241; i += 12) rect(c, i, -235, 6, 34, 2, "#a7c6ce");
	rect(c, -244, -201, 488, 6, 2, "#5be8c9");
	plane(c, 2);
	rect(c, -257, -162, 514, 324, 12, "#126152");
	for (let i = 0; i < 14; i++)
		rect(c, -245 + i * 35, -151, 35, 302, 0, i % 2 ? "#248662" : "#217a59");
	const chalk = "#dbffddc9";
	c.lineWidth = 2;
	c.strokeStyle = chalk;
	c.strokeRect(-235, -141, 470, 282);
	path(
		c,
		[
			[0, -141],
			[0, 141],
		],
		chalk,
		2,
	);
	c.beginPath();
	c.arc(0, 0, 43, 0, Math.PI * 2);
	c.stroke();
	dot(c, 0, 0, 3, snow);
	for (const s of [-1, 1]) {
		c.strokeRect(s * 235, -83, -s * 78, 166);
		c.strokeRect(s * 235, -40, -s * 29, 80);
		dot(c, s * 184, 0, 2.5, snow);
		for (let i = -31; i <= 31; i += 5)
			path(
				c,
				[
					[235 * s, i],
					[253 * s, i],
				],
				"#ffffff90",
				1,
			);
		for (const j of [-31, 31]) {
			const [x, y] = point(235 * s, j);
			c.resetTransform();
			path(
				c,
				[
					[x, y],
					[x, y - 23],
				],
				snow,
				2.5,
			);
		}
		plane(c, 23);
		path(
			c,
			[
				[235 * s, -31],
				[235 * s, 31],
			],
			snow,
			3,
		);
		plane(c, 2);
	}
	stands(1);
	for (const side of [-1, 1]) {
		const [x, y] = point(side * 247, -173);
		c.resetTransform();
		for (const j of [-5, 5])
			path(
				c,
				[
					[x + j, y],
					[x + j, y - 122],
				],
				"#9fbfc7",
				3,
			);
		for (let i = 1; i < 9; i++)
			path(
				c,
				[
					[x - 5, y - 13 * i],
					[x + 5, y - 13 * i - 12],
				],
				"#719695",
				2,
			);
		rect(c, x - 31, y - 143, 62, 33, 4, "#395064");
		c.shadowColor = "#d7fcff";
		c.shadowBlur = 11;
		for (let i = -3; i <= 3; i++)
			for (let j = 0; j < 3; j++)
				rect(c, x + 7 * i - 3, y - 139 + j * 9, 6, 7, 1, "#f5ffed");
		c.shadowBlur = 0;
		const g = c.createRadialGradient(x, y - 125, 4, x, y - 125, 116);
		g.addColorStop(0, "#cdffff49");
		g.addColorStop(1, "#cdffff00");
		c.fillStyle = g;
		c.fillRect(x - 116, y - 241, 232, 232);
	}
	return canvas;
}
let scenery: HTMLCanvasElement | undefined;
export const pins = [
	[851, 333],
	[954, 453],
	[1040, 392],
	[1137, 519],
	[1224, 396],
];
export function stadium(
	c: C,
	phase: number,
	index: number,
	name: string,
	markers: number,
) {
	scenery ??= arena();
	const roll = Math.sin(Math.PI * phase),
		t = Math.min(1, phase * 1.6),
		u = t * t * (3 - 2 * t);
	c.save();
	c.resetTransform();
	c.translate(1035, 436);
	c.scale(0.95 + 0.035 * roll, 0.95 + 0.035 * roll);
	c.translate(-1035, -436);
	c.drawImage(scenery, 0, 0);
	const home = [
		[-217, 0],
		[-122, -82],
		[-106, 62],
		[-31, -7],
		[62, 95],
		[105, -72],
		[186, 14],
	];
	const away = [
		[-169, -15],
		[-65, -93],
		[-52, 83],
		[42, -49],
		[118, 37],
		[220, -16],
	];
	const i = index % 6;
	const [ax, ay] = point(...(home[i] as [number, number])),
		[bx, by] = point(...(home[i + 1] as [number, number]));
	c.setLineDash([6, 5]);
	path(
		c,
		[
			[ax, ay],
			[bx, by],
		],
		"#ffffffbe",
		2,
	);
	c.setLineDash([]);
	for (const group of [home, away])
		for (const [j, [a, b]] of group.entries()) {
			const [x, y] = point(a, b + Math.sin(j + phase * Math.PI * 2) * 4);
			dot(c, x + 2, y, 8, "#10282866");
			rect(c, x - 6, y - 14, 12, 13, 4, group === home ? lime : coral);
			dot(c, x, y - 16, 5, "#77412f");
			dot(c, x - 1, y - 18, 4, "#23212c");
		}
	dot(c, ax + (bx - ax) * u, ay + (by - ay) * u - 27 * roll, 5, snow);
	c.restore();
	if (markers) {
		for (let j = 0; j < Math.min(markers, pins.length); j++) {
			const [x, y] = pins[j];
			const selected = j === index;
			dot(c, x, y, selected ? 30 + roll * 5 : 24, "#07192961");
			dot(c, x, y, selected ? 24 : 19, selected ? lime : night);
			type(c, String(j + 1), x, y + 7, 20, selected ? night : snow);
		}
		const [x, y] = pins[index];
		const width = Math.min(265, 54 + name.length * 10);
		rect(c, x - width / 2, y - 94, width, 43, 21, lime);
		type(c, name, x, y - 65, 20, night, width - 24);
		path(
			c,
			[
				[x, y - 51],
				[x, y - 23],
			],
			lime,
			3,
		);
		return;
	}
	{
		const [x, y] = point(...(home[i + 1] as [number, number]));
		path(
			c,
			[
				[x, y - 24],
				[x, y - 83],
			],
			lime,
			2,
		);
		dot(c, x, y - 24, 4, lime);
		const width = Math.min(284, 54 + name.length * 10);
		rect(c, x - width / 2, y - 119, width, 42, 21, lime);
		type(c, name, x, y - 91, 19, night, width - 20);
		return;
	}
}
