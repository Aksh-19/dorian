# DORIAN · A quantum portrait

A portrait dissolves into interference, turns upside down at noon and returns at midnight. One day on the clock represents a full quantum revival in a two-dimensional square well.

![Five moments in an undisturbed day, from the original portrait through interference and reflections to a full revival](docs/revival.jpg)

## Run it

Download the repository and open **index.html** in a browser. The file includes the artwork, interface and solver. You can take it offline or copy it to a different computer.

- **Play** compresses a day into one minute by default. The short tours slow down around the revivals.
- **Local clock** follows the time on your device. Press **C** followed by **F** to turn your screen into a portrait clock.
- **Portrait** lets you try a different image or export a PNG. Your image stays in the browser for the current session.
- **R** restores the undisturbed state at midnight. **Esc** exits the full-screen view.

## Either side of midnight

Open **Duality** and turn off **Silver currents**. One clock reads 23:59 and the other reads 00:01. Compare the faces. At every point they have the same brightness.

Turn the currents back on. Follow the glints around the jaw and hair. They travel in opposite directions. Press **Play** to advance both clocks by a minute. On the left the face comes back into focus. On the right it dissolves further.

**The Invisible** shows the current on a single portrait. Try the first few seconds after midnight, then choose **Full day** and jump to noon. With the original state the lines vanish at noon and midnight.

![The current two seconds, one minute and one hour after midnight](docs/currents.jpg)

| Mode | Shortcut | Experiment |
| --- | --- | --- |
| Classic | **1** | A complete day with an optional position measurement |
| Duality | **2** | Two undisturbed clocks sharing a 60-second dial. Playback takes 15 seconds |
| The Invisible | **3** | The current at a chosen instant. The first-minute dial stretches 60 simulated seconds over 20 seconds |

**M** freezes or resumes the glints. **R** resets the current view. **Classic** and **The Invisible** share a clock and measurement. When you open **The Invisible** for the first time at undisturbed midnight, it steps ahead two seconds to show the current. **Duality** keeps a separate clock and always uses the undisturbed state. Loading a new picture resets all three views.

## An experiment in three clicks

In **Classic**, choose **06:00**, press **Observe**, then jump to **24:00**. The portrait that returns depends on the position measurement. Press **Undo** to compare it with the undisturbed portrait at the same hour.

## How it works

Grayscale brightness sets the initial wave amplitude, which is normalized with a flat phase. The solver decomposes the portrait into standing waves on a grid of 511 × 511 interior points. Each mode evolves independently according to the Schrödinger equation.

$$
\psi(x,y,t) = \sum_{m,n} c_{mn} \sin(m\pi x/L) \sin(n\pi y/L)
\exp\left[-2\pi i(m^2+n^2)\frac{t}{T}\right]
$$

Here $L$ is the side of the square and $T$ is the revival period. At $t=T$, all modes regain their initial phases. At $T/2$, the portrait appears rotated by 180°. The silver tones show wave amplitude magnitude with soft highlight compression. Squaring the magnitude gives the probability density.

**Observe** samples a position with Gaussian uncertainty of 8% of the frame width per axis. The solver localizes and normalizes the wavefunction, then evolves that new state. **Undo** recalls the original state kept in memory. Watching the simulation alone leaves it undisturbed.

### Reading the current

For this real initial state, the wavefunctions one minute either side of a full revival are complex conjugates. Conjugation leaves $|\psi|^2$ unchanged and reverses the sign of the probability current

$$
\mathbf{j}=\frac{\hbar}{m}\operatorname{Im}(\psi^*\nabla\psi).
$$

The solver estimates the spatial derivatives with centred differences. For display, it averages the resulting vectors in 4 × 4 blocks, then applies a Gaussian filter with a width of 4.4 blocks (one standard deviation). The silver lines trace this smoother field in both directions from fixed seeds at one instant. Moving glints indicate direction. Their speed is illustrative and the lines do not track individual particles. **Animate flow** lets you freeze the glints while you study the field. The glints start paused if your device requests reduced motion.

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
| `src/current.js` | Probability current, smoothing, streamline integration and silver rendering |
| `src/views.js` | Paired clock times and portrait layers |
| `src/clock.js` | Time controls, display mapping, photo import and measurement |
| `src/page.html`, `src/gallery.css` | Interface template and styles |
| `art/` | Generated portrait, carved frame and wallpaper |
| `checks/verify.cjs` | Numerical checks against direct mode sums, probability conservation, reflection symmetries, revivals, phase gradients and reversal of the current |
| `index.html` | Standalone browser build produced by `build.cjs` |

Both image strips come from the simulation. The 24-hour time scale is an artistic choice.
