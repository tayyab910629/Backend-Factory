# BackendFactory

Created by [Tayyab Rasheed](https://github.com/tayyab910629).

**Turn your repository into an interactive 3D factory.** Tour the imports, replay a real request and export a video locally. No model, account or cloud service is needed.

## Try a request in two minutes

With Node 24 and Chrome, run the following in this checkout.

```sh
npm ci
npm run build
npm run bf -- demo
```

Click **Load products** twice, then **Compare**. Follow the first parcel to the catalogue and watch the second take the cache shortcut. The demo traces real HTTP requests against a local in-memory example with deliberate delays.

## Start inside your repository

Use Node 24. With the unpublished release archive on disk, run this command from your app directory. Replace the path with the actual archive location.

```sh
npx --yes --package="/absolute/path/backend-factory-0.1.0.tgz" backend-factory
```

From a source checkout, run `npm ci` and `npm run build` there once. Then use `node /path/to/Backend-Factory/dist/apps/cli/src/index.js` from any project directory. Append these options to either command.

- With no flags, the CLI offers to launch a detected Node entry in an interactive terminal. Only accept for a trusted app. The default answer is no. Start from the app package directory in a monorepo.
- `--start server.cjs` immediately runs a trusted CommonJS entry with HTTP, pg and ioredis instrumentation. Substitute your actual built entry, e.g. `--start dist/main.js`. Your app needs its normal dependencies and environment. For existing exporters see the OTLP recipe below.
- `--scan-only` skips the launch prompt and leaves the receiver available. Use `serve --map` for fixed ports. Use `--no-open` to print the URL without opening a browser.

### Explore a journey

1. **Source map** tours inferred imports. Click a machine for evidence. Click a station card to zoom in. Pipes connect dependencies. A tour is an inspection order, not a measured sequence.
2. **Live** follows incoming completed spans. Use your app to generate traffic. Pick an earlier recording in Requests to hold it. Each press represents an HTTP server span. Linked client and server observations can both appear for one downstream call.
3. **Find journey** matches words in service names, roles and operation labels of recent traces. Try “How does payment work?” Without a trace match, the viewer searches module names and route literals and walks one incoming chain and its imports. An import alone cannot prove which library a particular endpoint uses. Search never triggers a payment.
4. **Export video** downloads a silent 1440×900 MP4 or WebM of one replay using the browser encoder. Keep the tab visible. Orbit during recording or choose a camera first. The caption identifies a source tour or recorded request. Review names and labels before sharing.

### Coverage

The TypeScript parser scans JS/TS files, relative imports, common workspace entry points, literal require calls and selected packages. Aliases, dynamic routing, framework conventions, generated code and dependencies can be missed. Discovery skips dotfiles, symlinks, common build, dependency and test folders. Limits include 600 source files, roughly 12 MB total, 300 KB per file and 12,000 directory entries. Restart to rescan. Module names and route labels become visible locally.

Twelve stations fit per view. Search explores other modules. A recorded layout groups operations into up to twelve stations. Selecting an operation outside that view brings its station into the last slot. Playback stretches short traces for viewing. The Inspector lists additional operations. Other languages can send compatible OpenTelemetry traces without source discovery.

### Optional question routing

For provider-assisted module selection set `BF_MODEL` and either `BF_OPENAI_KEY` with `--provider openai` or `BF_ANTHROPIC_KEY` with `--provider claude` in the launching shell. Use a secret manager and keep keys out of the repo. The provider button asks before sending a question and up to 100 module names and types. Fees and provider data policies apply. Source bodies and trace payloads are excluded. Only a valid index is accepted. The model cannot invent spans or run code. For local-only use omit the provider flag.

## Optional catalogue demo

Click **Load products** twice in the separate demo to see a cache shortcut. **Compare** pins both requests.

### Run the demo

Use Node 24 and npm. From a checkout, run `npm ci` and `npm run build` once, then `npm run bf -- demo`. `npm run dev` maps BackendFactory itself. No account, model, Docker daemon or database server is needed. The package is private and unpublished.

From a local release tarball in an empty directory, use these PowerShell commands.

```powershell
npm install .\backend-factory-0.1.0.tgz
.\node_modules\.bin\backend-factory.cmd demo
```

The CLI prints the viewer and telemetry addresses. Add `--no-open` for headless use. Stop with Ctrl+C.

1. **Load products** makes a real request to a separate Node server. A Map lookup misses, the server reads a fictional in-memory catalogue once and fills the cache.
2. **Load products** again uses the same key. A recorded hit skips the read. **Cold run** resets the key before measuring.
3. **Compare** pins two recordings. Switch between normalised playback and real offsets. Durations stay independent. One pair is an observation, never a benchmark.
4. **Fail lookup** bypasses the cache and triggers a controlled error. The API handles it with HTTP 503.
5. Select **Gear train**, **API press**, **Cache drum**, **Warehouse** or **Return dial** from the camera menu. Use ½× or ¼× to slow the replay. Drag to rotate, scroll to zoom, click a parcel to follow. Space toggles playback, arrows step and F fits the view. Escape releases follow. Use **Inspector** for operation IDs, offsets, services, statuses, JSON and a PNG of the factory.

The demo deliberately adds timers of 15, 12, 60 and 12 ms for intake, lookup, catalogue and successful return where applicable. The timing ruler reports measured intervals. Short recordings stretch to four seconds. Travel along belts is schematic. Motion along a longer belt does not measure latency. Fixtures and saved runs are labelled separately.

### Inspect the machinery

The press uses three spur gears and a slider crank. The ram compresses the return springs as the stamp approaches the parcel. A geared spindle indexes six drawers. A cache hit extends a drawer and a miss opens the striped gate. A twin-line winch lifts the warehouse fork during a recorded store operation. The response dial shows elapsed milliseconds and the HTTP result. These actions illustrate observed operations. The machinery does not model physical loads or measure network speed.

The close-up film uses frame-by-frame seeking through cold and warm recordings with edited playback speeds. The UI retains the actual timestamps. Generate it with `node tests/mechanical-film.cjs` after building, with Chrome and FFmpeg installed.

## Connect your project

### CommonJS Node or compiled NestJS

From your app directory, point the installed CLI at the entry file. Use a local test project with synthetic traffic.

```powershell
backend-factory run --service my-api -- node dist/main.js
```

The launcher preloads HTTP, pg and ioredis instrumentation in the child process. It leaves source files alone. If your app already starts a tracing SDK, use the next recipe. Automatic detection cannot identify every programmatic setup.

### Existing OpenTelemetry exporter

Start `backend-factory serve --map --ui-port 4190 --otlp-port 4318`. It prints a temporary session file path. Set these values in a separate shell for a dedicated test process with an existing SDK. Keep existing destinations intact if you need them.

```powershell
$token = (Get-Content -Raw -LiteralPath '<session file path>').Trim()
$env:OTEL_SERVICE_NAME = 'shop-api'
$env:OTEL_TRACES_EXPORTER = 'otlp'
$env:OTEL_EXPORTER_OTLP_TRACES_PROTOCOL = 'http/protobuf'
$env:OTEL_EXPORTER_OTLP_TRACES_ENDPOINT = 'http://127.0.0.1:4318/v1/traces'
$env:OTEL_EXPORTER_OTLP_TRACES_HEADERS = "authorization=Bearer%20$token"
node dist/main.js
```

Never paste the token into a ticket. Restart your SDK after changes. Send a request and wait for completed spans. A Redis GET without evidence is shown as outcome unknown. To give a manual lookup span meaning, use `span.setAttributes({'bf.role':'cache','bf.operation':'GET','bf.cache.outcome': value == null ? 'miss' : 'hit'})`. Do not record keys or values. See [the NestJS example](examples/nest-api/main.cjs).

## How it works

```text
Node SDK → OTLP HTTP/protobuf → loopback Fastify receiver
        → allowlist → bounded trace history → HTTP snapshots + SSE
        → replay clock → Three.js factory + accessible HTML inspector
```

The monitor receives completed spans. Exporter batching can delay arrival. A quiet trace with one root settles after 750 ms. A missing root becomes partial after five seconds. Late additions produce revisions. A settled trace may still omit work. Parent links express causality. Overlapping intervals are never added to get elapsed time. Store counts include driver spans and independent database operations. A matching outer database wrapper is excluded when a nested database call is counted. The inspector retains normalised wrapper records.

## Privacy and troubleshooting

- Both servers bind to 127.0.0.1. Use on a trusted local machine. Other local processes can access the viewer. No hosted collector, remote assets or analytics. Only dependencies and optional Docker images need downloading.
- Request bodies, headers, keys, raw URLs, SQL and exceptions are excluded. Safe-looking service aliases and route templates can still be sensitive. History is memory-only, bounded to 200 traces, 1,000 operations per trace and 20,000 operations total. The panel starts with the latest 20 traces plus pins. In the monitor, use Requests to load older traces. Clear session discards retained traces.
- JSON export remaps IDs and service names and stores relative timing. Review labels before sharing. Open offline with `npm run bf -- open fixtures/example.bf.json`. A saved replay never sends a backend request.
- Empty viewer? Check `npm run bf -- doctor`, receiver port, HTTP/protobuf, uncompressed body, bearer header, SDK initialisation order and sampling. Choose different ports for conflicts. Unsupported data is rejected. WebGL unavailable? Use the HTML timeline and table.
- For the real database test, run `node tests/drivers.cjs` from the built checkout with Docker Desktop running. It creates isolated short-lived services on random loopback ports and removes its own Compose project.

## Verification

Run `npm run check` for the build, lint, Vitest and browser tests. Windows uses installed Chrome. On Linux or macOS install Chromium with `npx playwright install chromium`. Run `npm run test:pack` to install and exercise a fresh package. The longer checks are `node tests/load.cjs` and `node tests/render.cjs` (Chrome). Local evidence goes into the ignored evidence directory.

## License

BackendFactory is © 2026 Tayyab Rasheed and available under the [MIT license](LICENSE). Third-party libraries retain their own copyright notices. See [dependency notices](NOTICES.txt) and [OpenTelemetry Proto licence](proto/LICENSE).
