# Authoring an interactive experience

Mode-specific references take precedence over repository instructions. In concept and trace modes skip sources.json, the checkout argument and all requirements for source citations. Use the selected mode’s manifest and build command instead.

## Design a working model

Choose a concrete subject someone using this product would recognize. Sketch the most informative interaction and its visible consequence before coding. Open on the immersive 3D subject in action with a clear primary control. Use a restrained, branded workspace with a dominant viewport, concise contextual controls, current state, step navigation and a collapsible source inspector. Keep the subject visible as controls change. Give the viewer drag rotation, zoom, reset, replay and time controls. Fit mobile screens, support keyboard and reduced motion.

Let the reader change inputs that actually matter to the program and compare outcomes. When a condition is decided by the system, label its control as a simulation. Derive the animation time, indicators, narrative and references from one state model. Jumping to a step or changing a branch must update all of them. Show the affected record or artifact before and after a change. Support inspecting each significant internal operation with an exact citation, including the return to the user. Preserve uncertainty at external boundaries. Do not send real requests.

## Art direction

Compose a small, believable world with depth, an intentional silhouette, contact shadows, rounded edges, material variation, reflections, soft directional lighting and functional details. Use original procedural meshes. Frame the operating mechanism and its payload at the point of contact. If an action touches an object, compute contact from the object's local coordinates. Make screens readable, match the product and animate their state. Animate cause, travel, effect and rest with overlapping motion and natural easing. Use a distinct physical composition or cutaway as the subject changes. For internal logic, reveal the actual changing data and branch behavior through the product's own objects. Avoid a succession of identical machines, boxes, decorative wiring, floating captions or text slides. Check readability without the explanatory paragraph.

## Editorial presentation pass

Design for someone opening the HTML cold. Preserve the project's actual visual language in code mode. For standalone object studies default to a warm near-white paper surface, dark ink, a single high-contrast action color drawn from the object and delicate neutral rules. Keep generated background detail distant and very quiet. Give the subject a distinct silhouette and leave space around the shadow. Avoid dark debug panels, generic lab branding, tiny uppercase headings and arbitrary serial numbers.

- Lead with an original small vector mark derived from the subject and the subject's plain name. Use a confident 32–42px desktop title with tight tracking, 19–22px section titles, 15–17px body and control text at comfortable line height. Use a local system sans, inherit it on buttons and inputs, and reserve tabular numerals for changing values. Use sentence case and strong contrast. Let the largest reading stand out without shifting nearby controls.
- Compose the scene and its controls together on a centered, bounded spread. Give roughly two thirds to the figure. Align the top and bottom of the control column with the figure and its explanation when space permits. Use a generous gutter, consistent internal padding, softly rounded corners and hairline borders. Make the main action obvious. Keep view controls near the model and the explanation directly beneath it. Give selected states a distinct icon or shape as well as color.
- Draw original small, consistent stroke icons for important actions and related part families. Use aligned, readable rows with a distinct expand or collapse affordance. Avoid a wall of miniature boxed buttons. Group related parts without losing independent control. Place secondary notes after primary interactions. Keep focus rings and touch targets usable.
- Inspect actual captures at desktop and phone widths. Check the page at thumbnail size for visual hierarchy and at full size for typography, edge highlights and shadow quality. Check the viewport at 1440×900 and a narrow phone for clipped text, layout jumps and excessive scrolling. On phones keep a usable figure in view while inspecting parts. Fix defects and rerender before delivery.

## Build contract

Use Node 24. Resolve <skill> from SKILL.md. Work in an isolated draft directory outside the checkout unless requested otherwise. The helper resolves dependencies in that directory or the skill's ancestors. When missing install locally in the draft only with `npm install --prefix "<draft>" --no-audit --no-fund three@0.180.0 esbuild@0.28.2 playwright@1.66.1`. Use a local Chromium or set BF_CHANNEL=chrome for installed Chrome. If needed use the draft's Playwright CLI to install chromium. Never modify the target project's dependencies.

Create these draft files.

- page.html contains the styled, responsive page and exactly one inline `<script>/*bundle*/</script>` slot. Embed assets locally. No remote fonts or CDN.
- app.js imports three and any addons by package name. Write your own scene and behavior. Split modules as useful. In repository mode import sources from './sources.json' to populate the inspector. Use textContent for repository text. Avoid runtime imports and file fetches.
- Repository mode only. sources.json is a nonempty array of objects like `{"file":"src/example.ts","line":12,"anchor":"function handle","label":"Entry"}`. Use exact case, one-based lines relative to checkout, and a short unique non-sensitive substring on that line. Include style evidence.
- check.mjs exports `default async function check(page, capture, viewport) {}`. Use the supplied Playwright page and Node assertions to exercise real controls, compare paths, seek and replay, check distinct state and take shots via `await capture("short-label")`. It runs after the opening screenshot on desktop and phone. Write the checks yourself. Never import untrusted scripts from the target.

For repository mode run `node "<skill>/scripts/experience.mjs" "<draft>" "<checkout>"`. The helper verifies anchors, bundles the page with Three.js and its license and exercises it offline. Check actual desktop and phone PNGs with the image viewer. Review moving and settled states of each route. Look for clipped labels, blocked controls, empty canvas, poor contrast, missed contact and implausible transitions. Iterate and rerun. If tooling is unavailable report precisely what remains unverified. Deliver index.html as the portable result.
