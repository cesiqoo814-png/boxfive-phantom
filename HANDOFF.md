# BOX FIVE · The Phantom of the Opera (web piece) — handoff

Live: <tunnel>/phantom/  (book-report-site/public/phantom, served by the cloudflared quick tunnel; URL in book-report-site/tunnel.log)
Source: web/ (no build step; three r186 via importmap). Deploy: `rsync -a --delete --exclude dev web/ ~/Documents/book-report-site/public/phantom/`
Local preview: tools/serve.sh → http://127.0.0.1:8795/  · debug params: ?scene=N&t=sec&ph=<phase>&debug&lang=zh|en|both&nodof&low

Scenes (js/scenes): gate (ghost light) · prologue (1911 auction, Lot 665 music box, hold → chandelier rises, grey→colour) · thinkofme (from Box Five) ·
mirror (wipe mist, two-way mirror) · lake (click water → candelabra) · lair (play organ A–L, click mask to unmask) · roof (Apollo's lyre, click rose) ·
fall (click chandelier) · masquerade (drag to spin, Red Death) · finale (kiss → cloak → mask on throne → playbill + ticket).
Figures = SVG drawings (js/figures.js) → particle "light figures" (js/fx/figure.js). Copy: js/content.js (bilingual). Facts: research/facts.md.
Audio: tools/audio_build.py → web/audio/*.m4a (PD/CC0, Schenk toccata CC BY 4.0). Licensed ALW music can be dropped in via web/audio/override.json {"cue":"file"}.
Cues: toccata, jewel, angel, barcarolle, roof, waltz, danse, tutti (+ synth musicbox/drone/organ).
Agent.Space touchpoints (requested): programme footer "售票处 / Box office agent.space ↗", ticket stub on the final playbill.
Fonts: tools/subset.sh after any copy change (Noto Serif SC subset).
Gotchas: never pow() a possibly-negative base in GLSL (NaN → black via bloom); halfMask uses discard via onBeforeCompile.

## v2 (2026-10-19): game rework
- Landing: 3D porcelain half mask (assets/chars/mask.glb) in front of gold title type; cursor = candle; Enter dives through the eye hole.
- Game layer: js/game/{player,game,kit}.js — first-person explore (drag look, click floor / WASD), interactables with glints + hover labels,
  8 Opera-Ghost letters (journal, J key), objectives, choices (favor score), 3 endings (mask / ring / box — box needs favor ≥ 3). Save in localStorage pho.save.v2.
- No Continue button: scenes call ctx.next() on in-world triggers. Debug: ?debug then ] / [ to skip; ctx.cur() returns the live scene.
- Characters: real 3D, MakeHuman CC0 bodies + CC0 clothes (MakeHuman asset packs in dl/mh; Elvaerwyn hair/veil are CC-BY) built by
  tools/blender/build_char.py (blender -b --python ... -- phantom|christine|raoul|reddeath|dancer|mask <out> <poses>), cloaks by cloth sim,
  mask projected onto the face. Then compress: tools/gt gltf-transform optimize --compress meshopt --texture-compress webp → web/assets/chars.
  js/fx/actor.js loads them (dust dissolve, rim light, flutter). Props: tools/blender/props.py (dust sheet cloth sim).

## v3 (2026-10-19): Chloe feedback round 2
- Landing = the lit chandelier from below + crisp DOM title (no DOF/blur); Enter flies up into its light.
- Actors render as theatre silhouettes (actor.js SIL table: dark body + rim; Christine ivory; mask/stars keep real material).
- Objective pill (top centre) + waypoint diamond/edge arrow (S.goal) + "Go" button auto-walk; fallback timers in every act.
- Esc/Backspace = leave close-up / step back to previous spot; wheel / trackpad pinch = zoom; Space or click = next subtitle / bring next beat forward.
- Chandelier act: click chandelier → sway → run to side aisle (goal) → fall → auto next.
- Bug fixed: several cards (lot663/664, oldraoul, operaglasses, programme, violin, lotte, mannequin, persia) were never inserted; verify with the node check in this session (scan scenes for card:/say keys vs content.js).

## v4 (2026-10-31): back to vector figures (Chloe)
- Characters are the original v1 vector "light figures" again (SVG → particles, js/figures.js + js/fx/figure.js), always yaw-facing the camera. Props, scenes, game logic, copy: unchanged.
- js/fx/actor.js keeps the same actor(name, {dis}) API but now maps names → SVG + look (LOOKS table). 'none' = empty holder (used where one drawing already holds two people).
  dancer_m_waltz = the COUPLE drawing, tinted per pair via userData.tint(); roof lovers = ROOF_COUPLE ('couple_embrace'); userData.unmask() swaps the Phantom to PHANTOM_BARE.
- New drawings: RAOUL, PHANTOM_BARE (figures.js). Hero figures (Phantom, Christine in the star gown) sampled at res 1100 / 120k particles for finer costume detail.
- The 3D MakeHuman version is archived: archive-v3/ (actor3d.js, scene copies, chars/*.glb). To go back: copy actor3d.js to web/js/fx/actor.js, the 4 scene files back, and the glbs to web/assets/chars/.
- tools/shot.mjs now takes PORT=…; tools/shotpage.mjs screenshots any page (dev/figs.html = flat sheet of all drawings).

## Production (2026-10-31)
- Live: https://boxfive-phantom.pages.dev — Cloudflare Pages project `boxfive-phantom` in Chloe's own Cloudflare account (account id 2c42ecf426a3dd8ea18096383b6dbffb).
- Redeploy: `rsync -a --delete --exclude dev ../web/ site/` inside phantom/deploy, then from phantom/deploy (no functions/ dir there):
  `env -u CLOUDFLARE_API_KEY -u CLOUDFLARE_EMAIL CLOUDFLARE_API_TOKEN=<fresh token from Chloe> CLOUDFLARE_ACCOUNT_ID=2c42ecf426a3dd8ea18096383b6dbffb ~/Documents/portfolio-cases/_tools/node_modules/.bin/wrangler pages deploy site --project-name boxfive-phantom --branch main --commit-dirty=true`
  Tokens are one-off (Pages Edit + Workers Scripts Edit + User Details Read, 1-day TTL); never store them. Without a token Chloe can upload deploy/phantom-site.zip herself (project → Create new deployment).
- Her account also has a Worker `morning-brook-25b6` (morning-brook-25b6.cesiqoo814.workers.dev) from her first dashboard upload; same site, can be deleted.
- Source repo: https://github.com/cesiqoo814-png/boxfive-phantom (PRIVATE, Chloe's GitHub). Pushed 2026-10-31 via a one-off `gh auth login` device code, then logged out.
  To push later: ask Chloe to authorise again (device code) or for a fine-grained token on that repo; push with `git -c credential.helper= -c "credential.helper=!~/.local/gh/gh auth git-credential" push`, then `gh auth logout`. Never set a global git credential helper on this shared Mac.
