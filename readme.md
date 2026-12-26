# Flappy Bird — Neuro-Simulation

A 100% static **Flappy Bird** web application built with vanilla HTML5, CSS3, and ES6+ JavaScript modules, designed for playing manually, running AI models, visualizing neural networks in real time, and training feedforward networks via a neuro-evolutionary algorithm.

## Features

* **Asset-Driven Game Screen (`#section-game`)**
  * Renders backgrounds, pipes, scrolling base, animated bird frames, start screen (`message.png`), game over screen (`gameover.png`), and sprite-based score digits (`0.png`–`9.png`) strictly from `assets/sprites/`.
  * Hides dead bird sprites during gameplay and stops the simulation on game over instead of looping automatically.
  * Supports **Space** and pointer/click controls to start, flap, or restart/advance.
* **Live Statistics (`#section-stats`)**
  * Tracks **Best score**, **Current score**, **Birds alive**, and **Ticks**.
* **Real-Time Neural Network Visualizer (`#section-network`)**
  * Draws layers, connections (colored and sized by weight sign/magnitude), neuron activations, input labels (`dx`, `dy_top`, `dy_bot`, `vy`), and output decision (`SAUT` / `WAIT`).
  * In **Training mode**, displays the clicked generation bird (or the first bird by default). Outside training mode, displays the clicked model (or the first model by default).
* **Options & Controls (`#section-controls`)**
  * **Player modes**: Human player, AI model(s), and Training mode (switching to Human or AI clears the generation birds list).
  * **Models registry**: Checkbox selection for AI matches, click to inspect weights, rename, export (`.txt`), delete, import (`.txt`), generate random networks, and launch training from any model.
  * **Training sliders & controls**: Population size (`50`–`1000`, default `250`), elitism rate (`1%`–`20%`, default `5%`), mutation rate (`1%`–`50%`, default `10%`), mutation power (`0.05`–`1.00`, default `0.20`), game speed (`Stop`, `Slow 0.5x`, `Normal 1x`, `Fast 4x`, `Max PC`), and a **Next generation** button (disabled while a match is running).
  * **Generation birds list**: Ranked best-to-worst after training matches (using `0.005` per-tick reward and genetic fitness), with click-to-inspect, **Add to models**, and **Export**.

## Project Structure

```text
.
├── index.html
├── README.md
├── .gitignore
├── css/
│   ├── layout.css
│   ├── game.css
│   ├── stats.css
│   ├── network-viz.css
│   └── controls.css
├── js/
│   ├── main.js
│   ├── config.js
│   ├── assets.js
│   ├── game-engine.js
│   ├── bird.js
│   ├── features.js
│   ├── neural-network.js
│   ├── serializer.js
│   ├── models-registry.js
│   ├── evolution.js
│   ├── simulation.js
│   ├── network-visualizer.js
│   └── ui.js
├── models/                # Optional: e.g., determinist.txt, hardcodded.txt
└── assets/
    ├── sprites/
    └── audio/
```

## Running Locally

Because the app uses ES modules (`<script type="module">`), open it through a local static HTTP server rather than `file://`:

```bash
# Python
python3 -m http.server 8080

# Node (npx)
npx serve .
```

Then open `http://localhost:8080`.

## Required Assets

Place the sprites and audio files at the relative paths configured in `js/config.js`:

* **Sprites (`assets/sprites/`)**: `background-day.png`, `base.png`, `pipe-green.png`, `message.png`, `gameover.png`, `0.png`–`9.png`, `yellowbird-downflap.png`, `yellowbird-midflap.png`, `yellowbird-upflap.png`
* **Audio (`assets/audio/`)**: `wing.wav`, `point.wav`, `hit.wav`, `die.wav`

## Neural Network Inputs & Output

At each tick, `js/features.js` extracts a normalized 4-value vector relative to the next pipe ahead of the bird:

1. `dx`: `(pipe_x - bird_x) / canvas_width`
2. `dy_top`: `(pipe_gap_top - bird_y) / playable_height`
3. `dy_bottom`: `(pipe_gap_bottom - bird_y) / playable_height`
4. `bird_vy`: clamped `bird_velocity_y / max_fall_speed`

Output is a single activation in `[0, 1]`; values `> 0.5` trigger a flap.

## `.txt` Network Format (`# FLAPPY_NN_V1`)

`js/serializer.js` imports and exports plain UTF-8 text files validated against `TOPOLOGY` and layer matrix/bias dimensions:

```text
# FLAPPY_NN_V1
NAME: Gen34_#48
TYPE: feedforward
TOPOLOGY: 4,2,1
ACTIVATION_HIDDEN: tanh
ACTIVATION_OUTPUT: sigmoid

# LAYER 1 (4 -> 2)
W1:
-0.2447 -0.4432 -8.0000 0.2452
0.1493 -1.4045 2.0000 -2.0000
B1: 0.2769 0.0200

# LAYER 2 (2 -> 1)
W2:
6.0000 0.6969
B2: -0.2382
```

## Neuro-Evolution Algorithm

When all birds die in **Training mode**:

1. **Fitness**: `max(1, ticksSurvived + score * 500 - |bird_y - gapCenter|)` (with `0.005` per-tick reward tracked for display).
2. **Sorting & Elitism**: Birds are sorted descending by fitness; top `E = max(1, floor(N * elitismRate))` elites are copied first without modification.
3. **Selection & Crossover**: Remaining `N - E` offspring draw parents from the top pool weighted by `fitness^2`, apply uniform crossover (80% crossover rate), Gaussian mutation (Box-Muller with 5% random reset in `[-1, 1]`), and clamp weights to `[-2, 2]`.

## GitHub Pages Deployment

1. Push the repository to GitHub (keep relative paths like `css/...`, `js/...`, and `assets/...` without a leading slash).
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and save.