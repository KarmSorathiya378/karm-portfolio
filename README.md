# Karm Sorathiya

An interactive portfolio built with Vite, Three.js, Canvas and Web Audio. A small computer in orange headphones tells a five-part story about the interface and the code behind it.

## The four reference sites

| Reference | What makes it work | How it shaped this portfolio |
| --- | --- | --- |
| [Albino Tonnina](https://www.albinotonnina.com/) | The camera moves from a whole office to a detail on a badge. That change in scale carries the career story forward. A long scroll can make a specific project hard to reach. | The same computer stays in view as the screen, board and case separate. The color changes mark chapter boundaries. Work is always one click away. |
| [Bryant](https://bryantcodes.art/) | Tipping the mug causes the spill that reveals the project picker. An unexpected action is memorable, but visitors can miss a hidden control. | The computer ejects a labeled Marshell disk. Visitors can open it directly or use the adjacent button. The disk’s colors break into particles as the project appears. |
| [Robin Payot](https://robinpayot.com/) | The rippling project surfaces convey movement and the list gives a faster route to a specific piece. Continuous motion can make details harder to read. | Beads orbit the disk on hover. The reveal ripples and settles, leaving the real screenshots still for inspection. Sound is optional. |
| [Jesse Zhou](https://jesse-zhou.com/) | The signs and CRT turn a personal space into navigation. The surroundings tell you something about the person. Small objects can be tricky to target on a phone. | Visitors can put one of three code sketches on the computer screen. Each sketch has a labeled touch control. |

## Run locally

The build was tested with Node.js 24. Install the locked dependencies and start Vite.

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site in `dist/`. Run `npm run preview` to serve that build locally.

## Edit the portfolio

- The visible introduction, process and personal copy live in `index.html`.
- `src/content.js` holds the contact link, team address, Marshell description, screenshots and links. The viewer features the first project. A future second project will also need a selection control and its own disk label.
- `src/main.js` controls navigation and chapter colors. `src/machine.js` maps scrolling, pointer movement and taps to the model.
- `src/computer.js` builds the computer, including its individual parts and the printed disk label. Keep the pre-rendered poses in `public/bot/` in sync with visual changes to the model. They support browsers without WebGL.
- `src/art.js` draws the three screen sketches and the project ripple. `src/sound.js` synthesizes the soundtrack in the browser.
- The files in `public/art/` show Marshell itself. The portfolio backgrounds are flat colors blended as you scroll.
