# Verification record

Verified on 2026-12-02 with Node v22.21.1 and headless Google Chrome 157 at 1280×800.

- `node tools/systems-check.mjs`: passed core scoring and chain decay, shield absorption, hit invulnerability, hull loss and game over, slow motion with unaffected steering, single-award near misses, sector progression, and pause.
- `node tools/browser-check.mjs`: passed actual WASD/arrow input, drag steering, frozen pause time, rising score and moving obstacles, collection (27 cores), sector 2, real damage/game over, saved best, fresh restart, and a 390-pixel viewport overflow check. No JavaScript exceptions. Only the page and five local game assets were requested.
- Screenshots are direct Chrome JPEG captures, each 1280×800 and under 256 KiB. The cover shows actual gameplay; the remaining images show the title/manual, pause, and game over.
- Ran `/root/autodl-tmp/node22/bin/node main.ts` twice with separate `MAKEFUN_OUTPUT_DIR` scratch directories and a ten-second subprocess timeout. Both exited 0: 0.306 seconds and 0.261 seconds. `diff -r` of the complete output directories was empty.
- Output includes the complete game, all four screenshots, and the canonical dossier produced by the kit's unchanged helper. Helper compared byte-for-byte with the kit.
- Syntax checks passed for the packaging entrypoint, optional preview server, and all four JavaScript modules. No npm packages or build step are used.

This repository is prepared locally. Publishing the GitHub repository, applying its About settings from `.makefun/repo-about.json`, bundling the recorded build session, and signing/submitting are separate publication steps; none was performed by this build.
