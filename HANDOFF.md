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

## v5 (2026-12-02): open house — map + five nights (Chloe picked direction B)
Proposal page: https://kzyahfaxhxppsryq-pg.agentspace.page/ (src review/playability-v1/). Preview of v5 (the 小红书 build, web storage): https://wl3ctoobakozf7t3-pg.agentspace.page/ (src review/preview-v1/ = dist-xhs/pkg with env.js PHO_PLATFORM='web' + hidden links so publish_page bundles the audio/glb chunks).
- Flow: gate → prologue (1911) → Night 1..5. Each night opens the cross-section MAP (js/game/world.js: LOC, NIGHTS, QUESTS, ITEMS, REL, MAP_SVG). Lit pins = open places (roam), pulsing gold = tonight's story. Story chains: N1 thinkofme→mirror→lake→lair · N2 roof · N3 fall · N4 masquerade · N5 lake→(cell if Raoul trapped)→finale. Starting the story ends free roaming for that night.
- Every visit rebuilds the scene (main.js go(id,{visit}) + dispose of the old one). Scenes read ctx.visit.mode ('event' | 'roam') and night. ctx.next() → game.next(): advances the chain or the night.
- State (js/game/game.js, save key pho.save.v3 via platform.store): E (Erik's trust), C (Christine: + toward Erik, − toward Raoul), R (Raoul's friendship), flags, items, quests, per-night snapshots (programme = replay a night once you have an ending). Relationship changes show as fuzzy toasts only (decision: no numbers).
- Choices → consequences: bid (musicbox item, ending VII) / let (old Raoul epilogue line) · box5 leave E+1 / stay E−1 + warning letter + chandelier lands nearer · mirror take E+1 C+1 / raoul R+1 C−1 · lake siren (new) go → the Persian saves you, quest persian · lair leave E+1 + secret passage Box 5↔lair / take E−2 + Red Death confronts you · roof stay E+1 + can call his name at the chandelier / go R+1 · fall hurt → quest giry · masquerade mask pick, follow → knowsRoute (Raoul not trapped on N5) / stay C−1 · cell scorpion/grasshopper (gunpowder hatch) · finale up to 5 options.
- Endings (content2.js T.endings): mask I, ring II, box III (E≥4 and box5 leave), bride IV (cell, scorpion, C≥1), ruin V (cell, grasshopper without pulling the fuse), truth VI (manuscript: 8 letters + quest), ghost VII (musicbox, E≥4, R≥2, all 5 quests).
- Quests: salary (office safe → Box 5 chair), cesar (stable → lake shore, N4), score (3 pages: prompter's box / violin case / roof plinth → organ in lair roam or finale), giry (foyer → Box 5 armrest or office), persian (siren or foyer, 8 letters → office manuscript). l8 moved from the finale throne to a fly rope backstage.
- New places: scenes/backstage.js, office.js, stable.js, cell.js. New people: figures2.js (GIRY, MANAGER, STAGEHAND, PERSIAN, RATCATCHER, HORSE) rendered by fx/npc.js. All new content is from Leroux 1910 (public domain).
- Auto-advance fallback timers removed (only hint timers remain). Copy for all of this: js/content2.js.
- Mobile: js/platform.js. Portrait phone → #app rotated 90° (body.rot), pointer + drag deltas mapped (VP.map/mapDelta), CSS uses --vw/--vh (app units) and body.narrow/compact instead of media queries. Touch: tap-to-walk, pinch zoom, back button, on-screen organ keys. Low tier on phones: DPR ≤1.25 + pixel budget, no MSAA/DOF, figures ×0.45 particles, adaptive drop of bloom.
- 小红书 小工具: `node tools/xhs/build.mjs` → dist-xhs/boxfive-xhs.zip (5.15 MiB, audit PASS), `node tools/xhs/smoke.mjs`. Audio = mono AAC base64 chunks (audio.js hook PHO_AUDIO), GLB = decoded meshopt base64 (actor.js hook PHO_GLB), fonts re-subset every build, classic IIFE ES2017 bundle. Container storage = xhs Storage API (9.46+), memory-only when the version is unknown. Not yet verified in the 创服平台 simulator / Android / iOS — Chloe's step.
- Debug: ?scene=<id>&mode=roam&night=N, ?scene=prologue&map&night=N (map), ?rot (force rotation), ?touch, ?mobile, ?hq. Flow test: tools/review/flow.mjs (drives the five nights via __ctx.next()); see tools/review/README.md for the other checks.

## v5.1 (2026-12-02): Chloe's phone test
- Interactables: the 3D glints are gone. Each item now gets a small DOM marker (.gmk, game.prepare). Tapping the marker uses the item. A tap that misses picks the nearest visible marker within 56 px on touch screens, 30 px on desktop. Markers show for items up to 34 m away (80 m for reach>20 items).
- Close-ups: tapping exits the opera glasses and the telescope (S.zoomed / S.scope), and a "返回" button shows in any close-up on every device. Drag-to-look is FOV-proportional, and on touch a tap no longer skips subtitles.
- game.goTo walks only to walkable goals. For out-of-reach or high goals (the chair beyond the rail, the chandelier) it just turns the camera; it always ends facing the target.
- Labels: ui.sceneChange uses the night + place (story scenes: "第一夜 · 首演之夜 / 想念我 / 五号包厢"; free visits: "第一夜 · 自由探索 / <place>"). The old act labels are gone.
- Map: opens with tonight's story selected. A guide line, a "今晚主线" / "你在这里" flag on the pins, and a legend were added.
- The N5 lake ride is ×2.1 faster, with beats n5c/n5d (Raoul trapped or not) and n5e.
- Look: bloom ×0.62 (threshold +0.06), CA ×0.55, DOF ×0.5. glow() is 0.78× the size and 0.8× the intensity, dust is ×0.7 (×0.45 on the low tier), and Christine in Box Five is at intensity 0.5.
- Help card ("?" in the top bar, auto-opens once per save; touch and desktop versions).
- Ending screen: stats across all playthroughs (endings, quests, letters, discoveries = cards opened, story items, branches), a "再来一轮" CTA, a story tree (CHOICES in world.js; s.ever records every choice ever taken), and a hint for the next missing ending.
- All agent.space references were removed (programme footer, playbill ticket, ending ticket).

## v5.2 (2026-12-03): Chloe's second round
- Markers = option C from review/marker-options (breathing dot + ripple; letter red, quest blue, talk hollow). Items now walk first and are used on arrival (fixes the telescope firing while walking).
- Music never just stops: audio.setBed/playBed. Free visits play a quiet bed per place (BED in game.js); one-shot cues hand over to the scene's FALLBACK bed when they end.
- Scene change closes every panel (game.closePanels). The info card's frame is an outline on the panel (it no longer scrolls away from the text). Close buttons are 48 px.
- Map: blue count badges on open places plus a "这里可能有" teaser list (game.hintsFor(loc), driven by night + quest state).
- Lake N1 ride ×1.7 with the siren at ride 11. Fall: S.goTo routes along the aisles and the crash shot is held until u=6.5. Masquerade follow → the Persian at the top of the stairs (persTop1–4) → N5; stay → stayRing.
- Chapter/night cards share one layout (small night line, big zh title, en on its own line).
- Ending: one screen. A ticket (tap → stub popup with the full text); six tiles open detail lists where locked entries are blurred with a where-to-look hint; branches → story tree. Closing the programme after an ending reopens the ending (game.endedId), so you can't get stuck in the finale.


## Where things live (2026-12-03)
At Chloe's request, the working copy on the shared Mac (rentamac) was deleted after this push. Everything needed is in this repo: the site (`web/`), the 小红书 build (`node tools/xhs/build.mjs`, which needs ffmpeg, `python3 -m fontTools` and `npm i` in tools/xhs), and the test scripts (`tools/review/`). Published pages stay online: the proposal page https://kzyahfaxhxppsryq-pg.agentspace.page/, the marker options page https://sam7khxvzabpfv62-pg.agentspace.page/, and the v5 preview https://wl3ctoobakozf7t3-pg.agentspace.page/ (that one can no longer be re-published from the deleted copy; rebuild from the repo).
