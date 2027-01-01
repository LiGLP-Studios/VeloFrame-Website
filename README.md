# VeloFrame website

The website of [VeloFrame](https://github.com/LiGLP-Studios/VeloFrame), the screenshot and clip engine for Windows: [veloframe.liglp.de](https://veloframe.liglp.de/)

## Work on it

Needs Node.js 22 or newer.

```
npm install
npm run dev       # http://localhost:5190
npm run build     # finished site in dist/
npm run preview   # check dist/ at http://localhost:5191
```

## Where things are

| Path | Contents |
| --- | --- |
| `index.html`, `docs.html` | German pages |
| `en/` | English pages |
| `404.html` | Shown for unknown addresses |
| `src/ring/` | The 3D ring on the start page |
| `src/pieces/` | The small models between the text: chip, gauge and plug |
| `src/builder.js` | Builds the `buffer-start` line on the start page |
| `src/*.css` | `tokens.css` (colors, type), `home.css`, `docs.css` |
| `releases/` | The news of each VeloFrame release, as text in German and English |
| `tools/release.mjs` | Puts them into the docs and the site online |
| `public/` | Logos and files that are served unchanged |

## After a VeloFrame release

Write `releases/<version>.de.md` and `releases/<version>.en.md` (first line `# Title`), then:

```
node tools/release.mjs 1.2.0             # preview, changes nothing
node tools/release.mjs 1.2.0 --write     # puts the news into both docs pages and builds
node tools/release.mjs 1.2.0 --publish   # the same, uploads the site and checks the live pages
```

`--publish` needs a release of that version on GitHub and [Wrangler](https://developers.cloudflare.com/workers/wrangler/) logged in to Cloudflare. Set `WRANGLER_DIR` if Wrangler is installed in another folder. Facts elsewhere in the docs (commands, benchmarks) are changed by hand.

## The ring

The ring on the start page works like VeloFrame's clip buffer: new frames come in at the front, the oldest ones drop out, and saving a clip takes a copy of the newest frames while recording goes on. The frames are made in code, the logo in the middle is a model (`velo_logo.glb`). The pictures on the frames are drawn by a shader, one moment further on each frame.

It only renders while it is visible. With "reduce motion" turned on it stands still, and without WebGL the page works without it.

## Third-party parts

[three.js](https://github.com/mrdoob/three.js) (MIT) and the typeface [Archivo](https://github.com/Omnibus-Type/Archivo) (SIL Open Font License 1.1).
