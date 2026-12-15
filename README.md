# Karm Sorathiya

[Explore the portfolio](https://karm-sorathiya.vercel.app/)

A miniature desk tells a story about designing interfaces and building the software behind them. The computer, keyboard, mug, books and flower are modeled in Three.js. Canvas draws the lighting effects, stars and circuit paths, and Web Audio plays a soft original score when the visitor turns on sound.

## Four interactions

| Inspiration | Try it here |
| --- | --- |
| [Albino Tonnina](https://www.albinotonnina.com/) uses a camera move from the office to an ID badge to advance the story. | Scroll into the smiling monitor. The camera travels through the screen and pulls back as the case separates. Send a signal to the circuit board and watch the screen respond. |
| [Bryant](https://bryantcodes.art/) turns a spilled drink into a project picker. | Tip the orange mug or choose Work from the introduction. The spill opens into a field of dots and reveals a Marshell disk. Open it to see the disk's colors scatter across the project. |
| [Robin Payot](https://robinpayot.com/) gives projects a fabric surface that reacts to movement. | Hover over the disk, open it and pull either Marshell preview. A wave travels across a textured mesh. Release it and the image settles back into a legible screenshot. |
| [Jesse Zhou](https://jesse-zhou.com/) uses familiar objects in a 3D space as navigation. | Click the headphones for music, the keyboard to enter the computer or the flower to visit the sketchbook. In About, use the flower, keys and screen to switch sketches. Drag the screen sideways to rotate the desk. |

Use the navigation links, chapter markers, arrow keys or Page Up and Page Down to move between chapters. In the viewer, use left and right arrows to switch views and Escape to close. Reduced motion skips the camera and spill animations. Browsers without WebGL use pre-rendered poses and a Canvas ripple.

## Run locally

Use Node.js 24 and the locked dependencies.

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/`. Run `npm run preview` to serve that build locally. Vercel builds the production site from pushes to the GitHub repository's `main` branch.

## Edit the portfolio

- Edit the introduction, process and sketchbook copy in `index.html`.
- `src/content.js` holds the GitHub link, Marshell team address, project description, screenshots and links. The viewer features the first project. Adding a second project also calls for a project selector and a new disk label.
- `src/main.js` manages chapter navigation and colors. `src/pose.js` defines the camera path. `src/machine.js` maps gestures to the model.
- `src/computer.js` and `src/desk.js` build the 3D scene. Update the pre-rendered poses in `public/bot/` after changing the model or camera.
- `src/journey.js` draws the sky, circuitry, signal, portal and coffee spill. `src/sound.js` synthesizes music and sound effects.
- `src/projects.js` manages the project viewer, `src/fabric.js` bends the textured mesh, and `src/art.js` draws the screen sketches and Canvas fallback. The two images in `public/art/` are product screenshots.
