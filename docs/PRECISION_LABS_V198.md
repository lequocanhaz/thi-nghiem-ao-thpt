# Venturi precision bench v199

`#lab/venturi` now uses the same bright classroom room, layered grey workbench, front-facing 3D camera and touch-friendly interaction style as the Rutherford, Energy, Capacitor and Ohm benches. The other labs are unchanged.

## Apparatus

- Acrylic Venturi tube with wide sections, throat, three labelled pressure taps and stainless split clamps.
- Five-limb reference manifold and a connected U-tube differential manometer with graduated scale. The red and blue active limbs follow the two selected pressure hoses.
- Water priming reservoir, flow-regulator valve, pump/zero/prime controls, aluminium registration rails, fasteners and rubber feet.
- Raised live Bernoulli graph with a readable Vietnamese/English label and an inspectable 3D scene.

The layout follows the teaching apparatus shown by [Armfield F1-15 MKII](https://armfield.co.uk/product/f1-15-bernoullis-theorem-demonstration/) and [TecQuipment H5](https://www.tecquipment.com/venturi-meter). Their product photographs were used as a geometry reference only. No third-party image is bundled in the site.

## Interaction and model

Students fit the tube, prime it, drag the red and blue manometer hoses to A/B/C, zero with the pump off, start the pump and read the signed pressure difference. Invalid order, two wide taps, missing hose, stale zero or an unprimed tube blocks a reading. Changing the ratio, speed or hose connection invalidates the zero.

The measurement keeps the existing v1 session key and columns. It uses

`v_throat = (S_wide / S_throat) · v_wide`

and

`p_wide − p_throat = ρ (v_throat² − v_wide²) / 2`.

Reversing the hose pair reverses both the pressure and signed water head. Saved sessions and CSV/JSON export remain compatible.

## Checks

- `node --check dist/l3/fluid-instruments-three.js`
- `npm run check -- venturi`
- Browser verification is run only for Venturi at 1366, 390 and 320 CSS px with Chrome WebGL/SwiftShader. It covers 3D load, fit/prime, hose drag, zero, pump, reading, reload and local session preservation. The two small widths are simulated touch contexts, not physical phones.
