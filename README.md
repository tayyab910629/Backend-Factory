# BackendFactory

**Animate your repo.**

Ask how a feature works. [BackendFactory](skills/backend-factory/SKILL.md) guides Codex or Claude Code through your checkout and turns the answer into an interactive 3D walkthrough. Follow a request, try a failure path and inspect the code behind each decision. Open the finished HTML offline.

![Ask how caching works in a code editor and explore the result as an interactive 3D model](examples/visual-guide/media/code-to-guide.png)

## Install once

Copy the command for your assistant and run it in any terminal.

**Codex**

```sh
npx skills add tayyab910629/Backend-Factory -g -a codex
```

**Claude Code**

```sh
npx skills add tayyab910629/Backend-Factory -g -a claude-code
```

## Ask about your code

Open the repo you want to understand and start a fresh session. Ask a question in chat. The agent finds relevant screens, handlers and tests, then follows the code across files. It builds a guide with your project's colors and checks the cited lines against your checkout.

| What you want | Example question | What the agent uses |
| --- | --- | --- |
| Explore my code | How does sign-in work in this project? | Your checkout, relevant source lines and UI theme. |
| Review changes | What changed in sign-in since main? | A local Git comparison and a review of affected steps. |
| Watch it run | Why did this recorded request take so long? | Attach a BackendFactory `.bf.json` export or give the local viewer URL. |
| Explain a concept | How does a mechanical clock work? | A working 3D model with explicit assumptions. No repository needed. |

No mode flags are needed. For continuous monitoring, ask to watch live activity. This requires the separate [local CLI and an exporter](#existing-opentelemetry-exporter). The viewer updates as spans arrive. A standalone HTML replay captures one recording and never runs the request again.

**Codex**

```text
$backend-factory How does sign-in work here? Show me what happens when the session expires.
```

**Claude Code**

```text
/backend-factory How does sign-in work here? Show me what happens when the session expires.
```

If the command is missing in Claude Code, run the Claude Code install command above and start a new session in your repository.

**Using Claude chat instead?** The terminal install applies to Claude Code. In Claude chat, upload a ZIP containing the `backend-factory/` skill folder under **Plugins → Add → Upload plugin**. If you see **Customize**, use **Skills → + → Create skill → Upload a skill**. Enable the skill, provide the relevant project files and ask Claude to use BackendFactory. An upload alone gives Claude no access to a local checkout. The full offline build also needs Node and a browser. See [Claude’s skill setup guide](https://support.claude.com/en/articles/12512180-use-skills-in-claude).

## Explore the guide

- **Trace the feature.** The agent reads relevant UI, handlers, business rules and tests across languages. Each source citation points to a file and line you can inspect.
- **Try a different outcome.** Change a condition from the code and watch what changes on screen. The illustration models possible paths. Only recorded traces can establish what ran.
- **Use your product’s theme.** The agent checks the actual screen and style tokens. A neutral theme covers projects without UI styles.
- **Take the guide with you.** The agent bundles the page, checks source anchors and tests interactions offline at desktop and phone sizes. Review the result before sharing, as filenames and internal behavior may be sensitive.

Generation uses your assistant’s normal permissions and usage allowance. No separate provider key or BackendFactory server is needed. The build helper uses Node 24, Three.js, esbuild, Playwright and Chrome or Chromium. The agent can install missing build packages in its draft directory. Viewing the finished 3D page requires a WebGL-capable browser.

## Keep a walkthrough current

Keep the draft folder with the generated HTML. It contains the journey, source locations and a local fingerprint of each cited file. In the same agent session, try the following prompt.

```text
Refresh this guide against my checkout. Highlight the steps that changed since main, show the old and new behavior, and recheck the failure paths.
```

The agent reviews the diff and rebuilds the guide. Ask for a **visual change review** to get a separate `changes.html` highlighting steps that cite changed files. A changed file is a reason to investigate. It doesn't prove a behavior changed. The offline page is a snapshot and stays disconnected from your repo.

## From question to walkthrough

Ask “What happens when a product isn’t in the cache?” The agent finds the relevant code and creates a walkthrough where you can compare paths and inspect source lines.

![Design preview of a cache miss with a source inspector and branch controls](examples/visual-guide/media/catalogue.png)

*Illustrative design preview. Your project determines the scenes, controls and source references.*

The guide turns code paths into working 3D machinery. Operate a mechanism, follow a request and see which records change. When an authorized image tool is available, the skill generates only the background using cues from your project. Otherwise it builds the setting in code. Image generation may have separate usage limits or costs.

## Optional developer tools

The separate CLI supports local code maps, a provider panel and live tracing. For GitHub-friendly SVG and Markdown, explicitly ask the skill for an illustrated Markdown guide.

### Ask directly in the viewer

Build this checkout with Node 24, `npm ci` and `npm run build`. In the JavaScript or TypeScript repository you want to explore, run the built CLI.

```sh
node /path/to/Backend-Factory/dist/apps/cli/src/index.js --ai
```

For a checkout, copy [`.env.example`](.env.example) to `.env` in the BackendFactory root beside `package.json`. Fill in only the key you need and leave the other blank. Skip this step for Ollama or if you prefer to enter a key in the viewer.

Choose **Ask AI**. For local use, start Ollama, install a text model such as `ollama pull gemma3:4b`, and select it in the panel. The server connects to Ollama at 127.0.0.1 on port 11434. Use a trusted local installation. For OpenAI or Claude, enter your own key and click **Load models** to choose a compatible text model, or enter the model ID manually. The lookup sends only credentials to the selected provider. Review the data before approving the question. Cloud requests may incur charges. Keys entered in the panel are cleared when you close it or switch providers. Alternatively set `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in the server environment or in a private `.env` beside BackendFactory’s root package.json. Save it and reopen **Ask AI**. The app reads this file on the server and only reports whether a key is available. Keep keys out of version control.

The prompt includes your question, ranked method names, relative filenames, line numbers, call names, UI handler and choice names, condition hints and selected field assignments including status and type values. Review them for sensitive information. No trace bodies or entire files are sent. The model uses a limited scan at startup. A cited method can be real even when the model has misunderstood its purpose. Check the references, especially alternative branches and later events.

**Play walkthrough** opens the interactive story inside the viewer. **Download guide** saves the same standalone HTML. Choose a workflow before sending your question.

- **Reviewed agent** needs a model that accepts images, plus Google Chrome on Windows or Chromium installed with `npx playwright install chromium` elsewhere. The model plans the journey and writes one animation program. An isolated JavaScript engine runs it locally. The model describes 3D sets, props, actors and camera moves. The offline guide includes Three.js and needs a browser with WebGL 2. Drag to orbit and scroll to zoom. A jointed character rig calculates the fingertip path for marked interactions. In handheld scenes the character holds a 3D phone and taps the button drawn on its screen. A label inferred from a bound handler can omit dynamic values such as a price. The reviewer flags obstructed labels for repositioning without adding a caption strip. The reviewer checks both the reach and the distance to a rendered surface at the supplied coordinate. Verify the hit belongs to the intended control. The app validates the scene data, renders each option in a headless browser and returns sample frames, measurements and generated code to the same model for visual review. It renders proposed edits again and keeps the last working guide if an edit fails checks. Budget up to five requests including repairs and reviews. The review samples the generated guide only. It does not take pictures of your desktop.
- **Quick** uses one planning request and up to six illustration requests. The app validates drawing commands and adds projection, shading and playback locally. Use this mode with a text-only model.

Large local models can take several minutes. Scenes illustrate the code and may simplify or miss branches. Without `--ai`, the built-in provider panel and its endpoints stay disabled.

### Generate locally without an agent

Build this checkout once with `npm ci` and `npm run build`. From any JavaScript or TypeScript project, run either command.

```sh
node /path/to/Backend-Factory/dist/apps/cli/src/index.js docs
node /path/to/Backend-Factory/dist/apps/cli/src/index.js docs --ask "How does checkout work?" --out checkout-guide
```

Open `backend-guide/index.html` for a searchable, step-by-step guide. Keep `README.md` beside its SVG files for Markdown previews. Choose a new output directory for each run. The local scanner uses source names and call sites to draw diagrams. It never starts the target backend. File paths and symbols appear in the output, so review it before publishing.

To reproduce the illustrated cache example above from this checkout, run `node examples/visual-guide/build.mjs` and open `backend-guide/index.html`. Try the same request with an empty cache, a warm cache and a failed read.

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

1. **Source map** opens a short film based on names, routes and methods in the scanned code. Select a chapter to pause there. The route menu shows paths detected from controllers, service imports and provider calls. Webhooks appear as separate requests. The illustrations and captions are templates, and the inferred path does not verify that a transaction happened.
2. **Live** follows incoming completed spans. Use your app to generate traffic. Pick an earlier recording in Requests to hold it. Each press represents an HTTP server span. Linked client and server observations can both appear for one downstream call.
3. **Find journey** checks recorded requests first. Try “How does the cache work?” With no matching trace, local search uses method names, file names and route labels. The walkthrough shows selected calls or a connected path of imports. Nested argument calls appear before their enclosing call. These steps are inferred and can include alternative branches. Search never sends the request. “Show failed requests” finds a recording with an error status or HTTP 400 or above. Select a failure to inspect it. A failed request alone cannot establish the root cause.
4. **Export video** downloads a silent MP4 or WebM of one replay using the browser encoder. Keep the tab visible. Choose the route and speed before recording. The caption identifies a source tour or recorded request. Review names and labels before sharing.

### Coverage

The TypeScript parser scans JS/TS files, relative imports, common workspace entry points, literal require calls and selected packages. Aliases, dynamic routing, framework conventions, generated code and dependencies can be missed. Discovery skips dotfiles, symlinks, common build, dependency and test folders. Limits include 1,000 source files, roughly 20 MB total, 800 KB per file and 12,000 directory entries. Restart to rescan. Module names, route labels, method and call names and source line numbers become visible locally. The scanner indexes up to 300 named methods or functions per file and 160 calls per function. It can miss callbacks, dynamic dispatch and conditional paths.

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
