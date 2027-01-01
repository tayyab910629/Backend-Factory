## Illustrate the explanation

For an SVG guide, read [the illustration handbook](illustration.md) before drawing. Use the included scripts/studio.mjs for original isometric SVG artwork. No graphics library or model key is needed. Honour explicit requests for a simpler format.

Storyboard distinct scenes from the code. For each chapter identify a recognisable subject, the action to animate and the resulting state. Use a custom illustration per step, with original geometry, layered materials, edge highlights, contact shadows and functional details. The illustration must explain what changed even with its text hidden. Change the physical composition between distinct tasks. Animate the relevant part moving into place and the consequence, leaving a readable final pose. A repeated background with changing labels or moving dashes is insufficient.

Build a hands-on explanation. Give each chapter a meaningful choice() experiment near its start when the code supports alternatives. Show what a reader can change and how that changes the outcome. Back each alternative with evidence in the source or tests. Use additional steps for references to the alternative when needed. Avoid invented switches. For a linear feature use the controls to compare two verified moments or inspect a real component.

Compose the opening as a miniature environment with a distinctive silhouette. Show the person or object performing the action. For close-ups, give the mechanism real depth and contact points. Use travel(), shadow(), orb(), tube() and lamp() where they serve the subject. Choreograph a cause and a visible response with separate timing. A few symbols placed next to one another rarely explain a mechanism. Review first, moving and settled frames, including every alternative. Test the experiment buttons, replay and mobile layout. Refine weak scenes before delivery.

Derive the story, branch conditions and any concrete values from evidence in this checkout. Use symbolic representations where values depend on live data. Keep all feature-specific drawing and narrative in the private draft. Never add project detection or canned scenarios to the skill.

## Author and review the guide

Read `references/illustration.md`. Write a private drawing program with reusable parts for the entire journey. Use `vendor/geometry/kit/iso-kit.mjs` for projection when useful. Include interactive alternatives for supported branches. Use `scripts/finish.mjs` to render the guide to a fresh folder, inspect the contact sheets and mobile view, fix the drawing program and repeat. Check that every changed state reads clearly and that contact points meet. Report remaining defects and distinguish illustrated outcomes from runtime observations.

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
