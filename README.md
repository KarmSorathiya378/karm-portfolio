# Karm Sorathiya

[Explore the portfolio](https://karm-sorathiya.vercel.app/)

A miniature desk tells a story about designing interfaces and building the software behind them. The computer, keyboard, mug, books and flower are modeled in Three.js. Canvas draws the stars, monitor and circuit paths. The headphones switch on a quiet original score. On Work and Contact the plug slides into a socket in the corner. Click the plug, the socket or the sound control to connect and disconnect it.

## Explore the desk

- Press the orange button on the TV case to turn the screen off and on.
- Click the desk keyboard or the handwritten KS next to Karm to meet Pip. Tap the keys or type a question on a physical keyboard, then press Enter. Pip reads the greeting and each answer aloud automatically. The dial mutes key sounds independently. Escape reverses the transition.
- Scroll through the TV. Small screens and handwritten notes pass along the curves of the tunnel. Scroll, swipe or use the arrow keys to fly in either direction. The center star fills the screen as you reach the next chapter. Space pauses and resumes the flight. Back or Escape returns to where you started. End takes you to the next scene. Replay the flight from About.
- Inside the computer, select a wireframe, open the case to see the code, then return to the finished interface.
- Tip the mug or choose Work. Swipe through the five discs, use the arrows or click the edge of a disc to insert it. When the screen says READY, press the orange power switch on the casing. Eject or Escape returns to the rack.
- Drag any preview of Marshell, PC Builder Lab or 3DHV to send a ripple across it. Drag Orbit or Bloom to scrub time. Use the speed slider or pause button to study the motion.
- Click the flower for About, the screen to change sketches, or drag the desk sideways to turn it. In Contact, click the signature to replay the pen strokes.

The chapter markers, arrow keys, Page Up and Page Down also navigate the site. Reduced motion skips camera moves, the coffee spill and automatic flight playback. Browsers without WebGL use pre-rendered poses and a Canvas ripple.

## Run locally

Use Node.js 24 and the locked dependencies.

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/`. Run `npm run preview` to serve that build locally. Vercel builds the production site from pushes to the GitHub repository’s `main` branch.

## Edit the portfolio

- `public/ks.svg` is the KS monogram used by the favicon, loader, chapter labels, spacebar and keyboard shortcut. The mask in `index.html` animates the pen strokes next to Karm’s name.
- `index.html` holds the introduction, process, About copy, LinkedIn link and signature SVG. In `src/main.js`, the four stroke durations control the signature.
- `src/content.js` contains the contact email, GitHub profile, and playable discs. Use the Marshell entry as a template for a product with screenshots. Customize disc artwork in `src/player.js`.
- `src/main.js` handles chapter navigation and colors. `src/pose.js` defines the camera path. `src/machine.js` maps gestures to the model.
- `src/computer.js` and `src/desk.js` build the 3D scene. Update the pre-rendered poses in `public/bot/` after changing the model or camera.
- `src/journey.js` draws the sky, circuitry, portal and coffee spill. `src/travel.js` projects the screens and notes along the tunnel.
- `src/lead.js` bends the headphone cable and seats the plug in `public/audio/socket.webp`. The nine Blender renders in `public/audio/plug.webp` are stacked vertically from the connected angle to the loose angle. The two nearest views blend as the plug turns.
- `src/keyboard.js` handles the virtual keyboard and Pip’s spectrum display. `src/sound.js` synthesizes the key strikes, score and effects. `src/monitor.js` draws the text, process and disc-loading screens.
- `src/projects.js` manages the viewer, `src/fabric.js` bends the textured mesh and `src/art.js` draws the sketches and Canvas fallback.

## Pip and privacy

Pip is a small on-device assistant for this portfolio. An [NLP.js](https://github.com/axa-group/nlp.js) classifier learns from local examples and selects a topic. A handful of explicit rules recognize project names, follow-ups and questions about facts outside the portfolio. The answers, suggested actions and links are curated. No account, API key, microphone or external inference service is required.

`src/pip.js` holds the examples, replies and conversation state. Keep new claims tied to public sources. `src/face.js` animates the dot-matrix character. Questions stay in browser memory and clear on exit. The browser requests only the selected audio clip from `public/voice/`. Clips were synthesized offline using [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), voice `af_heart`, at 1.08× speed. They use a synthetic voice, independent of Karm’s own voice.

When changing an answer, update its corresponding MP3, then run `node --test` to check the supported topics, project paths and voice assets.

## Sources

The timeline uses a guided assembly screenshot captured from [PC Builder Lab](https://github.com/KarmSorathiya378/PC-Simulator), a motherboard view from the [3DHV documentation](https://github.com/KarmSorathiya378/3d-hardware-tutorials), and the [Marshell website](https://marshell.bond/). Product features come from the [Marshell repository](https://github.com/Marshell-Workspace/Marshell). Contact details come from [Karm’s public GitHub profile](https://github.com/KarmSorathiya378).

The interaction references were [Albino Tonnina](https://www.albinotonnina.com/) for camera-driven storytelling, [Bryant](https://bryantcodes.art/) for the playful project picker, [Robin Payot](https://robinpayot.com/) for reactive project surfaces and [Jesse Zhou](https://jesse-zhou.com/) for navigating through familiar objects.
