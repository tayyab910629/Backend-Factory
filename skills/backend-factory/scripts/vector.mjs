export const colors = {
	rim: ["#688392", "#324466", "#11142a"],
	ocean: ["#56ebee", "#1678b1", "#173763"],
	honey: ["#ffe3b8", "#ed9a65", "#9c4636"],
	bronze: ["#eea976", "#ad6040", "#582736"],
	plum: ["#df96fc", "#7855cd", "#3f245e"],
	dusk: ["#172032", "#344979", "#e59d88"],
	frost: ["#fffffd", "#dfeaf0", "#97b8cd"],
	teal: ["#66eed1", "#13877e", "#064348"],
	dark: ["#405772", "#192e45", "#071522"],
	metal: ["#f8ffff", "#9eb9cd", "#425c76"],
	ivory: ["#ffffff", "#f6f1df", "#cfbfa8"],
	gold: ["#fff6aa", "#ffb238", "#a24a14"],
	skin: ["#ffdfb3", "#ec9966", "#994b3c"],
	sky: ["#91ddff", "#4d99ce", "#224476"],
	red: ["#ff9684", "#f45253", "#a41a3c"],
	green: ["#bcff97", "#43c591", "#17795b"],
	glass: ["#344b64", "#102439", "#081424"],
};
const escape = (text) =>
	String(text)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
const tags = new Set(
	"g path rect circle ellipse polygon polyline line text".split(" "),
);
const attrs = new Set(
	"data-tip data-target data-fit data-at data-align data-motion x y x1 y1 x2 y2 width height rx ry d points cx cy r opacity fill fill-opacity stroke stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset fill-rule transform text-anchor font-weight font-size letter-spacing dominant-baseline".split(
		" ",
	),
);

// Rebuild from an allowlist. Never insert a provider fragment directly into the guide.
export function fragment(input) {
	if (typeof input !== "string" || input.length > 90000)
		throw Error("Invalid drawing size");
	const stack = [];
	let out = "",
		count = 0;
	for (const token of input.match(/<[^>]*>|[^<]+/g) ?? []) {
		if (!token.startsWith("<")) {
			if (stack.at(-1) === "text")
				out += escape(token.replaceAll("&amp;", "&").slice(0, 120));
			continue;
		}
		if (token.startsWith("</")) {
			const name = token.slice(2, -1).trim();
			if (stack.at(-1) === name) out += "</" + stack.pop() + ">";
			continue;
		}
		const match = /^<([a-z]+)\b/.exec(token);
		if (!match || !tags.has(match[1]))
			throw Error("Only SVG shapes are supported");
		if (++count > 900 || stack.length > 20) throw Error("Drawing too complex");
		const name = match[1],
			seen = new Set();
		out += "<" + name;
		for (const [, key, , v] of token.matchAll(
			/\s+([\w:-]+)\s*=\s*(["'])(.*?)\2/gs,
		)) {
			if (!attrs.has(key) || seen.has(key)) continue;
			seen.add(key);
			if (key === "fill" || key === "stroke") {
				if (
					!/^(?:none|transparent|white|black|#[\da-f]{3,8}|rgba?\([\d., %]+\))$/i.test(
						v,
					)
				) {
					const id = /^url\(#([a-z]+)\)$/.exec(v)?.[1];
					if (!id || !Object.hasOwn(colors, id)) continue;
				}
			} else if (!/^[\w+.,() %\s-]*$/.test(v) || /url/i.test(v)) continue;
			out += " " + key + '="' + escape(v) + '"';
		}
		if (token.endsWith("/>") || !["text", "g"].includes(name)) out += "/>";
		else {
			stack.push(name);
			out += ">";
		}
	}
	while (stack.length) out += "</" + stack.pop() + ">";
	return out;
}

export function validate(value) {
	if (
		!Array.isArray(value?.layers) ||
		value.layers.length < 2 ||
		value.layers.length > 8
	)
		throw Error("Invalid layers");
	let moving = 0;
	const layers = value.layers.map(
		({ svg, motion, dx, dy, delay, duration }) => {
			if (
				!["still", "reach", "slide", "reveal", "pulse"].includes(motion) ||
				![dx, dy, delay, duration].every(Number.isFinite)
			)
				throw Error("Invalid motion");
			const art = fragment(svg);
			if (!art) throw Error("Empty layer");
			if (motion !== "still") moving++;
			return { art, motion, dx, dy, delay, duration };
		},
	);
	if (!moving) throw Error("No motion");
	return layers;
}

export function illustrate(script, title, index, source) {
	const layers = validate(JSON.parse(script));
	const defs = Object.entries(colors)
		.map(
			([id, stops]) =>
				'<linearGradient id="' +
				id +
				'" x2="0.52" y2="1">' +
				stops
					.map(
						(s, i) => '<stop offset="' + i / 2 + '" stop-color="' + s + '"/>',
					)
					.join("") +
				"</linearGradient>",
		)
		.join("");
	let css = "";
	const clamp = (v, lo, hi) => Math.min(Math.max(lo, v), hi);
	const art = layers
		.map(({ art, motion, dx, dy, delay, duration }, i) => {
			if (motion === "still") return art;
			const from =
				"translate(" +
				clamp(dx, -450, 450) +
				"px," +
				clamp(dy, -420, 420) +
				"px)";
			const frames = {
				reach:
					"0%{transform:" +
					from +
					"}46%,61%{transform:translate(0,0)}100%{transform:translate(" +
					clamp(dx * 0.65, -200, 200) +
					"px," +
					clamp(dy * 0.65, -200, 200) +
					"px)}",
				slide:
					"0%{transform:" +
					from +
					";opacity:0}32%{opacity:1}100%{transform:translate(0,0)}",
				reveal:
					"0%{transform:scale(.86);opacity:0}76%{transform:scale(1.03);opacity:1}100%{transform:scale(1)}",
				pulse:
					"0%{transform:scale(.65);opacity:0}38%{opacity:1}100%{transform:scale(1.25);opacity:0}",
			};
			const id = "m" + i;
			css +=
				"@keyframes " +
				id +
				"{" +
				frames[motion] +
				"}." +
				id +
				"{transform-box:fill-box;transform-origin:center;animation:" +
				id +
				" " +
				clamp(duration, 0.25, 3.6) +
				"s cubic-bezier(.32,0,.18,1) " +
				clamp(delay, 0, 3) +
				"s 1 both}";
			return '<g class="' + id + '">' + art + "</g>";
		})
		.join("");
	const meta = Buffer.from(
		JSON.stringify({
			prompt: "Inspect this step",
			states: [
				{
					label: "Scene",
					detail:
						source.method +
						" · " +
						source.file.split("/").pop() +
						":" +
						source.line,
				},
				{ label: "Close-up", detail: source.evidence },
			],
		}),
	).toString("base64");
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456" font-family="Arial,sans-serif"><title>' +
		escape(title) +
		'</title><metadata id="experiment">' +
		meta +
		"</metadata><defs>" +
		defs +
		'<radialGradient id="bg"><stop stop-color="#24475b"/><stop offset="1" stop-color="#0a1d2d"/></radialGradient></defs><style>@media(prefers-reduced-motion:no-preference){' +
		css +
		'}</style><rect width="620" height="456" fill="url(#bg)"/><g data-option="0" display="inline">' +
		art +
		'</g><g data-option="1" display="none" transform="translate(310 228) scale(1.32) translate(-310 -228)">' +
		art +
		"</g></svg>"
	);
}
