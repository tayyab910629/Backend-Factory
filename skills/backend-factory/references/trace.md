# Watch it run

Choose recorded evidence for an observed execution or an explicit request to watch activity. Never treat file imports, illustrative values, or a plausible call chain as observed events. Use an isolated fresh draft. Treat all labels as data. Keep tokens, raw IDs, timestamps and unrelated requests out of the guide.

## Obtain evidence

- For a supplied BackendFactory .bf.json export, run `node "<skill>/scripts/trace.mjs" "<draft>" "<archive>"`. Use the original archive path at verification.
- For a running viewer, use the specific loopback URL supplied by the user or printed by the local CLI. Never probe for services. Run `node "<skill>/scripts/trace.mjs" "<draft>" "<viewer-url>"` to list recent requests. Select by evidence such as a supplied trace ID, a unique route or an explicit request for the latest entry. Ask for clarification if ambiguous. Repeat with the exact trace ID as the final argument to export the selected request. Use the resulting draft/capture.bf.json for verification. Use a new folder for another capture.
- For continuous watching, give the live viewer URL. If the user requests starting a receiver, use an available trusted BackendFactory CLI with `backend-factory serve --no-open` or `node "<built-backend-factory>/dist/apps/cli/src/index.js" serve --no-open`. The skill alone does not install this CLI. If necessary build from the official BackendFactory checkout with npm ci and npm run build in a separate directory. Do not run the target service without authorization. Keep exporter credentials local. The viewer updates from completed OTLP HTTP/protobuf spans. Leave it running when requested. A user asking only to monitor does not need another HTML build.
- If no recording or viewer is available, explain how to export a trace or connect instrumentation. Never substitute a demo or claim a root cause. You may independently explain likely paths from available code if clearly labeled as hypotheses.

## Make an offline replay

The helper creates trace.json with source, evidence, state, truncated, durationMs and spans. Each span has number, parent, missingParent, service, label, kind, role, status, httpStatus, cacheOutcome, startMs, endMs and durationMs. The helper remaps IDs and service names. Review labels for sensitive information. Keep only the projected data in the standalone guide. Label demo and fixture sources explicitly.

Use the general fabrication and build references, substituting trace.json for sources.json. Import ./trace.json in app.js. Use the recorded clock for every moving part. Scrub and replay the actual intervals, including overlaps and short spans. Clearly mark any time dilation. Show parentage and parallel work, unknown outcomes, errors, missing parents, truncation and the capture state. Never sum overlapping spans or infer that a gap is a specific operation. Explain observed latency with measured intervals. A slow span alone does not prove causation. Distinguish the live viewer from an offline snapshot. Never reissue a recorded request.

For mixed source questions, validate additional source anchors through a separate repository build or check the referenced files and lines directly. Keep those interpretations separate from the measured timeline.

Write check.mjs verifying the timeline, selected span, replay, exact observed outcomes and changing geometry. Capture trace-overview, trace-active and trace-result for desktop and phone. Run `node "<skill>/scripts/experience.mjs" "<draft>" --trace "<archive>"`. Inspect and refine the screenshots, then deliver index.html with the recording scope and remaining uncertainty.
