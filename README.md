# Abuang: Bohol World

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

## Missions, jobs and culture
- `src/jobs.js`: the ten missions. `src/law.js`: police, wanted level and the made-up gangs. `src/raket.js`: everyday jobs (delivery, jeepney, street food, fishing).
- `src/life.js`: culture stops, beach tourists, boats, checkpoints and the Sandugo festival. To add a stop, add an entry to `CULTURE`; `at` is a town, a tourist spot id or `[lat, lon]`.
- `src/farm.js`: rice planting, plowing, tractors and harvesting on fields the map marks as crops.
- `src/wear.js`: the wardrobe. `src/wreck.js`: things that break. `src/voice.js`, `src/engine.js`, `src/audio.js`: voices, engines and music, all made in the browser.
- `src/landmarks.js`, `src/valencia.js`, `src/civic.js` (data from `tools/civic.py`): churches, Valencia's market and MYL Store, and every town's halls, schools and stations. Positions and sizes come from OpenStreetMap; the looks are simplified.
- `api/online.js`: players online now, needs the same Redis store as `api/visits.js`. It keeps a random code for about a minute and nothing about the player.

### Sources for the culture stops
Carlos P. Garcia: https://newsinfo.inquirer.net/2001055/bohol-marks-president-carlos-p-garcia-day
Yoyoy Villame: https://en.wikipedia.org/wiki/Yoyoy_Villame
Panaghoy sa Suba: https://en.wikipedia.org/wiki/Panaghoy_sa_Suba
Sandugo: https://en.wikipedia.org/wiki/Sandugo_Festival
Loboc Children's Choir: https://culturalcenter.gov.ph/?p=12040
Asin tibuok: https://newsinfo.inquirer.net/?p=2153564
Antequera baskets: https://www.bohol-philippines.com/antequera-baskets.html
Tubigon loomweavers: https://dti.gov.ph/zero-to-hero/zth_visayas/zth_region-7/bohol-tubigon-loomweavers-multi-purpose-cooperative-tlmpc
Calamay: https://tourism.bohol.gov.ph/?p=7708
Abatan River: https://tourism.bohol.gov.ph/?p=7815
Banacon: https://bohol-philippines.com/banacon-island-mangrove.html
Bilar mahogany forest: https://www.rappler.com/?p=17982
Eskaya: https://en.wikipedia.org/wiki/Eskayan_script
Dagohoy: https://en.wikipedia.org/wiki/Dagohoy_rebellion
Kagwang: https://animaldiversity.org/accounts/Cynocephalus_volans

## Rides, people and fighting

- `src/house.js`: lots, houses you can walk into, furniture and what you can do at home.
- `src/menu.css`: the lobby and the fast-travel screen. The loading screen is in `index.html`. Their pictures are in `public/data/art`: run `node tools/art.mjs` (scenes) and `node tools/shots.mjs 0 60` (places), then `tools/art.py`. Check with `node tools/menu.mjs`.
- `src/garage.js`: paint, upgrades, prices and the showroom.
- `src/boat.js`: the bangka. One waits in shallow water near the player (E to sail, also while swimming).
- `src/drive.js`: jeepney, motorcycle and bicycle. Two or three are always parked by a road nearby (E to ride).
- `src/action.js`: fists, kicks, pistol and samurai sword; `src/moves.js`: the punches; `src/folk.js`: townspeople and rivals; `src/fx.js`: dust, sparks and mild blood (Settings can turn blood off). People knocked out by fists get up; those hit by a weapon stay down.
- `src/stalls.js`: food stalls. `src/models.js`: loads people and animals.
- `src/animals.js`: kalabaw, baka, kambing, manok, aso and flocks of tagak. They graze and run from vehicles and gunshots; they cannot be hurt. Kalabaw and baka can be ridden.
- `src/cars.js`, `src/shops.js`: traffic bodies, shopfronts and malls. `tools/shops.py` rebuilds the shop list from the map data.
- `src/weather.js`: sunny, rainy, stormy or random. `api/visits.js`: visitor counter, needs a Redis store connected in Vercel.
- `src/post.js`: contact shadows, glow and film colour. Used on Medium and High graphics; Low skips it. Strong phones start on Medium, others on Low; the player's own choice always wins (`QUALITY` in `src/world.js`).
- Checks (run the dev server first): `node tools/drive.mjs` for driving, `node tools/boat.mjs - 1` (then 2 and 3) for the bangka, `node tools/mobile.mjs out` and `node tools/mobile.mjs out http://localhost:5173/ hud` for screen sizes.
