<div align="center">

# Pour Studio

**A real-time latte art simulator for the browser**

[Open the studio](https://latte.wxa.net.cn/) · [Engine architecture](#engine-architecture) · [简体中文](README.md)

<img src="pour-stages.jpg" width="810" alt="Three stages of a simulated latte pour, showing a foam base, a second deposit, and a finished cut-through">

**WebGL 2** · **540 × 540 GPU surface** · **30 Hz simulation**

</div>

Press on the coffee to pour. Move the stream to lay down foam, then lift the pitcher, reduce the flow, and pull a fine line through the pattern. The evolving pattern comes from the same fluid simulation in free practice and in each guided demonstration.

## Engine architecture

```mermaid
flowchart TD
    A["Pointer input or scripted pour"] --> B["Fixed-step path and cup fill"]
    B --> C["CPU: velocity, pressure and subsurface milk"]
    C --> D["GPU: high-resolution foam and color"]
    C --> E["CPU: fallback surface update"]
    D --> F["Canvas 2D: cup composition"]
    E --> F
    F --> G["Live view, replay frames and export"]
```

The engine splits the work by spatial scale. JavaScript solves the coarse flow that moves foam around the cup. GLSL updates the finer surface where small changes in concentration produce visible edges, seams and cut-through lines.

| Layer | Technology | What it handles |
| --- | --- | --- |
| Interface | HTML, CSS, vanilla JavaScript, SVG | Responsive cup, live pitcher pose, dual-axis controls and settings |
| Input and timing | Pointer Events, pointer capture, `requestAnimationFrame` | Pointer capture, path resampling and a fixed 1/30-second simulation step |
| Fluid model | JavaScript, typed arrays | 60 × 60 velocity and pressure fields, wall behavior and subsurface mixing |
| Surface simulation | WebGL 2, GLSL ES 3.00, `RGBA16F` textures | Foam advection, deposition and color rendering |
| Composition | Canvas 2D | Cup wall, changing liquid surface, replay capture and image export |
| Persistence | IndexedDB, localStorage | Practice history and browser-local preferences |
| Delivery | GitHub Actions, GitHub Pages | Static deployment from `main` to the custom domain |

### 1. Give the jet a path through time

[studio.js](studio.js) treats the impact point, pointer speed, flow rate, spout height, heading and forward push as separate inputs. Pointer speed measures how quickly the user moves the landing point. Forward push controls how strongly the stream moves the liquid in the chosen direction.

Whenever the browser exposes coalesced pointer events, the input loop includes their intermediate positions. Each active simulation step is resampled into five points and four segments. The deposition kernel is integrated over each segment so the engine deposits milk between samples. At a stationary point, the same kernel deposits locally. This lets a fast swipe leave a continuous trace while a hold builds up a pool.

The 180 mL cup starts with 20 mL of espresso, and the 300 mL cup starts with 30 mL. Each time step integrates the admitted flow and caps the total at the selected capacity. A tapered-cup approximation uses the fill volume to compute the visible surface radius. That radius also maps screen coordinates into liquid coordinates as the cup fills.

### 2. Move the coffee on a coarse grid

[fluid.js](fluid.js) advances a two-dimensional, depth-averaged flow field inside a circular mask. It first backtraces the previous velocity using semi-Lagrangian advection, then applies a small viscosity term, damping and momentum from the incoming stream. A pressure solve runs 16 Jacobi iterations, and subtracting the pressure gradient reduces divergence in the base flow field.

The surface model adds radial spreading, forward transport and paired return currents. A low pour pushes the existing pattern aside as the new deposit grows. Rocking the spout and pouring into an adjacent patch introduce local circulation that stretches and folds the existing foam. Near the rim, the outward component is reduced and the flow bends along the wall. Surface momentum decays after release so the pattern settles over several steps.

This is an interactive fluid approximation. Jet penetration, mixing and circulation use tuned models that reproduce visible pouring behavior at browser-friendly cost.

### 3. Track white foam and mixed milk separately

Spout height and pointer motion change the fraction of milk retained at the surface. A low pour builds up the white body of the pattern. A high pour places more milk in the subsurface model and lightens the coffee as it mixes. The pale coffee tone and the white foam move together with the flow, so a fold can stretch a cream-colored band without making it entirely white.

The visible deposit and the wider spreading field use separate footprints. A quick, low pass concentrates the deposit into a narrower white core. Moving contact also mixes some existing surface foam, which balances buildup during slower passes. Raising the pitcher and reducing the flow narrows the cut. Local advection then pulls existing foam along the cut instead of merely changing the color of the pixels under the pointer.

### 4. Update the surface on the GPU

[gpu.js](gpu.js) uploads coarse velocity and mixing data from the CPU. Each simulation step reads a previous **540 × 540** floating-point texture and writes to the other. The two framebuffer targets swap roles at the next step, so the shader can sample the old surface while computing the new one.

The state texture stores local mixing, suspended bubbles, surface foam and crema tone in separate channels. The shader backtraces the flow to transport the existing pattern, applies a bounded sampling correction to preserve fine seams, and then adds the new deposit. A display pass converts those values into coffee tones, foam and subtle grain. Canvas 2D clips the result to the current liquid surface and composites it with the cup.

If WebGL 2 or the required floating-point framebuffer support is unavailable at startup, the app uses a **270 × 270** CPU surface and Canvas 2D output.

## Practice, demonstrations and replay

| Feature | How it works |
| --- | --- |
| Beginner mode | Hold the round finish button to gradually lift the pitcher and reduce the flow. The ramp duration is adjustable. |
| Advanced mode | Push the joystick up to raise the pitcher and right to reduce flow. Both axes can move together, and the stick returns to center on release. Drag the pitcher indicator to set the baseline height. |
| Demonstrations | The solid heart, layered heart and three-tier tulip use scripted position, flow and height over time. Their paths rotate to match the selected heading. |
| In-cup replay | The browser captures JPEG frames and timestamped control states. Replay preserves pouring motion and compacts the pauses between strokes to about 300 ms. |
| History and export | IndexedDB keeps the last 10 archived cups, with a separate preview index for browsing. Canvas 2D renders the final image for saving. |

## Run locally

No package installation or build step is required. Start a static server from the repository root.

```sh
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). The [Pages workflow](.github/workflows/pages.yml) packages the tracked static assets and deploys them on pushes to `main`. It also supports manual runs.

## Source map

| File | Responsibility |
| --- | --- |
| [`studio.js`](studio.js) | Input, cup fill, practice loop and controls |
| [`fluid.js`](fluid.js) | Velocity solver, CPU surface fallback and scripted pours |
| [`gpu.js`](gpu.js) | WebGL textures, surface update and display shaders |
| [`history.js`](history.js) | Frame capture, replay timing and IndexedDB archives |
| [`index.html`](index.html) · [`style.css`](style.css) | Interface markup and styling |
