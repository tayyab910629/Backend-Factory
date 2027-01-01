# Drawing a source walkthrough

Use a private Node .mjs authoring file next to the draft. Import from the installed skill with a file URL (on Windows, file:///C:/...). Build a fresh studio per step and write its SVG alongside the draft. Only the finished SVG travels with the documentation.

## Composition

Sketch each chapter as a subject, a verb and the visible result. Choose objects native to the feature. A time window might open a shutter on a ring of marks. Restoring a file could lift a missing sheet out of a layered archive and slide it into its original position. Invent the subject from this checkout. If you remove every label, a reader should still recognise both the object and the action.

Vary the camera and silhouette between chapters. Start with the reader's action in context, cut closer to the mechanism at decisions, then show the effect on the original subject. Keep shared objects recognisable by colour and proportion. Success, refusal and waiting have different physical results. Use only states supported by evidence. Avoid invented amounts, identifiers, timestamps and measurements. Mark symbolic scale explicitly when it could mislead.

## People operating controls

Find the first choice the person actually makes by following the UI handler through its guard, state update and next call. Reserve separate shots for distinct supported outcomes before allocating space to implementation details. If two handlers only hand off the same action, cite the meaningful one. Never show both branches as consecutive successes.

Author the protagonist and recurring device once in the private scene module. Reuse the same proportions, garment palette, face paths and device coordinate frame across shots. Define the control rectangle in screen-local coordinates and project its centre through the same transform as its label. Use that projected point as the fingertip target. Keep the shoulder fixed, solve the elbow from the upper and lower arm lengths, and move the wrist along an eased arc. Reframe or shift the device if the target is out of reach. Trigger the control change on contact, then release the finger so the resulting state stays visible.

Render at rest, approach, contact, release and final hold. Check the fingertip against the control bounds, the label against the screen edges and other text, and the face against foreground objects. Inspect the results on a narrow viewport too. Repair the source geometry and render again when a check fails. Verify every displayed value against the cited code. Use a descriptive label when the value is only available at runtime.

## Browser checks

For a custom SVG use `<metadata id="experiment">` containing the base64 of UTF-8 JSON `{prompt, states:[{label,detail},…]}` and sibling `<g data-option="0" display="inline">` and `<g data-option="1" display="none">` layers. The guide switches their display and replays the motion. Use separate numeric animation IDs for timed parts.

Use `data-fit` on text for its maximum local width. Use `data-tip` on a small contact surface and `data-target` with the same value on its destination. Put `data-at` on the tip as the fraction of the total duration when it touches. For a free rigid part only, opt into correction with an unanimated outer `<g data-align="">` containing the motion and one tip. The finishing pass shifts that wrapper by up to 24 local units to centre the contact. Keep attached limbs and hinged assemblies on their shared pivots and fix their geometry in the authoring code. Corrections affect the output and are logged. The draft stays unchanged.

## Studio API

All drawing methods append in call order. Paint distant parts first, then nearer parts. Units project to SVG pixels. The origin is at (310,269) in a 620 by 456 frame. X moves down-right, Y down-left, Z straight up. A centred 300 by 210 base fits with room above for 150 high objects. Use a 30 px safety margin through the entire movement. Colours use six-digit hex. The built-in palette has ink, steel, pearl, sea, brass, signal and coral.

- box(x,y,z,width,depth,height,colour,cornerRadius=3) starts at the far top-left footprint corner, bottom z. Stack the next piece at z+height.
- tile(x,y,z,width,depth,colour,radius=0) paints a flat marking. flat(x,y,z,svgMarkup) places trusted inline geometry on a horizontal plane.
- disc(x,y,z,radius,height,colour,ribs=0) stands a cylinder on its centre point at base z. bolt(x,y,z,radius=2.6) sits on a surface.
- line([[x,y,z],...],colour,width=1) connects actual points. Draw wide dark then narrower light strokes for a sleeved cable.
- label(x,y,z,text,size=14,colour,face) centres a short engraving on front (y+depth), right (x+width), top, or screen. Keep explanations in the guide. Use sizes 16–22 for important words.
- point(x,y,z) returns projected [x,y]. put(trustedSvgMarkup) adds custom paths, figures or hardware in projected space. Keep raw SVG self-contained. Never inject repository strings as markup.
- motion([dx,dy,dz],draw,{duration,delay,loop}) paints the final pose using draw(), starting at the given relative offset. Times are seconds. Default is one eased movement into place. Loop alternates back and forth, useful only for reversible actions. Use separate groups for cause and effect, and settle in under four seconds. The frame stays readable with reduced motion.
- svg({title,origin:[310,269],scale:1}) returns finished artwork. Set scale below 1 to zoom out. Keep the same frame for connected steps.

## Directed actions and interaction

Build a small world with foreground, middle and background at different heights. Use connected parts in the same space. Fill roughly 75–90% of frame width with the subject. Raise a substantial silhouette above its base. Show spatial context in the opening shot and at least one extreme close-up of an important mechanism. Where a person initiates the feature, show that interaction physically. Draw the relevant human gesture, tool or activity with custom paths. Use functional microdetails such as stitching, edges, guides, recesses, lens reflections or markings to establish scale. For every large part, draw how it is supported, connected and operated. Place indicators on a real surface or bracket. Give people articulated limbs, clothing and a task, with hands reaching the relevant control. Avoid floating checkmarks, oversized status icons, empty cabinets and scattered plinths. Use a motivated light source. Keep informative contrast in shadow.

The studio also exports these methods on each instance. Call them in paint order.

- shell(x,y,z,width,depth,height,colour,radius=8) builds an enclosure with a service seam, gasket and inset fasteners. Use only for manufactured housings at least 42 × 42 × 10. vent(x,y,z,width,count,pitch=5) cuts a row of visual slots on a top plane. Add appropriate inputs, outlets, wiring, service details and physical controls. Never leave a large blank face on an instrument.
- shadow(x,y,z,rx,ry,opacity=.64) paints a soft contact ellipse on a receiving surface. Add it immediately before the object. Let a resting part cast a tight dark shadow.
- orb(x,y,z,r,colour) shades a sphere. lamp(x,y,z,r,colour,lit=true) adds a lens, seat and light spill.
- tube([[x,y,z],...],width,colour,bend=12) rounds a continuous solid path with highlights. Use for handles, rim trim, flexible lines, body contours and structural frames. Terminate it in real sockets.
- travel([dx,dy,dz],draw,{duration:1.6,delay:0,lift:0,turn:0,pivot:[0,0,0],bounce:0,loop:false}) eases a group from its offset to its drawn position. Lift adds arc height. Turn starts at the specified degrees around the projected pivot and settles at zero. Bounce adds a small damped landing. Keep lift and bounce zero for constrained mechanisms. Use timing based on travel distance. An impact should trigger a second action only after contact. Never spin the whole scene.
- choice(prompt,states) places one inline experiment per frame. Each state has label (up to 32 characters), detail (up to 240 characters) and draw (callback painting a complete alternative or just the changing parts). All shared artwork drawn before choice is behind the states. Anything drawn afterwards is in front. The first state is the default and Markdown view. The viewer adds buttons and an accessible explanation. Clicking a choice animates the selected state. No executable agent code ships. Use a real condition in the referenced implementation. Show the actual change in geometry or movement and explain why. Distinguish a separate event from an immediate consequence.

Example of the API for a hypothetical mechanical limit:

```js
const {choice,box,travel,lamp,svg}=studio()
box(-100,-35,0,200,70,12,p.steel)
choice('Can the carriage move?', [
 {label:'Latched',detail:'The stop blocks the guide.',draw(){
   box(0,-26,12,8,52,40,p.coral)
   box(-58,-24,12,58,48,20,p.ink)
   lamp(4,0,52,4,p.coral)
 }},
 {label:'Released',detail:'The carriage crosses the open joint.',draw(){
   travel([-100,0,0],()=>box(42,-24,12,58,48,20,p.ink),{duration:1.3})
   lamp(-80,0,12,4,p.signal)
 }}
])
```

## Technique sample

This small fragment demonstrates a sliding joint. Design your own assemblies for the feature.

```js
import {studio, palette as p} from './studio.mjs'
const {box,disc,bolt,line,motion,svg}=studio()
box(-126,-52,0,252,104,13,p.ink,10)
box(-122,-48,13,244,96,4,p.steel,9)
for(const y of [-34,34]){
  box(-105,y-4,17,210,8,6,p.ink)
  line([[-99,y,23],[99,y,23]],p.pearl,2)
  for(const x of [-115,115])bolt(x,y,17)
}
motion([-112,0,0],()=>{
  box(34,-43,23,52,86,10,p.sea,6)
  disc(60,0,33,18,9,p.brass,22)
  disc(60,0,42,11,2,p.ink)
  for(const y of [-32,32])bolt(60,y,33)
})
const drawing=svg({title:'A carriage settles on two guides'})
```

Layer structural parts, inset surfaces, readable active components and small fittings. Use one dominant accent. Hand-draw the defining silhouette, such as a human hand, tool or garment, when the basic solids cannot convey it. Avoid unrelated props, decorative machinery, grids of identical boxes and diagrams whose only action is a travelling dash.

## Review

Drag Inspect motion in the guide to inspect the parts throughout the action. Check the first frame, midpoint and settled state. Inspect at least one screenshot per composition. Look for hovering parts, cropped motion, reversed depth, false connections, tiny text and unrelated changes of position. Check that each action reveals something about the code. The review script flags common shortcuts using heuristics. A clear intentional repeat may be appropriate. Resolve warnings through better illustration or explain the specific exception. Never add invisible elements to satisfy a count.
