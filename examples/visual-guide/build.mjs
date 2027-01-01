// Run from the checkout root. Each illustration follows the demo handler.
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	author,
	render,
} from "../../skills/backend-factory/scripts/render.mjs";
const draft = mkdtempSync(join(tmpdir(), "bf-guide-"));
function scene(kind) {
	const hit = kind === "hit",
		fail = kind === "failure";
	const stroke = fail ? "#ff9273" : "#bcfa87";
	const route = hit
		? "M96 305L255 224L518 304"
		: fail
			? "M96 305L255 224L421 139L518 304"
			: "M96 305L255 224L421 139L255 224L518 304";
	const shelves = Array.from(
		{ length: 4 },
		(_, i) =>
			'<g transform="translate(0 ' +
			i * 15 +
			')"><path d="M-55 -63L0 -90L55 -63V-50L0 -22L-55 -50Z" fill="#255362" stroke="#87c8c1"/><path d="M-55 -63L0 -35L55 -63L0 -90Z" fill="' +
			(hit ? "#8ee9ba" : "#619b9f") +
			'"/><circle cx="42" cy="-51" r="3" fill="#ccfc7d"/></g>',
	).join("");
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 456" font-family="Arial,sans-serif">
<defs>
<pattern id="lines" width="54" height="27" patternUnits="userSpaceOnUse"><path d="M0 0L54 27M54 0L0 27" fill="none" stroke="#234653" stroke-width=".7"/></pattern>
<linearGradient id="copper"><stop stop-color="#98582e"/><stop offset=".32" stop-color="#ffe5a1"/><stop offset=".68" stop-color="#eda35c"/><stop offset="1" stop-color="#69352c"/></linearGradient>
<linearGradient id="base"><stop stop-color="#163341"/><stop offset="1" stop-color="#081822"/></linearGradient>
<g id="pad"><path d="M-74 0L0 -37L74 0V13L0 51L-74 13Z" fill="#061720" stroke="#447383"/><path d="M-74 0L0 -37L74 0L0 37Z" fill="#224855" stroke="#75abb2"/><path d="M-52 0L0 -26L52 0L0 26Z" fill="url(#base)"/></g>
</defs>
<rect width="620" height="456" rx="16" fill="#0e2635"/><rect width="620" height="456" rx="16" fill="url(#lines)"/>
<text x="29" y="40" fill="${stroke}" letter-spacing="2" font-size="13" font-weight="bold">GET /products</text>
<path d="M96 305L255 224L421 139M255 224L518 304" stroke="#041720" stroke-width="17" fill="none"/>
<path d="M96 305L255 224L421 139M255 224L518 304" stroke="#427185" stroke-width="9" fill="none"/>
<path d="${route}" stroke="${stroke}" stroke-width="4" stroke-dasharray="7 7" fill="none"><animate attributeName="stroke-dashoffset" from="28" to="0" dur="1.2s" repeatCount="indefinite"/></path>
<g transform="translate(96 305)"><use href="#pad"/><path d="M-40 -57L30 -91L48 -83V-17L-22 17L-40 10Z" fill="#5b8b9b"/><path d="M-22 -49L48 -83V-17L-22 17Z" fill="#062433" stroke="#99c6cd"/><path d="M-10 -39L2 -34L-10 -16M11 -27L31 -37" fill="none" stroke="#aefaad" stroke-width="4"/></g>
<g transform="translate(255 224)"><use href="#pad"/>${shelves}</g>
<g opacity="${hit ? 0.28 : 1}" transform="translate(421 139)"><use href="#pad"/><path d="M-46 -70V-1C-46 28 46 28 46 -1V-70" fill="url(#copper)"/>${[-70, -49, -26, -5].map((y) => '<ellipse cy="' + y + '" rx="46" ry="18" fill="' + (y === -70 ? "#ffda91" : "none") + '" stroke="#6f432d" stroke-width="3"/>').join("")}<ellipse cy="-70" rx="35" ry="12" fill="#c07e45"/></g>
<g transform="translate(518 304)"><use href="#pad"/><path d="M-44 -50L0 -72L44 -50V-4L0 18L-44 -4Z" fill="${fail ? "#ca6352" : "#27977c"}"/><path d="M-44 -50L0 -72L44 -50L0 -28Z" fill="${stroke}"/><path d="M-22 -61L22 -39V6" stroke="#ffedd5" fill="none" stroke-width="7"/></g>
<g fill="#d9eeee" font-size="15" font-weight="bold" text-anchor="middle"><text x="96" y="380">Request</text><text x="255" y="303">Cache</text><text x="421" y="214">Catalogue</text><text x="518" y="380">${fail ? "503" : "200 OK"}</text></g>
<circle r="7" fill="#faffce" stroke="#133c35" stroke-width="2"><animateMotion path="${route}" dur="4s" repeatCount="indefinite"/></circle>
<rect x="24" y="401" width="572" height="38" rx="9" fill="#071d2b"/><text x="310" y="426" text-anchor="middle" font-size="16" font-weight="bold" fill="${stroke}">${hit ? "Warm request · reuse the cached items" : fail ? "Controlled failure · skip the cache and return 503" : "Cold request · read the catalogue and fill the cache"}</text></svg>`;
}
const file = "apps/demo/src/index.ts";
const story = {
	project: "The catalogue cache",
	summary:
		"Follow the same products request through three branches of the local demo. The cache is an in-memory Map. The catalogue is a local array.",
	chapters: [],
};
for (const [id, title, summary, steps] of [
	[
		"cold",
		"Where does the first response come from?",
		"An empty cache sends the request to the catalogue. The result is saved for the next request.",
		[
			[
				"Look up the products",
				"A lookup reads the products key. After a reset, the map is empty.",
				"const result = cache.get(key)",
			],
			[
				"Read the catalogue",
				"A miss enters the read span. The demo returns a copy of its local products array.",
				"return products.slice()",
			],
			[
				"Keep a copy",
				"The write span stores the result in the map before the handler returns JSON.",
				"cache.set(key, items!)",
			],
		],
	],
	[
		"hit",
		"Why is the next request faster?",
		"A warm request still performs a lookup. It skips the catalogue read and cache write.",
		[
			[
				"Reuse the cached array",
				"The lookup marks the result as a hit when the key already has a value.",
				's.setAttribute("bf.cache.outcome"',
			],
			[
				"Skip the read",
				"The array is truthy, so the guarded block is skipped.",
				"if (!items) {",
			],
			[
				"Send the response",
				"Both successful branches end with the same JSON response.",
				".end(JSON.stringify(items))",
			],
		],
	],
	[
		"failure",
		"What happens if the read fails?",
		"The demo includes a controlled failure. This path bypasses the lookup, even with a warm cache.",
		[
			[
				"Choose the failure scenario",
				"The scenario header controls whether the handler bypasses the cache.",
				"const fail = req.headers.scenario",
			],
			[
				"Stop before writing",
				"The read span records an error. Throwing here skips the cache write.",
				'throw Error("Controlled catalogue failure")',
			],
			[
				"Return the error",
				"The catch block responds with HTTP 503 and an empty array.",
				"res.writeHead(503)",
			],
		],
	],
]) {
	const art = id + ".svg";
	writeFileSync(join(draft, art), scene(id));
	story.chapters.push({
		title,
		summary,
		steps: steps.map(([title, detail, anchor], i) => {
			const [x, y] = (
				id === "cold"
					? [
							[255, 183],
							[421, 105],
							[518, 274],
						]
					: id === "hit"
						? [
								[255, 183],
								[421, 105],
								[518, 274],
							]
						: [
								[96, 270],
								[421, 105],
								[518, 274],
							]
			)[i];
			const filename = id + i + ".svg";
			writeFileSync(
				join(draft, filename),
				scene(id).replace(
					"</svg>",
					`<ellipse cx="${x}" cy="${y}" rx="82" ry="80" stroke="#fff5bc" stroke-dasharray="4 6" stroke-width="2" fill="none"/></svg>`,
				),
			);
			return { file, title, detail, anchor, art: filename };
		}),
	});
}
const fileName = join(draft, "guide.json");
writeFileSync(fileName, JSON.stringify(story));
console.log(render(author(fileName), process.argv[2] || "backend-guide"));
