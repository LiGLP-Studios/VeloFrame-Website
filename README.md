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
| `public/` | Logos and files that are served unchanged |

## The ring

The ring on the start page works like VeloFrame's clip buffer: new frames come in at the front, the oldest ones drop out, and saving a clip takes a copy of the newest frames while recording goes on. The frames are made in code, the logo in the middle is a model (`velo_logo.glb`). The pictures on the frames are drawn by a shader, one moment further on each frame.

It only renders while it is visible. With "reduce motion" turned on it stands still, and without WebGL the page works without it.

## Third-party parts

[three.js](https://github.com/mrdoob/three.js) (MIT) and the typeface [Archivo](https://github.com/Omnibus-Type/Archivo) (SIL Open Font License 1.1).
