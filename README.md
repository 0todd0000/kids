# kids
HTML apps for kids' tablets: learning and fun!

Open the start page and tap an app: https://0todd0000.github.io/kids/

## Apps

| Folder | App |
| --- | --- |
| `blocks/` | Blocks: a 3D snap-together brick builder with tutorials and games |
| `rollercoaster/` | Rollercoaster: design a track, then watch or ride it |

## Layout

- `index.html` is the start page with one card per app.
- Each app lives in its own folder and is plain HTML, CSS and JavaScript. There is no build step.
- `lib/` holds code shared by the apps (three.js, with its license).
- `.nojekyll` tells GitHub Pages to serve the files exactly as they are.

## Run locally

    python3 -m http.server 8000

Then open http://localhost:8000/ (or `http://<this computer's address>:8000/` from a tablet on the same Wi-Fi).

## Publish

The site is served by GitHub Pages from the `main` branch root (Settings, Pages, Deploy from a branch, `main`, `/ (root)`).
Every push updates it. When an app changes, bump the `?v=` number in its `index.html` so tablets fetch the new files.

## License

MIT, see `LICENSE`. three.js is included under its own MIT license, see `lib/three.LICENSE.txt`.
