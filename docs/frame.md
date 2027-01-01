# The Frame

The screen presentation and adjustable front-mat drawing are ready for a test fit. A display, its support and the final enclosure remain hardware choices. The front mat is a decorative mask for the screen.

## Try the display first

Open the built HTML file on the intended screen. Select **Portrait → Frame settings**, choose a display and press **Start display**. The artwork stays square at the centre of the screen. On a wide monitor the unused areas are black. Move the pointer to bring back the exit control or press **Esc**. Press **F** from the normal interface to show the exact current view including a custom picture.

For a dedicated browser startup page, append one of these fragments to the address and reload. On startup the app uses the included portrait. The browser may require an explicit fullscreen gesture or its own kiosk settings to hide the window border. Use a full-screen browser with no toolbars before measuring the image.

| Address suffix | Presentation |
| --- | --- |
| `#frame=clock` | Follow the device clock in Classic |
| `#frame=tour` | Repeat one day every minute |
| `#frame=silver` | Show the field two seconds after midnight. Glints respect reduced motion |
| `#frame=age` | Repeat nights 0 through 32 at a four-night half-life |

To use a personal picture, open it through **Portrait** and start the display in that session. The app stores no pictures across launches.

## Fit the opening

1. Measure the illuminated rectangle in millimetres, excluding the device bezel. Enter the width and height under **Portrait → Frame settings → Size a physical frame mat**.
2. Set the border outside each screen edge and the amount of image you want hidden under each side of the square aperture. Size the border for the actual device and the intended support.
3. Download the SVG and check the imported dimensions in millimetres. Print on paper at actual size, tiling if needed. Cut the opening in the paper and centre the template over the full-screen artwork. Check the visible corners, lower edge and any camera or control cutouts your hardware will need.
4. Revise the dimensions after fitting. The SVG groups the optional blue decoration under **engrave** and the two red outlines under **cut**. Check layer assignments and use the fabrication shop’s material and kerf settings. The drawing contains nominal dimensions with no compensation.

| Example measurement | Value |
| --- | --- |
| Active screen | 240 × 150 mm |
| Outer border per side | 15 mm |
| Overlap per side | 2 mm |
| Overall mat | 270 × 180 mm |
| Opening | 146 × 146 mm |
| Opening origin from upper left | 62 mm right, 17 mm down |

The example is adjustable. The centred aperture has side length equal to the shorter illuminated side minus twice the overlap. Its alignment assumes a square-pixel display and a browser covering the whole active screen. The drawing does not specify a back panel, mount or load-bearing hardware. Verify the actual fit before fabrication.
