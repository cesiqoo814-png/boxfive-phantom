# BOX FIVE trailer (16:9, 1:56) — work in progress

A trailer for 小红书 made entirely from real in-game footage: every shot is the game itself, driven frame by frame by a virtual clock with a scripted camera. Final cut v7 is in `v7/trailer_v7.mp4` (720p preview with sound). The 1080p film is `BOX_FIVE_trailer_1080p.mp4` (89 MB, 1920×1080, about 6 Mbit/s: re-encoded to fit GitHub's 100 MB file limit, visually the same). The original 151 MB master stays on the capture Mac (`~/Documents/boxfive-trailer/out/boxfive_trailer_v7_1080p.mp4`).

## What is here

| Path | What it is |
| --- | --- |
| `v7/` | The final cut's page |
| `v6/` | The cut-v6 page |
| `v5/` | The cut-v5 page (four earlier signature layouts) |
| `v4/` | The cut-v4 page (two earlier brush-script signature tries) |
| `options/` | The round-3 options page (three looks for the mechanic lines, three map-segment options, the ending with and without the coda) |
| `page/` | The earlier review page (voice audition clips) |
| `cap/lib.mjs`, `cap/run.mjs` | Capture: Playwright opens the game with `?fixed`, a shim steps timers, rAF and CSS animations one frame at a time, PNG frames are piped to ffmpeg. `run.mjs <shots file> [ids]` records shots |
| `cap/shots_a.mjs` … `shots_e.mjs` | The 31 shots in film order (camera scripts, cursor paths, the clicks on the game's real choice buttons) |
| `cap/overlay.mjs`, `gfx/overlay.html` | The transparent overlay: subtitles, place captions, the thread along the bottom edge, the seven ending tickets, fades. All strings are read from `web/js/content*.js` |
| `cap/mapopt.mjs`, `gfx/map.html` | The map segment as motion graphics drawn from the game's own map SVG (three options; `MAP=1\|2\|3` in `build.mjs`) |
| `cap/shots_g.mjs`, `tools/coda.py` | The optional music-box coda (`CODA=1`): the shot and the tune, rendered from the game's own melody |
| `edit/build.mjs` | The edit list (clip order and exact frame counts) and the final assembly: clips → overlay → sound |
| `tools/mix.py` | The sound mix: the Toccata cut to picture, the six voice-over cues with music ducking, a few effects |
| `tools/onsets.py`, `tools/env.py`, `tools/f0.py` | Music analysis (onsets, loudness) and voice pitch checks |
| `vo/` | The English voice-over lines in two voices (A is used in v2) and the script that made them (Qwen3-TTS: VoiceDesign → Base clone, each take checked with Whisper) |
| `capture-hooks.patch` | Small capture-only hooks for `web/` (time scale, pixel budget, `S.cap` handles on each scene). Apply to a scratch copy with `git apply`; never merge them into the game |

## To rebuild

1. Apply `capture-hooks.patch` to a scratch copy of the repo and serve its `web/` folder on port 8797.
2. `cd cap && node run.mjs shots_a.mjs` (then b, c, d, e) → clips in `out/`. Needs `playwright` in `cap/node_modules` and ffmpeg.
3. `node overlay.mjs` → `out/overlay_0_3487.mov`; `node letter.mjs 120` → `out/sign5.mp4`; pass `OVERLAY=overlay_0_3487.mov` to the build (signature 5 is the default).
4. `python tools/mix.py A` → `audio/mix.wav` (needs numpy, scipy, soundfile, and the game's audio decoded to `audio/src/*.wav`).
5. `node edit/build.mjs <name> [preview]`.

The scripts use absolute paths under `/Users/rentamac/Documents/boxfive-trailer/`; change that root if you run them elsewhere.

## Timing

Video time = Toccata source time − 7.13 s from the pedal note on (source 12.5 s plays at 0:05.37). Before that: the first flourish (source 0–4.15 s), then 1.2 s of silence for the first voice-over line. (v1 used − 6.5 s; v2's opening is 19 frames shorter, and `overlay.mjs` / `mix.py` keep v1 times and shift them.) Every cut in `edit/build.mjs` sits on a phrase or chord; the table of onsets is in the header comments of the shot files.

## The end signature

Chosen: option D, lettering of 浪漫人类主编 generated on Chloe's Flowith canvas (GPT Image 2.6) from her three references; the picture is `gfx/gen/signature_D.png`. `cap/gen.mjs D` animates it (`gfx/gen.html`: a light wipe writes it in, the English a beat later, a gleam) → `out/genD.mp4`, copied to `out/signD.mp4` for the build (`SIGN=D`, the default). Earlier tries (`gfx/letter.html`, `gfx/title.html`, `gfx/sign.html`) were rejected.

## Open points

- Nobody here has listened to the mix: v7 is at −18.8 LUFS, peak −4.9 dB, set by meter.

## Credits to carry into the post

- Music: J. S. Bach, Toccata in D minor BWV 565, played by Norbert Schenk, CC BY 4.0 (attribution required).
- The voice-over is a synthetic voice, and the end-signature lettering is an AI-generated image.
