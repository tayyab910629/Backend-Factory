import { build } from "esbuild";
import { readFileSync } from "node:fs";
const license = readFileSync(
	new URL("../../node_modules/three/LICENSE", import.meta.url),
	"utf8",
);
await build({
	entryPoints: ["apps/viewer/src/cinema.mjs"],
	bundle: true,
	minify: true,
	legalComments: "inline",
	banner: { js: "/*!\n" + license + "\n*/" },
	outfile: "dist/ui/cinema.js",
});
