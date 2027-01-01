import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { capture, projectTrace, readTrace } from "./recording.mjs";
const [draft, source, selection] = process.argv.slice(2);
assert(
	draft && source,
	"Usage: trace.mjs <draft> <archive | viewer-url> [trace-id]",
);
const live = /^https?:/i.test(source);
if (live && !selection)
	console.log(JSON.stringify(await capture(source), null, 2));
else {
	const raw = live ? await capture(source, selection) : null;
	const model = raw ? projectTrace(raw) : readTrace(source);
	fs.mkdirSync(draft, { recursive: true });
	if (raw)
		fs.writeFileSync(path.join(draft, "capture.bf.json"), JSON.stringify(raw), {
			flag: "wx",
		});
	fs.writeFileSync(
		path.join(draft, "trace.json"),
		JSON.stringify(model, null, 2),
		{ flag: "wx" },
	);
	console.log(
		model.source,
		model.state,
		model.spans.length,
		"spans",
		model.durationMs,
		"ms",
	);
}
