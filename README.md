# Lakad Bohol

Walk, swim and fly over the real island of Bohol in the browser. Developed by [Ren](https://renienamocot.com/).

    npm install
    npm run dev      # play at http://localhost:5173
    npm run build    # static site in dist/, ready for Vercel or any static host

## Where things are
- `src/` the game: `world` (land, water), `tiles` (roads, houses, traffic), `flora` (trees), `places` (tourist spots, tarsiers, hoop runs), `hero` (Dodong), `sky`, `ui`, `audio`, `main`
- `public/data/` map data made by the scripts below
- `tools/` rebuilds that data (Python): `fetch.py`, `dem.py`, `cover.py`, then `build.py`; `char.py` models Dodong; `shots.mjs` takes the lobby photos (run the dev server first)
  - needs `numpy scipy shapely pillow rasterio scikit-image requests`, plus `tools/raw/adm3.json` (geoBoundaries PHL ADM3, simplified)

## Trailer
`trailer/lakad-bohol-trailer.mp4` is filmed in the game itself. To film it again, run the dev server, then:

    cd tools && python trailer/music.py && cd ..    # writes tools/raw/music.wav
    node tools/trailer/render.mjs film

The shots are listed in `tools/trailer/page.js`. The script needs Chrome, and `imageio-ffmpeg` in `tools/.venv`.

## Adding a spot
To add a tourist spot, add a line to the list at the top of `src/places.js`, then run `shots.mjs` for its photo.

## Data credits
© OpenStreetMap contributors (ODbL), ESA WorldCover 2021 (CC BY 4.0), Terrain Tiles on AWS, geoBoundaries (CC BY 4.0)
