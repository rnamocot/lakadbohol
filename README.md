# Lakad Bohol

Walk, swim and fly over the real island of Bohol in the browser. Developed by [Ren](https://renienamocot.com/).

    npm install
    npm run dev      # play at http://localhost:5173
    npm run build    # static site in dist/, ready for Vercel or any static host

## Where things are
- `src/` the game: `world` (land, water), `tiles` (roads, houses, traffic), `flora` (trees), `places` (tourist spots, tarsiers, hoop runs), `hero` (John), `sky`, `ui`, `audio`, `main`
- `public/data/` map data made by the scripts below
- `tools/` rebuilds that data (Python): `fetch.py`, `dem.py`, `cover.py`, then `build.py`; `shops.py` lists the real shops; `shots.mjs` takes the lobby photos (run the dev server first)
  - needs `numpy scipy shapely pillow rasterio scikit-image requests`, plus `tools/raw/adm3.json` (geoBoundaries PHL ADM3, simplified)

- Characters: `people_export.py` (run in Blender on the CC0 Human Base Meshes by Blender Studio, kept in `tools/raw/hbm`), then `people.py boy|girl [folk]`, `folk_lod.py folkm|folkw` (in Blender), `thumb.py` and `sitters.py`. `beasts.py` models the animals.

## Story
`src/story.js` holds the chapters, their lines and the steps (`talk`, `eat`, `go`, `find`, `fight`, `race`, `beast`, `fest`). To add a chapter, add an entry to `CHAPTERS`. Progress, pesos and the album are saved in the browser.

## Trailer
`trailer/lakad-bohol-trailer.mp4` is filmed in the game itself. To film it again, run the dev server, then:

    cd tools && python trailer/music.py && cd ..    # writes tools/raw/music.wav
    node tools/trailer/render.mjs film

The shots are listed in `tools/trailer/page.js`. The script needs Chrome, and `imageio-ffmpeg` in `tools/.venv`.

## Adding a spot
To add a tourist spot, add a line to the list at the top of `src/places.js`, then run `shots.mjs` for its photo.

## Data credits
© OpenStreetMap contributors (ODbL), ESA WorldCover 2021 (CC BY 4.0), Terrain Tiles on AWS, geoBoundaries (CC BY 4.0)

## Rides, people and fighting

- `src/drive.js`: jeepney, motorcycle and bicycle. Two or three are always parked by a road nearby (E to ride).
- `src/action.js`: fists, kicks, pistol and samurai sword; `src/moves.js`: the punches; `src/folk.js`: townspeople and rivals; `src/fx.js`: dust, sparks and mild blood (Settings can turn blood off). Everyone gets up again.
- `src/stalls.js`: food stalls. `src/models.js`: loads people and animals.
- `src/animals.js`: kalabaw, baka, kambing, manok, aso and flocks of tagak. They graze and run from vehicles and gunshots; they cannot be hurt.
- `src/cars.js`, `src/shops.js`: traffic bodies, shopfronts and malls. `tools/shops.py` rebuilds the shop list from the map data.
- `src/weather.js`: sunny, rainy, stormy or random. `api/visits.js`: visitor counter, needs a Redis store connected in Vercel.
- `src/post.js`: contact shadows, glow and film colour. Used on Medium and High graphics; Low (the default on phones) skips it.
- Checks (run the dev server first): `node tools/drive.mjs` for driving, `node tools/mobile.mjs out` and `node tools/mobile.mjs out http://localhost:5173/ hud` for screen sizes.
