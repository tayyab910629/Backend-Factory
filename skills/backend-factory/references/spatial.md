# Mechanical staging

For general subjects and traces, the corresponding mode guide overrides any repository-specific choreography below. Use relevant craft techniques only. Never impose an artificial request, server or code path on a general explanation.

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

## Surface finishes and assembly review

Use finishes, sprungGuide and hardLine from backend-factory/mechanics as applicable. These are independent fabrication tools, never a prescribed layout. Derive the physical metaphor from the feature. Use real depth on all sides. Avoid a thin panel with a gear stuck on it, primary plastic boxes, printed counters as the only effect, or a row of unrelated stations.

- const m=finishes({paint:bodyColor,accent:trimColor,unit:1}); unit is a typical wheel diameter in world units. Share m.paint and m.accent for clear-coated enamel, m.steel for brushed shafts, m.graphite for dark castings, m.brass for precision interfaces and m.rubber for seals. Use UV-bearing geometry. Balance dark recesses against soft edge highlights. Prefer desaturated body enamel derived from the theme, with saturated colors limited to working controls. Keep the brightest area on the mechanism. Use studio lighting and a soft, grounded contact shadow under the base. Mount nameplates on small recessed bezels, away from moving parts. Keep text horizontal and readable, avoid giant lettering.
- For a spring-loaded mechanism use const g=sprungGuide({radius:r,length:h,travel:d,materials:m}); parent.add(g.group); g.compress(t). Local +Y, h-d > 4*r. The sliding carriage center is at h-d*t for t in [0,1]. Attach an actual driven part at the carriage or span a crosshead between matching guides. Match travel exactly to the crank stroke when connected. Mount both feet firmly. Show force and return.
- hardLine([start,...bends,end],radius,m.brass,m.graphite) returns a swept tube with hex compression fittings. Supply Vector3 points in a common frame with straight approaches at least four radii long. Seat both ends on visible ports. Use formed lines for relevant signal, pressure or power links. Use physical couplings for torque.
- Build at three scales. Large shapes reveal a single recognizable process. Mid-sized parts expose at least two coordinated stages of mechanical motion, their supports and the path between them. Close details reveal seams, fasteners, edge radii, shaft retainers, alignment marks and a plausible finish even in a paused close-up. Use repeated details in measured patterns. Keep open space around the moving payload.
- Inspect the actual rendered entrance, an oblique reverse view, a close-up at maximum load and the reset. Check that the assembly has a back, that actuator ends engage their loads and that a changing value visibly moves its associated part. Correct flat lighting, plastic-looking metal, missing contact shadows, unexplained gaps or impossible collisions. Avoid hiding a flaw by cropping the view. Keep the generated image behind the model.

### Finish the whole instrument

Use the following helpers from backend-factory/mechanics to bring the outer surfaces to the same standard as the gear train.

- casting(width,height,depth,m,{vents:6}) builds a two-part metal housing with a gasket, brushed lip, corner screws and optional louvres. Local +Z is the front. Omit vents on mounting faces. Use for proper enclosures, with separate backbone, side cheeks and bolted bearing mounts. Expose power transfer between assemblies. Use real depth, varying silhouettes and at least one side detail visible in the opening view.
- milledDrum(radius,depth,m) produces a turned dial or roller with knurling and a brass boss, axis Z. Seat it on a shaft and link rotation to the mechanism. Add markings or an eccentric as appropriate. Do not hide the gear teeth.
- contactPatch(width,depth,opacity) returns a soft elliptical occlusion plane facing +Y. Position it just above the receiving plane, centered under each mount and under the base, extending beyond the contact footprint. Use dark seals at joints. Avoid bright gaps and any suggestion of floating. Render a real matte bench or continuous surface to the viewport edges beneath the machine. Avoid a second floating rectangular slab. Use the generated backdrop only in the distance. Match the horizon, darken the background if distracting and keep the key light raking across surfaces. Enable shadow casting and receiving on supports and bench.
- Review the opening pose at normal zoom. Are there distinct materials on the main housing, a convincingly grounded chassis, detailed supporting structure, a legible drive, layered working faces and a path to the result? Check the actuator actually operates the load. Where only a plain primitive, isolated gauge or flat disc is visible, refine the construction. Avoid dense text on moving objects and heavy condensed text on the surrounding page.

## Product photography

For standalone objects use studio with the actual center and bounding radius. Start with its calibrated illumination alone. Avoid extra ambient light washing out curved edges. Use a three-quarter view revealing both the working face and substantial side depth. Preserve color on top faces. If enamel reflects a white strip across most of the surface, adjust the camera, environment rotation or finish and check again.

Import studioFloor from backend-factory/mechanics. Add `const floor = studioFloor(width, depth)` to the scene at the center of the assembled support footprint, Y at its lowest contact. Dimensions are the base span along X and Z. This two-layer soft shadow replaces the opaque bench and central contactPatch above. Use a luminous seamless backdrop behind it. For an open frame use smaller contacts at the feet. Do not enable receiveShadow on the floor. Reposition the floor when its support moves away. Keep the floor out of fit calculations.

Use m.cast on textured structural faces, m.steel for satin machined surfaces and m.polished on narrow turned lips, bearing journals and chamfers. Place a real bevel between faces to catch moving highlights. Pair a bright machined edge with a darker inset or gasket. Keep a few large uninterrupted metal surfaces. Use graphite for contrast and restrained enamel as the focal color. Avoid flat gray primitives and bright white clipping. Check that a curved shaft reflects both a bright strip and dark surroundings, the floor shadow fades softly, and the back of the assembly stays readable at a second angle.

### Camera audition and rotating detail

Before settling on the opening view render at least three candidates at a common working phase. Try both ends of the long axis. For a horizontal mechanism start around 30–42 degrees off the working face and 17–26 degrees above it, adjusting to the object. Use orthographic or long-lens perspective. Judge the images for depth, clear overlaps, visible upper surfaces and the amount of useful information on the near end. Favor the end with a substantial working face showing its concentric connections. Avoid nearly frontal views that flatten the body into a rectangle or hide a transmission edge-on. Leave clearance around the full swept silhouette. Choose the best pose for opening and reset, with a separate reverse view and a close inspection of the drive. Retain the candidate images in the draft for review.

On exposed rotary power paths, distinguish the continuous axis, offset pins, load-bearing webs, radiused counterweights, split bearing caps, paired fasteners, shoulders and thrust faces wherever physically present. Derive repeated positions from the shared station pitch and phase. Keep caps and bolt heads on their moving member. Show the narrow gaps and exactly where the polished bearing surfaces meet the dark cast body. A row of disks or straight slabs cannot explain a balanced offset drive. Inspect it mid-travel in close-up and with surrounding parts removed.

Use these tools from backend-factory/mechanics when applicable. Both return centered groups with local axis +Z. Rotate the parent to match the model.

- `journal(radius,length,m)` makes a turned bearing land with recessed relief grooves and polished shoulders. End faces are at ±length/2. Allow up to 1.12 times the radius for shoulder clearance.
- `balanceWeb(throwRadius,thickness,m)` makes one beveled counterbalanced cheek. Main center at origin, offset pin center at (0,throwRadius,0). Use mirrored pairs straddling the moving link, join them with the actual pin, and connect adjacent sets through supported main journals. Rotate the complete set around the common axis with its own phase. Match pin radii to the seats (about 0.28 times throwRadius). Check clearances over a full turn.

Keep metallic glints narrow. Let broad satin faces carry a gradient with a clear dark reflection between bright edges. Review a paused crop for clipped white top faces, missing bevels, featureless shaft ends and repeated flat highlights. Rotate scene.environmentRotation.y slightly to move a reflection off a critical face before increasing light levels.

## Precision assembly

Design the opening silhouette, transmission and close-up together. Lay out mating axes, station spacing, clearances and a common phase first. Derive repeated stations and their individual timing from those dimensions. Trace the load through a supported input, working members and output. Give secondary drives real connections and ratios. Expose the interior by cutting away the near shell while retaining far walls, webs and section thickness.

At normal zoom show a distinct cover, structural body and foundation where appropriate. In close-up finish the connections on both sides. Add machined seats, shoulder steps, fillets, seals, washers, recesses, ribbing and fasteners where each has a job. Differentiate satin cast metal, turned highlights, dark elastomer and enamel. Check the backs and hidden mating surfaces in the separated pose. Keep fine details attached to their owning part. Share geometry and materials for repeats.

For a separable machine, provide a named, keyboard-operable parts list with individual reversible toggles and a prominent **Explode all** that works even after individual selections. Provide **Reassemble all** from every partial or full state. Separate every major family along meaningful extraction axes with staggered, eased travel. Leave clear space between projected silhouettes. Fit the camera to both poses with margin, preserve orbit, freeze the drive during inspection and restore the prior run state on return. Explain the selected part's function. Keep controls accessible on narrow screens.

From backend-factory/mechanics import these generic tools as appropriate.

- `flange(outerRadius,boreRadius,depth,boltCount,bodyMetal,fastenerMetal)` creates a stepped hollow mounting ring, axis +Z, rear at zero, with recessed bolt seats. Match its bore to the shaft.
- `const rack=assembly(root)`. Create a dedicated mount for each part via `const mount=rack.part(id,[dx,dy,dz])`, then mount.add(yourGroup). Offsets are in root space. Put rest poses and drive animation on children. Use rack.toggle(id), rack.all(true) and rack.all(false). Call rack.update(elapsedSecondsSinceLastFrame) every frame even when paused. rack.active includes return travel, rack.selected(id) gives the target state and rack.full means all targets selected. Register outside parts first for reverse assembly order.

In check.mjs click one part, add another, explode all from partial, then reassemble. Assert real world displacements and exact return at the same phase. Check interruptions, paused state and resumed motion. Inspect exploded desktop and mobile captures and a close-up of an exposed joint. Correct overlaps, clipped extremes and detached hardware.

## Verification

Capture machine-detail from a second angle at working load. Inspect the opening, detail and mid-stroke images for disconnected parts, intersecting linkages, blown highlights, floating bolts, cropped geometry and empty space. Compare the actual moving geometry across two times. Refine and rerun before delivery if the mechanism reads as a schematic or the payload jumps.

In check.mjs capture machine-overview, machine-action, backend-decision, backend-write and outcome-<variant> where applicable. Assert a moving part's actual transform changes with time, a blocked operation leaves protected data unchanged, and seek and replay restore the correct pose and data. Test real controls including alternate outcomes. Inspect all renders at both sizes for mesh clipping, unsupported parts, obscured text and framing. Correct and rerun before delivery.
