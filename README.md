# Karm Sorathiya

[Explore the portfolio](https://karm-sorathiya.vercel.app/)

A miniature desk tells a story about designing interfaces and building the software behind them. The computer, keyboard, mug, books and flower are modeled in Three.js. Canvas draws the stars, monitor and circuit paths. The headphones switch on a quiet original score.

## Explore the desk

- Click the orange terminal key next to Karm or the keyboard on the desk. Type on the screen with the onscreen keys or a physical keyboard. The key sounds have a separate mute control. Text stays in memory and clears on exit.
- Scroll through the TV to see three projects. Each stays on screen for just over seven seconds. Pause, select a point on the progress bar or use the arrow keys. Click a screenshot to enlarge it. Close the image to return to the same point in the story. About has a replay button.
- Inside the computer, select a wireframe, open the case to see the code, then return to the finished interface.
- Tip the mug or choose Work from the intro. Insert a disc and press Play on the TV when it’s ready. Skip loading fast-forwards to the Play button. Eject or Escape returns to the collection.
- Drag either Marshell preview to send a ripple across it. Drag Orbit or Bloom to scrub time. Use the speed slider or pause button to study the motion.
- Click the flower for About, the screen to change sketches, or drag the desk sideways to turn it. In Contact, click the signature to replay the pen strokes.

The chapter markers, arrow keys, Page Up and Page Down also navigate the site. Reduced motion skips camera moves, the coffee spill and automatic timeline playback. Browsers without WebGL use pre-rendered poses and a Canvas ripple.

## Run locally

Use Node.js 24 and the locked dependencies.

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/`. Run `npm run preview` to serve that build locally. Vercel builds the production site from pushes to the GitHub repository’s `main` branch.

## Edit the portfolio

- `index.html` holds the introduction, process, About copy, LinkedIn link and signature SVG. In `src/main.js`, the four stroke durations control the signature.
- `src/content.js` contains the contact email, GitHub profile, playable discs and timeline stops. Use the Marshell entry as a template for a product with screenshots. Customize disc artwork in `src/player.js`.
- `src/main.js` handles chapter navigation and colors. `src/pose.js` defines the camera path. `src/machine.js` maps gestures to the model.
- `src/computer.js` and `src/desk.js` build the 3D scene. Update the pre-rendered poses in `public/bot/` after changing the model or camera.
- `src/journey.js` draws the sky, circuitry, portal and coffee spill. `src/travel.js` sets the project timings and image controls.
- `src/keyboard.js` handles the virtual keyboard. `src/sound.js` synthesizes the key strikes, score and effects. `src/monitor.js` draws the text, process and disc-loading screens.
- `src/projects.js` manages the viewer, `src/fabric.js` bends the textured mesh and `src/art.js` draws the sketches and Canvas fallback.

## Sources

The timeline uses a guided assembly screenshot captured from [PC Builder Lab](https://github.com/KarmSorathiya378/PC-Simulator), a motherboard view from the [3DHV documentation](https://github.com/KarmSorathiya378/3d-hardware-tutorials), and the [Marshell website](https://marshell.bond/). Product features come from the [Marshell repository](https://github.com/Marshell-Workspace/Marshell). Contact details come from [Karm’s public GitHub profile](https://github.com/KarmSorathiya378).

The interaction references were [Albino Tonnina](https://www.albinotonnina.com/) for camera-driven storytelling, [Bryant](https://bryantcodes.art/) for the playful project picker, [Robin Payot](https://robinpayot.com/) for reactive project surfaces and [Jesse Zhou](https://jesse-zhou.com/) for navigating through familiar objects.
