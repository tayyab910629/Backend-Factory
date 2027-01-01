# Mechanical staging

## Design for this checkout

List the initiating action, input artifact, guards, transformations, side effects, outcomes and related source anchors. For each significant operation choose a mechanism whose physical behavior demonstrates it. A constraint could align two keyed profiles, a conditional could switch a track, an atomic update could lock and index a drum. These are examples, never a mandatory line of machines. Use the product domain for silhouette, materials, gauges and the payload. Omit unrelated hardware. Do not invent code paths to justify a prop.

Open on one cohesive hero assembly in three-quarter view. Let a real lever, dial or gate initiate the modeled action with keyboard and pointer equivalents. Follow a recognizable payload in 3D through each meaningful transition. Pause in a cutaway at decisions. Show the selected route moving while alternatives stay locked, make the write visible, then return the result to the input mechanism. The user should see why different inputs lead to different outcomes. Keep status, inspector, selected branch and scrubbing synchronized. Allow orbit, zoom, replay and reset.

## Craft

Give each mechanism an identifiable silhouette and an operating principle. Use beveled castings, machined edges, shafts seated in bearing housings, fasteners, collars, guides, transparent covers where useful, enamel and brushed metal, small engraved identification and clear status indicators. Use restrained accent colors from the checkout. Ground every component. Align contact points, couple rotating assemblies by ratio, prevent collisions, and animate acceleration, engagement and settling only when the operation runs. Avoid identical modules, flat signs as substitutes for moving parts and arbitrary spinning gears. Use soft contact shadows, broad reflections, rim light and readable contrast. Frame the working assembly prominently at desktop and phone sizes.

## Show the code running as a model

Trace one actual request from its entry point to its final observed state. Derive objects and controls from the read/write operations, guard conditions and event sources in this checkout. No universal network diagram. Give the viewer a working spatial cutaway of the feature. Keep a recognizable artifact in motion from one operation to the next, entering and leaving physical ports. Show the selected path opening and the alternative staying inactive. Animate the affected data in place, including what stays unchanged on failure. A reader hiding the prose should still see where work goes and what changes. Use readable, physically mounted labels with plain terms. Keep long identifiers in the inspector.

During backend playback, move the camera alongside the same recognizable 3D request artifact as it physically travels between distinct operations. Show a close-up of the condition being evaluated and which route actually opens. Model each meaningful state mutation, response and alternative with its own spatial action. A fixed board with changing labels or counters alone is insufficient. Show the transfer back to the input mechanism.

Follow actual calls and meaningful boundaries. Do not invent servers or queues. Differentiate immediate replies from later events. Give asynchronous delivery a new point of origin and show what reconciles the state. When a retry exists, re-enter its real handler and follow shared operations again. Let controls exercise supported alternate paths all the way through. Expose which guard, operation, stored value and source line explain the current beat. Clearly distinguish illustrative values from repository defaults. Keep the scene, controls, text and accessible status synchronized on time jumps and branch changes.

## Optional geometry helpers

With scripts/experience.mjs use `import { profile, joint, span, passage } from "backend-factory/spatial"`. Write original assets in your draft. Helpers take Three.js vectors in a common parent space.

- `profile([[y, radiusX, radiusZ, centerX, centerZ], ...])` returns a closed BufferGeometry. Use positive radii, increasing heights and optional offsets, for example a garment with a narrower waist and sloped shoulders. For a limb, author along Y from −0.5 to 0.5.
- `joint(shoulder, wristTarget, elbowPole, upperLength, lowerLength)` returns {middle, tip, miss}. The pole is a point on the desired bend side. Offset the target for hand length. Keep miss near zero by positioning the actor within reach. Use `span(mesh, start, end)` on each unit-height segment.
- `const move = passage([exit, bend, entry])`, then `move(object, progress)` follows a smooth 3D path with local +Z pointing forward. Anchor the path to the geometry. Keep paths clear of unrelated objects.


- For meshing gears import {gearPair} from "backend-factory/mechanics". const drive=gearPair({teeth:[24,14],pitch:0.04,depth:0.085,material}); parent.add(drive.group); drive.turn(angleInRadians). Pitch here is module (pitch diameter divided by teeth). Local shafts point along Z, the first at zero, second along +X. Add real axles through the bores and couple the motion to the actual operation. Use only if relevant.

## Fabrication and studio

Design around a dramatic moving centerpiece. Sketch the actual mechanical power path before coding. Give the machine vertical mass, a cast frame with openings, recessed panels and an exposed transmission. Separate foreground, core and rear structures. Aim for a compact bench instrument filling roughly 75–90% of the available width at rest. Use a close three-quarter product camera and offer a detail shot of the inner mechanism. Let the camera settle before each important movement. Never let the background compete with the machine.

Use the helpers below from backend-factory/mechanics or implement equivalent detail. They supply components only. Invent the assembly, payload, linkages, scale and interaction from the code every time.

- Call studio(renderer, scene, new THREE.Vector3(x,y,z), boundingRadius) once after creating the renderer. It provides an offline reflection environment, warm key, cool rim, filmic response and fitted soft shadows. Enable castShadow and receiveShadow on relevant meshes, add a grounded receiving surface, contact occlusion under brackets, and inspect metal highlights. Keep display textures readable with toneMapped:false. Use RoundedBoxGeometry from three/addons/geometries/RoundedBoxGeometry.js for cast or milled housings. Vary bevel size by part. Use enamel, contrasting satin metal, polished edge bands and dark rubber sparingly.
- Expose a purposeful gear train. gearPair has involute flanks and relief holes on larger wheels. Call fitHubs(drive,depth,steel,brass) once with the same gear depth to add shafts and stepped caps. Mount shafts through the backing plate and clear the rotating envelope. Use socketBolt(radius,steel) on actual mounting faces, +Z outward. Add small scale cues like bearing races, lubrication lines with collars, graduated witness marks, knurled rims and rail end stops where appropriate.
- Link the gear to an output. sliderCrank(crankRadius,rodLength,angle) returns {pin,slide,stroke} in local XY with dimensionless stroke 0–1. Place a pin on a solid crank disc, connect pin to slide with span on a unit-height rod, and mount the translating part on parallel guides along Y. Offset the rod plane beyond hubs, join with axles. Use the same absolute angle for the gear and crank. Alternatively design a cam, escapement or indexing mechanism appropriate to the code. Show the driven part actually contacting the payload. Tie travel and drum rotation to distance. Keep teeth engaged, pause under load, settle on release. No idle rotation implying real activity.
- Make close details legible at normal zoom. Keep names short and mount them in separate unobstructed areas. A large label cannot stand in for geometry. Use a coordinated rhythm of acceleration, deliberate dwell and release. Preserve the viewer's manual camera controls.

## Verification

Capture machine-detail from a second angle at working load. Inspect the opening, detail and mid-stroke images for disconnected parts, intersecting linkages, blown highlights, floating bolts, cropped geometry and empty space. Compare the actual moving geometry across two times. Refine and rerun before delivery if the mechanism reads as a schematic or the payload jumps.

In check.mjs capture machine-overview, machine-action, backend-decision, backend-write and outcome-<variant> where applicable. Assert a moving part's actual transform changes with time, a blocked operation leaves protected data unchanged, and seek and replay restore the correct pose and data. Test real controls including alternate outcomes. Inspect all renders at both sizes for mesh clipping, unsupported parts, obscured text and framing. Correct and rerun before delivery.
