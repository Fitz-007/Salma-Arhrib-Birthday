# Salma Live Studio

A fresh React, TypeScript and Vite workspace with live updates.

## Start

Run `npm install` once, then `npm run dev` from this folder.

Open `http://localhost:5174` on the PC. On a phone connected to the same Wi-Fi, open the network URL printed by Vite, using port 5174.

## Edit live

- `src/siteContent.ts` contains the starter text.
- The `greeting` value controls the opening floral type animation.
- `src/style.css` contains colors, typography and responsive styles.
- `src/floralPalette.js` contains the reusable pink and yellow shades for the flowers.
- `src/main.tsx` contains the page layout.

Save a file to update connected browsers automatically. Keep the development server running while editing.

## Third screen

After Earth, scrolling slides the view down to the globe's bottom edge, then a warm off-white screen (`.dawn` in `src/style.css`) fades in over it.

## Birthday intro

The opening uses the floral drawing routines adapted from the supplied `poppy-type.html`. The greeting begins typing on entry and continues with scroll progress as the flowers grow. Scrolling back reverses the reveal.

The canvas renderer is in `src/poppyRenderer.js` and the scroll controller is in `src/BirthdayIntro.tsx`. The included Playfair Display font was extracted from the supplied HTML. Reduced-motion preferences show the completed greeting without scroll animation.

The butterfly uses the supplied Visitor shape. It flies between two blooms as scroll progress advances and rests on the final bloom. Its timing follows the scroll position.

## Cosmos scene

After the greeting, the supplied Cosmos scene zooms from the Milky Way through the solar system to Earth as the page scrolls. Dragging does not rotate the view; on touch screens a vertical swipe scrolls the page. The adapted HTML is in `public/cosmos.html` and the scroll connection is in `src/CosmosScene.tsx`.

To recreate the adapted file from the original, run `python scripts/prepare_cosmos.py "path/to/Cosmos in 3D.html"`. The scene requires WebGL support.

Run `npm run build` to create a production build.

## One third screen per bouquet

Each load shows a random one of six third screens. Add `?flower=rose`, `tulip`, `daisy`, `lavender`, `sunflower` or `bluebell` to the address to pin one. Wording is in `src/dawnVariants.ts`, layouts and fonts in `src/dawn.css`.
