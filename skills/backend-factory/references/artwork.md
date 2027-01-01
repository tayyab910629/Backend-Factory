# Artwork before implementation

## Discover capabilities

This instruction runs inside the user's coding assistant. Inspect available tools, including any already configured image-generation integration. In Codex prefer the built-in image generator when available. In Claude Code use a suitable image tool already available to that session. Follow the host's access, cost and permission rules. The skill does not grant image access. Never search for API keys, call a separate paid service on your own, or require a second model to finish. If unavailable or declined, use approved local art or procedural 3D. Report the actual mode. Never present a prompt or placeholder as a generated image.

## Produce the visual assets

1. Identify the concrete hero subject, decisive gesture or operation and the visible consequence from the source. Specify a coherent palette, lens, lighting, setting, pose, dimensional scale and continuity. Describe only generic non-sensitive visual features. Keep actual code, customer details, private branding, identifiers and numbers out of remote prompts. Use artwork supplied for this purpose where permitted.
2. Before coding the guide, use the available tool to generate a clean establishing image and a separate close-up of the hardest physical interaction when relevant. Use more shots only when they explain distinct moments. For a technical subject consider high-quality cutaway illustrations, texture or environment plates. For people preserve consistent wardrobe, face, lighting, hand anatomy and believable scale. Show the entire subject in the establishing frame. For a handheld screen request a centered, front-facing blank display, believable grip, fingertips clear of the display, no letters, prices or controls. Reserve safe areas for mobile crops.
3. Inspect the actual images. Regenerate distorted fingers, impossible poses, unreadable props or cropped subjects. Save the selected PNG, JPEG or WebP files in the isolated draft. Do not put private examples in the skill. Do not generate a screenshot of a whole app and call it interactive.

## Build the interaction around the artwork

Use authored stills for photographic moments, real DOM controls for interactions and a working 3D scene for the internal journey. Cut between views at causal transitions. Keep amounts, statuses, feedback, highlights, clickable targets, captions and source links in code, synchronized to the same branch and timeline. Let the reader perform the key action directly, see immediate feedback, and follow the backend through its decisions. Show the appropriate response back in the interface. Never warp a flat image into a fake moving person. For continuous motion or free orbit, use an articulated 3D subject with the generated artwork as look development or a background. Disclose which views are stills and which are interactive 3D.

The experience helper bundles local images inline. Example setup using measured coordinates in image pixels:

```js
import shot from "./detail.png";
import {artwork} from "backend-factory/artwork";
const detail = artwork(view, {src:shot, alt:"Describe the interaction",width:1600,height:1000,fit:"contain"});
const display = detail.panel(630,100,340,800);
display.append(control);
detail.show(true);
```

Use the actual image dimensions and screen bounds. Position anchored UI with percentages or container units relative to the image plane. Keep every target visible, focusable and large enough to operate. Place controls outside the image too if space is tight. Only one artwork layer should be visible at a time. Use detail.show(false) to reveal the 3D canvas. Limit orbit hints to 3D shots. Include check.mjs assertions for the actual action, changing outcomes, timeline, return and replay. Inspect art-wide, art-detail and outcome screenshots at both sizes. Confirm the final HTML works offline with no asset fetches or model calls during playback.
