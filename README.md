# BOX FIVE · The Phantom of the Opera — 五号包厢 · 歌剧魅影

An interactive, bilingual (中 / EN) web piece: take your seat in Box Five and walk through ten scenes of *The Phantom of the Opera*.

- Live: https://boxfive-phantom.pages.dev
- Site source: `web/` (static, no build step; three.js via importmap)
- Local preview: `node <any static server> web` (e.g. `npx serve web`), then open `/?scene=N` to jump to a scene
- Production notes, scene list, asset pipeline and redeploy steps: `HANDOFF.md`
- `archive-v3/`: the earlier 3D-character version, kept for rollback
