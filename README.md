# DORIAN · A quantum portrait

A portrait dissolves into interference, turns upside down at noon and returns at midnight. One day on the clock represents a full quantum revival in a two-dimensional square well.

![Five moments in an undisturbed day, from the original portrait through interference and reflections to a full revival](docs/revival.jpg)

## Run it

Download the repository and open **index.html** in a browser. The file includes the artwork, interface and solver. You can take it offline or copy it to a different computer.

- **Play** compresses a day into one minute by default. The short tours slow down around the revivals.
- **Local clock** follows the time on your device. Press **C** followed by **F** to turn your screen into a portrait clock.
- **Portrait** lets you try a different image or export a PNG. Your image stays in the browser for the current session.
- **R** restores the undisturbed state at midnight. **Esc** exits the full-screen view.

## An experiment in three clicks

Choose **06:00**, press **Observe**, then jump to **24:00**. The portrait that returns depends on the position measurement. Press **Undo** to compare it with the undisturbed portrait at the same hour.

## How it works

Grayscale brightness sets the initial wave amplitude, which is normalized with a flat phase. The solver decomposes the portrait into standing waves on a grid of 511 × 511 interior points. Each mode evolves independently according to the Schrödinger equation.

$$
\psi(x,y,t) = \sum_{m,n} c_{mn} \sin(m\pi x/L) \sin(n\pi y/L)
\exp\left[-2\pi i(m^2+n^2)\frac{t}{T}\right]
$$

Here $L$ is the side of the square and $T$ is the revival period. At $t=T$, all modes regain their initial phases. At $T/2$, the portrait appears rotated by 180°. The silver tones show wave amplitude magnitude with soft highlight compression. Squaring the magnitude gives the probability density.

**Observe** samples a position with Gaussian uncertainty of 8% of the frame width per axis. The solver localizes and normalizes the wavefunction, then evolves that new state. **Undo** recalls the original state kept in memory. Watching the simulation alone leaves it undisturbed.

## Development

The source and the ready-to-open build are both tracked. Editing requires only Node.js, with no package installation. Run these commands from the repository root after changing the source.

```sh
node checks/verify.cjs
node build.cjs
node build.cjs --check
```

| Path | Contents |
| --- | --- |
| `src/well.js` | Square-well solver and orthonormal discrete sine transforms |
| `src/clock.js` | Time controls, display mapping, photo import and measurement |
| `src/page.html`, `src/gallery.css` | Interface template and styles |
| `art/` | Generated portrait, carved frame and wallpaper |
| `checks/verify.cjs` | Numerical checks against direct mode sums, probability conservation, reflection symmetries and revivals |
| `index.html` | Standalone browser build produced by `build.cjs` |

The five portraits above come from the simulation. The 24-hour time scale is an artistic choice.
