# AMRouter

Design additively manufactured manifolds in the browser. Place your valves and ports, press Run, and get smooth channels, a printable body and CAD files.

![Three valve block with 12 channels](docs/three-valve-body.png)

AMRouter is made for metal laser powder bed fusion (L-PBF). It finds short, smooth channel paths that keep their distance from each other, then builds a body around them that prints without support structures outside the part.

It is plain HTML and JavaScript. There is nothing to install, no server and no build step, and your design stays on your computer. Everything it needs is in this folder, so it also works offline.

## Start

Press **Code > Download ZIP**, extract it and open `index.html` in Microsoft Edge or Chrome. A valve block opens as the first example. The tool has been tested in Edge; other browsers are untested.

1. **Part.** Pick the material and the build direction, and set the space the part may use. You can also import an STL envelope.
2. **Valves and channels.** Place a valve interface, then connect its ports. Click a face to add a port.
3. **Routing rules.** Set the priority, the overhang limit and the bend radius. The defaults suit most parts.
4. **Body.** Set the minimum wall and the mounting bolts.
5. **Check.** Read what passes and what needs attention, with the pressure loss of every channel.
6. **Export.** Save STL, 3MF, STEP and a report.

Nothing is calculated until you press Run.

## What it does

| Routed channels | Section view |
| --- | --- |
| ![Channel paths](docs/three-valve-paths.png) | ![Section through the body](docs/valve-block-section.png) |

- Routes all channels together. Channels can branch from each other or be linked.
- Has valve interfaces for ISO 4401-03 (NG6) and ISO 4401-05 (NG10), and lets you define your own bolt pattern.
- Keeps channels clear of bolt holes and threaded ports.
- Grows ribs only where the underside needs them, sized from the minimum wall.
- Rounds inner corners and fills narrow gaps, so the part has no thin slots.
- Adds port flanges, a base plate and mounting bolts.
- Leaves large thread holes on side faces solid, because their roof would sag, and lists them for drilling.
- Measures wall, overhang, open edges and crossing triangles on the finished mesh. A ball as wide as the minimum wall must fit everywhere; thin spots are filled, and any that remain are listed and shown in red.
- Estimates pressure loss from friction and bends.

## Limits

Read these before you make a part.

- There is no strength, pressure or fatigue analysis. You are responsible for the minimum wall and for testing the part.
- Pressure loss leaves out entry, exit and junction losses. It is an estimate, not a flow simulation.
- Check valve patterns, bolt sizes and thread depths against the data sheet of your valve. The thread depths are editable starting values, not taken from a standard.
- The STEP file has the channels, flanges and centerlines. The full body with ribs is a mesh, in STL and 3MF.
- Mounting bolts go through the base plate, so they are always on the build plate side.
- The thickness check finds places that are more than about 0.4 mm too thin. Smaller shortfalls can pass.
- A notch of about one mesh step can remain where a flange side meets the base plate.
- In some designs the body touches itself along an edge. Check shows this as "pinched edges"; run the body again with a slightly different resolution or smoothing.
- No part made with this tool has been printed and pressure tested yet.

## How it works

The router searches a 3D grid for each channel, then improves all paths together under rules for spacing, bend radius and slope. Several searches run in parallel and the best result is kept.

The body starts as a distance field around the channels, ribs, flanges and base plate. Narrow gaps are closed with a shape that has a pointed roof, so the fill supports itself. The surface is then meshed and smoothed, with bores, port faces and bolt holes held to their exact shape.

| File | Content |
| --- | --- |
| `index.html` | Interface, 3D view, checks, STL, 3MF and report |
| `cozucu.js` | Channel router |
| `govde.js` | Body builder |
| `step.js` | STEP export |
| `model.js` | STL envelope import |

Names and comments in the source are in Turkish. Translating them is a welcome first contribution.

## Tests

The tests need Node.js 22 or newer.

```sh
node tests/test.cjs
node tests/test-govde.cjs
node tests/test-model.cjs
node tests/test-step.cjs
```

## Credits

Built together with Claude, Anthropic's AI model, in Claude Code.
