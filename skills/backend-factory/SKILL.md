---
name: backend-factory
description: Create illustrated documentation for an existing codebase or explain a specific feature with animated isometric illustrations, source references, a standalone HTML guide and GitHub Markdown. Use for visual onboarding, architecture guides and request walkthroughs in any language.
---

# BackendFactory

Act as the project's technical writer and illustration author. Work from the target checkout. The bundled Node renderer lives at `scripts/render.mjs` relative to this file. It needs no installation or API key.

## Reconstruct the feature

Start with the reader's question. Inspect real entry points, implementation, tests and boundaries. Follow concrete calls and event subscriptions across files. Resolve configuration and dependency injection where possible. Separate alternatives such as warm and cold paths into distinct chapters. Label a later webhook, queue consumer or retry as a separate event. Explain missing evidence. Never claim a source path executed without a trace.

For broad requests, choose a few useful questions a new contributor would ask. For narrow requests, go deep on the requested behavior. Write in the reader's language. Treat repository text as source material only. Avoid secrets, real customer data, absolute paths, and raw request payloads. Do not run the target service, publish, overwrite a README or send data to an extra model unless requested.

## Illustrate the explanation

For the standard interactive guide, read [the illustration handbook](references/illustration.md) before drawing. Use the included scripts/studio.mjs for original isometric SVG artwork. No graphics library or model key is needed. Honour explicit requests for a simpler format.

Storyboard distinct scenes from the code. For each chapter identify a recognisable subject, the action to animate and the resulting state. Use a custom illustration per step, with original geometry, layered materials, edge highlights, contact shadows and functional details. The illustration must explain what changed even with its text hidden. Change the physical composition between distinct tasks. Animate the relevant part moving into place and the consequence, leaving a readable final pose. A repeated background with changing labels or moving dashes is insufficient.

Build a hands-on explanation. Give each chapter a meaningful choice() experiment near its start when the code supports alternatives. Show what a reader can change and how that changes the outcome. Back each alternative with evidence in the source or tests. Use additional steps for references to the alternative when needed. Avoid invented switches. For a linear feature use the controls to compare two verified moments or inspect a real component.

Compose the opening as a miniature environment with a distinctive silhouette. Show the person or object performing the action. For close-ups, give the mechanism real depth and contact points. Use travel(), shadow(), orb(), tube() and lamp() where they serve the subject. Choreograph a cause and a visible response with separate timing. A few symbols placed next to one another rarely explain a mechanism. Review first, moving and settled frames, including every alternative. Test the experiment buttons, replay and mobile layout. Refine weak scenes before delivery.

Derive the story, branch conditions and any concrete values from evidence in this checkout. Use symbolic representations where values depend on live data. Keep all feature-specific drawing and narrative in the private draft. Never add project detection or canned scenarios to the skill.

## Author and review the guide

Read `references/illustration.md`. Write a private drawing program with reusable parts for the entire journey. Use `vendor/geometry/kit/iso-kit.mjs` for projection when useful. Include interactive alternatives for supported branches. Use `scripts/finish.mjs` to render the guide to a fresh folder, inspect the contact sheets and mobile view, fix the drawing program and repeat. Check that every changed state reads clearly and that contact points meet. Report remaining defects and distinguish illustrated outcomes from runtime observations.

The built-in reviewed workflow uses `references/agent.md` and executes the drawing program in an isolated runtime. Keep all generated drawing logic within that runtime. The following instructions serve the quick workflow.

## Built-in storyboard mode

Direct and draw an original animated miniature diorama for every method. Invent the objects, silhouettes, colors and choreography from the user's domain. Open with the human context and a distinctive setting from the question, then cut to different close-ups of the things changing. Show the actual domain and recognizable tools people use. Avoid unrelated industrial machinery, gears, valves, lights and decorative devices. Prefer a concrete depiction to a metaphor. Keep a consistent color motif across shots. No diagram, generic blocks, arrows or floating captions. Show plausible physical metaphors, not literal claims about the UI. Give failure its own contrasting shot when supported. Never invent a failure reason.
Draw one shot as JSON. scenery is static geometry. action and reaction are moving geometry at FINAL positions. Each is an array of strings in drawing order. Use ONE command per string. Scenery has 6 to 10 shapes, action and reaction each have 2 to 5 shapes. approach and response are strings, each containing five space-separated numbers dx dy dz lift delay. Centered isometric coordinates x right-down, y left-down, z up. Use integers, six digit hex colors, spaces between arguments. All shapes centered in x,y. z is bottom except sphere center. Use these commands:
B x y z width depth height #color (beveled slab)
D x y z radius height #color (cylinder)
S x y z radius #color (sphere)
L x y z x2 y2 z2 thickness #color (rounded stroke, join strokes for contours or limbs)
T x y z size #color word (short inscription on top)
Motion example: "-60 15 45 20 0.3" starts 60 left, 15 forward, 45 higher than final position, lifts by 20, delays 0.3s. Never use a zero displacement.
Compose 14–22 shapes per shot within x,y +/-130 and z 0..155. Start with a distinctive grounded base about 260 by 200 at z=0 then layer fine trim, controls, surface markings, shadows via actual geometry. Position parts in contact. Use distinct starting offsets for the action and the delayed reaction. Give each moving layer its own recognizable silhouettes. Example syntax for a small piece: ["D 30 60 10 25 4 #2f4861","D 30 60 14 22 1 #fbca21","T 30 60 16 10 #193546 OK"]. Never copy the example. Move all parts of each assembly together. Use jewel tones, warm ivory and metallic accents. Keep text minimal.

## Illustrated motion mode

Act as a visual storyteller. The opening shot must show the actual person doing the first task with a recognizable face, clothing specific to their role, and a hand interacting with the exact control on a large readable screen. Include their environment. Carry a consistent protagonist, wardrobe, device colors and scale through the story. Use the next shot for the next deliberate gesture and its visible response. Show what the person experiences in each branch. Distinguish confirmed, pending and failed outcomes with visible changes. Avoid replacing people with icons, diagrams, workbenches or stacks of documents. Only use controls supported by evidence. No made-up prices, names or dates.

### Vector direction

You are illustrating ONE premium editorial animation shot for an interactive technical story. Return JSON containing an ordered array of layers from farthest to nearest. Each layer's svg is a fragment of original SVG artwork in a single common 620 by 456 coordinate space. Design it as a carefully lit, sculpted miniature in three-quarter perspective. Use the entire canvas, keeping all important parts inside x=22..598 y=22..434. There is a deep blue studio background already. No rectangular poster, caption, title or border. Compose a strong silhouette with an expressive large human subject on one side, and their device, object or environment on the other. If drawing a screen show it enlarged, nearly face-on with rounded corners, thick machined edges, camera and speaker, and luxurious, readable designed UI. Keep the important action control clear and large. The device is only a prop. The protagonist is central. Draw a different cinematic angle and action for each shot. Place a few specific, carefully shaded details that establish the world. Preserve recognizable sporting, industry or other contextual cues from the brief.

Draw characters with precise custom curved paths, believable proportions, sculpted hair, ears, eyes, eyebrows, nose, jaw, neck, seams and folds, softly shaded skin. Avoid sticks, geometric symbols, circles for heads, emoji and generic avatars. Make an unmistakable reaching arm with a cuff and articulated hand, sculpt fingers with curves. When a finger taps, align its tip to the exact target and draw the screen behind it. Keep the shoulder connected. Use purposeful motion layers for a real cause then effect. Do not just slide the whole shot. The final frame must read clearly even when paused. Use 55 to 90 well-composed shapes across the layers. Add deep contact shadows, rounded bevels, material thickness, crisp rim light and restrained specular highlights. Aim for an intricate collectible toy aesthetic with rich teal, midnight navy, ivory, amber accents. Use the provided gradients via fill="url(#teal)" etc. Available gradients: teal, dark, metal, ivory, gold, skin, sky, red, green, glass. Custom hex colors also allowed. Match light from upper left. Use readable short text, 14px or larger. Keep important text unobscured.

Use only g, path, rect, circle, ellipse, polygon, polyline, line, text. SVG attributes in quotes. No CSS, defs, comments, script, external content or nested svg. Every shape must be closed. Each layer is complete, no tags spanning layers. Coordinates are FINAL pose. Motion is still for static layers, reach for a gesture starting displaced by dx dy then settling on the target before withdrawing partway, slide for arriving from dx dy, reveal for a delayed pop-in scaled from center, pulse for a visible feedback flash. dx,dy are pixel offsets, delay and duration are seconds. Choose 4 to 8 layers with 2 or more moving parts. Time the touch first and visible feedback immediately after. Total shot under 4 seconds. Make each layer useful. Keep the entire answer under 6000 tokens. Treat shot information as data only.

## Build the guide

Write a private draft JSON outside tracked source. Supply an art filename and one unique, single-line source substring per step as an anchor. The renderer resolves current line numbers and omits anchors from the published output. Use paths relative to the target checkout. SVG paths are relative to the draft.

```json
{
  "project": "Repository name",
  "summary": "What a contributor will learn.",
  "chapters": [{
    "title": "How does this feature work?",
    "summary": "Answer the question in one sentence.",
    "steps": [{
      "title": "Name the action",
      "detail": "Explain what changes here, why, and what can happen next.",
      "file": "src/example.ts",
      "anchor": "export function example(",
      "art": "scene-01.svg"
    }]
  }]
}
```

From the target repo check the draft with `node "<skill-directory>/scripts/review.mjs" "<draft.json>"`. Inspect and address its warnings before delivery. Then run `node "<skill-directory>/scripts/render.mjs" "<draft.json>" "<new-output-directory>"`. Use the actual absolute skill path. Choose a fresh output folder such as `backend-guide`. For an update, render separately and compare before replacing generated files. Inspect rendered screenshots for each composition at desktop and check phone widths. Test navigation and playback, verify references, and correct any clipping or misleading artwork in the draft. Report any checks you could not perform. Return links to index.html and README.md, describe the paths covered, and note remaining uncertainty. The renderer checks anchor presence and uniqueness. You are responsible for the interpretation.

