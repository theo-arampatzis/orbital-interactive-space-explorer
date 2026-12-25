# Figures from NASA JPL

`node scripts/fetch-jpl.mjs` makes these files. Do not edit them by hand.

| File | What it holds | From |
|---|---|---|
| `tracks.json` | Where eight spacecraft were, are and plan to be | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) |
| `ovals.json` | The orbits of six asteroids and Pluto, one for every few years | JPL Horizons |
| `belt.json` | The orbits of the largest asteroids in the belt, and of the Trojans | [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html) |

They are saved here because [JPL's rules](https://ssd-api.jpl.nasa.gov/doc/) do not allow a website to call
its services from the page. The script asks one question at a time, as the rules want, and keeps the
answers, so that nothing is asked twice.

Credit: NASA/JPL-Caltech. NASA and JPL do not endorse this project.
