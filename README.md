# Karm Sorathiya

[Explore the portfolio](https://karm-sorathiya.vercel.app/)

A miniature desk tells a story about designing interfaces and building the software behind them. The computer, keyboard, mug, books and flower are modeled in Three.js. Canvas draws the lighting effects, stars and circuit paths, and Web Audio plays a soft original score when the visitor turns on sound.

## Four interactions

| Inspiration | Try it here |
| --- | --- |
| [Albino Tonnina](https://www.albinotonnina.com/) uses a camera move from the office to an ID badge to advance the story. | Scroll through the monitor into a three-step timeline. Select the wireframe, open the case to see the code, then return to the finished interface. |
| [Bryant](https://bryantcodes.art/) turns a spilled drink into a project picker. | Tip the orange mug or choose Work from the introduction. The spill reveals a CD collection. Choose Marshell, Orbit or Bloom to load that disc into the TV. The screen detects the disc, previews the project and zooms into the details. |
| [Robin Payot](https://robinpayot.com/) gives projects a fabric surface that reacts to movement. | Load the Marshell disc and pull either preview. A wave travels across a textured mesh. Release it and the image settles back into a legible screenshot. |
| [Jesse Zhou](https://jesse-zhou.com/) uses familiar objects in a 3D space as navigation. | Click the headphones for music, the keyboard to enter the computer or the flower to visit the sketchbook. In About, use the flower, keys and screen to switch sketches. Drag the screen sideways to rotate the desk. |

Use the navigation links, chapter markers, arrow keys or Page Up and Page Down to move between chapters. In the viewer, use left and right arrows to switch views and Escape to close. Reduced motion skips the camera and spill animations. Browsers without WebGL use pre-rendered poses and a Canvas ripple.

During the loading animation, choose Skip intro to go straight to the project or press Escape to cancel. In Orbit and Bloom, drag to scrub time and use the speed slider or pause button. In Contact, tap the signature to replay the pen strokes.

## Run locally

Use Node.js 24 and the locked dependencies.

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/`. Run `npm run preview` to serve that build locally. Vercel builds the production site from pushes to the GitHub repository's `main` branch.

## Edit the portfolio

- Edit the introduction, process and sketchbook copy in `index.html`.
- `src/content.js` holds the GitHub link, Marshell team address, project description, screenshots and links. Each entry in the projects array creates a playable disc. Use the Marshell entry for a product with screenshots or an existing sketch index for a motion study. Customize the label artwork in `src/player.js`.
- `src/main.js` manages chapter navigation and colors. `src/pose.js` defines the camera path. `src/machine.js` maps gestures to the model.
- `src/computer.js` and `src/desk.js` build the 3D scene. Update the pre-rendered poses in `public/bot/` after changing the model or camera.
- `src/journey.js` draws the sky, circuitry, portal and coffee spill. `src/sound.js` synthesizes music and sound effects.
- `src/projects.js` manages the project viewer, `src/fabric.js` bends the textured mesh, and `src/art.js` draws the screen sketches and Canvas fallback. The two images in `public/art/` are product screenshots.
- `src/player.js` coordinates disc selection and playback. `src/monitor.js` draws the process and loading screens.
- The signature is an inline SVG in `index.html`. The four stroke durations and pauses are set in `src/main.js`.
