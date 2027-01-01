# Staging a source-grounded 3D journey

## Block the shots before modeling

Choose the smallest complete story that answers the question. For a user-initiated request, compose three connected perspectives. Open on a full-body three-quarter view, hold through the action, cut to detail, travel with the request through actual server operations and return to the full character reacting. Show the primary screen clearly in a second close-up using the same model, or in a synchronized magnifier. A first-person crop cannot replace the establishing or action shot. Keep the full scene available via a view control. Include the internal sequence in normal Play and provide direct navigation into it. Give the important operations separate seekable beats. Reserve a dominant viewport and hold each effect long enough to follow it. Rotate or dolly to frame the relevant subject, keeping orbit, reset and scrub useful.

## People and places

Choose a specific, plausible outdoor or indoor setting from product evidence. Establish visual depth beyond the immediate action with textured ground, correct real-world markings, characteristic structures and secondary activity, distant scenery and atmospheric perspective. Treat all scenery as illustrative. When outdoors compose a horizon, a gradient sky and a directional sun casting soft shadows from the feet. Use generated albedo and bump maps with fine grain and broad variations to avoid toy-like flat surfaces. Put controls outside the image where they would cover the subject. Avoid generic platforms and isolated miniature boards.

Aim for finely crafted figurative realism. For an adult use roughly 7–8 head heights, shoulder width about two head lengths, a distinct neck and jaw, shaped hairline, eyelids, brows, ears and nose, tapered limbs, articulated fingers and a natural weight-bearing stance. Design facial planes and clothes with changing cross sections, collars, seam piping, cuffs, folds, footwear and domain-specific details. Avoid ball heads, peg figures, spherical hands and a detached giant device. Frame an over-shoulder or three-quarter close-up if the action is small. Show a real grip, gaze toward the moving target, an approach, fingertip contact, release and reaction. Derive contacts from one object transform. Keep fingers clear of text. Test the contact pose. Small secondary subjects may use simpler geometry.

Build foreground, middle distance and background from details specific to the feature’s location. Ground objects, vary roughness, bevel exposed edges, use soft contact shadows, directional key light, sky fill and rim light. Give distant detail lower contrast. Use procedural surface texture, instancing and an environment map where useful. Keep physical scales consistent. Let the app's colors and typography brand the experience. Use a camera cut or motivated transition when the scale changes.

## Show the code running as a model

Trace one actual request from its entry point to its final observed state. Derive objects and controls from the read/write operations, guard conditions and event sources in this checkout. No universal network diagram. Give the viewer a working spatial cutaway of the feature. Keep a recognizable artifact in motion from one operation to the next, entering and leaving physical ports. Show the selected path opening and the alternative staying inactive. Animate the affected data in place, including what stays unchanged on failure. A reader hiding the prose should still see where work goes and what changes. Use readable, physically mounted labels with plain terms. Keep long identifiers in the inspector.

During backend playback, move the camera alongside the same recognizable 3D request artifact as it physically travels between distinct operations. Show a close-up of the condition being evaluated and which route actually opens. Model each meaningful state mutation, response and alternative with its own spatial action. A fixed board with changing labels or counters alone is insufficient. Show the transfer back to the originating person.

Follow actual calls and meaningful boundaries. Do not invent servers or queues. Differentiate immediate replies from later events. Give asynchronous delivery a new point of origin and show what reconciles the state. When a retry exists, re-enter its real handler and follow shared operations again. Let controls exercise supported alternate paths all the way through. Expose which guard, operation, stored value and source line explain the current beat. Clearly distinguish illustrative values from repository defaults. Keep the scene, controls, text and accessible status synchronized on time jumps and branch changes.

## Optional geometry helpers

With scripts/experience.mjs use `import { profile, joint, span, passage } from "backend-factory/spatial"`. Write original assets in your draft. Helpers take Three.js vectors in a common parent space.

- `profile([[y, radiusX, radiusZ, centerX, centerZ], ...])` returns a closed BufferGeometry. Use positive radii, increasing heights and optional offsets, for example a garment with a narrower waist and sloped shoulders. For a limb, author along Y from −0.5 to 0.5.
- `joint(shoulder, wristTarget, elbowPole, upperLength, lowerLength)` returns {middle, tip, miss}. The pole is a point on the desired bend side. Offset the target for hand length. Keep miss near zero by positioning the actor within reach. Use `span(mesh, start, end)` on each unit-height segment.
- `const move = passage([exit, bend, entry])`, then `move(object, progress)` follows a smooth 3D path with local +Z pointing forward. Anchor the path to the geometry. Keep paths clear of unrelated objects.

## Full-body framing for human journeys

Use the original parametric head if helpful. Import {portrait} from "backend-factory/portrait". Call `const {head}=portrait({skin:"#ab7152",hair:"#241b18",curls:90})` with the character's own colors and styling. Axes are Y up and +Z forward. The pivot sits at the top of the neck, with chin at −0.041 m and crown at +0.215 m. Use metre scale; add a connected neck and pose the head to look at the target. Design the body and wardrobe for this user and setting. Pose the hips, knees and shoulders in asymmetry. Let breathing, gaze and weight shift lead the gesture. Render both feet on the same contact plane. Make the gesture legible from the wide camera.

For human journeys call `inspectFraming(camera,renderer.domElement,crownWorld,[leftSoleWorld,rightSoleWorld])` from backend-factory/spatial after updating matrices each frame. Use actual world-space Vector3 landmarks derived from the posed rig. Frame the body at 65–80% of canvas height with safe margins and check on resize. In check.mjs call `await capture("subject-full")` at the opening and `await capture("subject-action")` at the full-body gesture on desktop and phone. The helper verifies projected height and visibility at both. Then capture the close contact and server sequence separately. Review screenshots for obstructions and scale.

## Visual acceptance

In check.mjs seek to and capture the user gesture, a real internal decision, a mutation, the return, and distinct outcomes. Name representative shots subject-contact, backend-decision, backend-write, outcome-<variant>. The helper compares those canvas screenshots for exact duplicates. Also assert model state at each transition, including reverse seeks and a changed branch. Inspect the images. Fix visible intersections, occlusions, flat stand-ins, missing transitions and unconvincing anatomy before delivery. Never change source facts to make a better shot.
