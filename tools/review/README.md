# Review / test scripts (Playwright)

Headless checks used while building v5 (open house). Not part of the site.

Setup: a local static server for `web/` on port 8797 (any static server, e.g. `npx serve web -l 8797`), and Playwright importable
from this folder (`npm i playwright` here, or symlink a `node_modules` that has it). Screenshots go to `./shots/` (create it).

Main ones:
- `flow.mjs`: drives the whole game (prologue → five nights → finale) through `window.__ctx.next()` and `game.visit()`, and reports errors.
- `seq.mjs [1]`: what is on screen each second after pressing Enter (transition → title → how-to-play → subtitles → objective). Pass `1` for a phone.
- `pers.mjs`: taps through the Persian beat at the top of the stairs and checks that it moves on to night five.
- `fall2.mjs`: the chandelier run ("Go" route + the crash shot from the side-aisle vantage).
- `roofcam.mjs`: how much tapping an item tilts the view (keeps the horizon).
- `tap.mjs`: tapping a marker directly and 40 px off-target on a phone.
- `audiotest.mjs <port> [1]`, `suspend.mjs`: audio graph state, and recovery after the system suspends audio.
- `fonts.mjs`: first-screen reveal vs font loading on a throttled network.
- `batch.mjs`, `mshot.mjs`, `ui2.mjs`, `ui3.mjs`, `look.mjs`, `gatevid.mjs`: screenshot helpers (scenes, phone layout, ending/map/help panels, the Enter dive frames).
- `capmk.mjs`: clean screenshots and marker positions (used for the marker options page).
Debug URL params: `?scene=<id>&mode=roam&night=N`, `&map`, `&fixed`, `&rot`, `&touch`, `&mobile`, `&hq`.
