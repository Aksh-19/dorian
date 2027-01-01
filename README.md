# DORIAN · A quantum portrait

A portrait dissolves into interference, turns upside down at noon and returns at midnight. One day on the clock represents a full quantum revival in a two-dimensional square well.

![Five moments in an undisturbed day, from the original portrait through interference and reflections to a full revival](docs/revival.jpg)

## Run it

Download the repository and open **index.html** in a browser. The file includes the artwork, interface and solver. You can take it offline or copy it to a different computer.

- **Play** compresses a day into one minute by default. The short tours slow down around the revivals.
- **Local clock** follows the time on your device. Press **C** followed by **F** to turn your screen into a portrait clock.
- **Portrait** lets you try a different image or export a PNG. Your image stays in the browser for the current session.
- **R** resets the active view. **Esc** exits the full-screen view.

## Four ways to look

Open **Duality** and turn off **Silver currents**. One clock reads 23:59 and the other reads 00:01. Compare the faces. At every point they have the same brightness.

Turn the currents back on. Follow the glints around the jaw and hair. They travel in opposite directions. Press **Play** to advance both clocks by a minute. On the left the face comes back into focus. On the right it dissolves further.

**The Invisible** shows the current on a single portrait. Try the first few seconds after midnight, then choose **Full day** and jump to noon. With the original state the lines vanish at noon and midnight.

![The current two seconds, one minute and one hour after midnight](docs/currents.jpg)

| Mode | Shortcut | Experiment |
| --- | --- | --- |
| Classic | **1** | A complete day with an optional position measurement |
| Duality | **2** | Two undisturbed clocks sharing a 60-second dial. Playback takes 15 seconds |
| The Invisible | **3** | The current at a chosen instant. The first-minute dial stretches 60 simulated seconds over 20 seconds |
| Mortality | **4** | Compare 32 successive midnight revivals as phase coherence decays |

**M** freezes or resumes the glints. **R** resets the current view. **Classic** and **The Invisible** share a clock and measurement. When you open **The Invisible** for the first time at undisturbed midnight, it steps ahead two seconds to show the current. **Duality** keeps a separate clock and always uses the undisturbed state. Loading a new picture resets the clocks.

## Thirty-two nights

![Mortality at zero, four, eight, sixteen and thirty-two nights](docs/midnights.jpg)

**Mortality.** Leave the half-life at four nights. Press **Play nights** or select night 8. A quarter of the original coherence remains. Toggle **Show original** to compare the same face at the same time of day. Watch the shadows fill in as the highlights lose contrast.

### The Frame

Choose **Portrait → Frame settings** for a hands-free display. Choose local time, a one-minute day, moving silver currents or a loop through 32 nights. Press **Esc** to return. For a physical front mat, use **Size a physical frame mat** in the same menu. The [frame guide](docs/frame.md) covers the adjustable SVG, paper fit check and startup modes.

## An experiment in three clicks

In **Classic**, choose **06:00**, press **Observe**, then jump to **24:00**. The portrait that returns depends on the position measurement. Press **Undo** to compare it with the undisturbed portrait at the same hour.

## How it works

Grayscale brightness sets the initial wave amplitude, which is normalized with a flat phase. The solver decomposes the portrait into standing waves on a grid of 511 × 511 interior points. Each mode evolves independently according to the Schrödinger equation.

$$
\psi(x,y,t) = \sum_{m,n} c_{mn} \sin(m\pi x/L) \sin(n\pi y/L)
\exp\left[-2\pi i(m^2+n^2)\frac{t}{T}\right]
$$

Here $L$ is the side of the square and $T$ is the revival period. At $t=T$, all modes regain their initial phases. At $T/2$, the portrait appears rotated by 180°. The silver tones show wave amplitude magnitude with soft highlight compression. Squaring the magnitude gives the probability density.

In Classic and The Invisible, **Observe** samples a position with Gaussian uncertainty of 8% of the frame width per axis. The solver localizes and normalizes the wavefunction, then evolves that new state. **Undo** recalls the original state. Watching the simulation alone leaves it undisturbed.

### Reading the current

For this real initial state, the wavefunctions one minute either side of a full revival are complex conjugates. Conjugation leaves $|\psi|^2$ unchanged and reverses the sign of the probability current

$$
\mathbf{j}=\frac{\hbar}{m}\operatorname{Im}(\psi^*\nabla\psi).
$$

The solver estimates the spatial derivatives with centred differences. For display, it averages the resulting vectors in 4 × 4 blocks, then applies a Gaussian filter with a width of 4.4 blocks (one standard deviation). The silver lines trace this smoother field in both directions from fixed seeds at one instant. Moving glints indicate direction. Their speed is illustrative and the lines do not track individual particles. **Animate flow** lets you freeze the glints while you study the field. The glints start paused if your device requests reduced motion.

### Loss of coherence

**Mortality** applies pure dephasing in the product sine basis. The model distinguishes individual modes even when their energies coincide. Mode populations stay fixed. Each off-diagonal matrix element retains a factor $q=2^{-n/h}$ after $n$ nights at half-life $h$. At an integer number of revivals the spatial density is

$$
P_n(x,y)=q|\psi_0(x,y)|^2+(1-q)\sum_{u,v}|c_{uv}|^2|\phi_{uv}(x,y)|^2 .
$$

The solver evaluates the second term once using squared sine functions. It combines normalized densities before applying the same exposure curve as Classic. The displayed percentage is the multiplier on the interference terms. The half-lives are illustrative. Moving back on the dial selects an earlier calculation.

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
| `src/nights.js` | Mode dephasing and midnight probability densities |
| `src/chapters.js` | Night controls and full-screen display |
| `src/mat.js` | Adjustable physical front mat and SVG exporter |
| `checks/nights.cjs` | Direct density checks, probability conservation and mat geometry |
| `src/clock.js` | Time controls, display mapping, photo import and measurement |
| `src/page.html`, `src/gallery.css` | Interface template and styles |
| `art/` | Generated portrait, carved frame and wallpaper |
| `checks/verify.cjs` | Numerical checks against direct mode sums, probability conservation, reflection symmetries, revivals, phase gradients and reversal of the current |
| `index.html` | Standalone browser build produced by `build.cjs` |

All portrait sequences come from the simulation. The 24-hour time scale is an artistic choice.
