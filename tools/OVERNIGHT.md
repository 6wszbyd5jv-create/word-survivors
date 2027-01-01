# Overnight job list (2026-12-29)

Each wake: do the FIRST task not marked [x]. Keep each wake to one task or one clear step of it.
When a task is done, mark it [x], add a short dated note to PROJECT_LOG.md, commit, push to main.
If every task is [x], write "ALL DONE" at the bottom of this file and do nothing else.

## Rules
- Repo: C:\Users\noahm\.kiro\crew\workspace\WordSurvivors (single version, push to main).
- Node: %LOCALAPPDATA%\Programs\node-v24.24.0-win-x64\node.exe
- Pressure test: node tools/sim.js --words FIX,MIX,FAT,CAM,WAX,TAN --mins 8 --par 3 [--diff 0|1|2]
- Letter lab: node tools/sim.js --lab --lseeds 4 [--level N] [--rounds 2 --write]
- Gun smoothness: node tools/smooth.js (aimJumpsOver20deg must stay 0)
- Memory is low: one test at a time, --par 3 at most. Kill stray msedge/node if a run hangs.
- Commit: git -c user.name="Noah" -c user.email="noah@users.noreply.github.com" commit; push is a separate command.
- Keep the game playable after every commit. Do not change art. Do not bring back merging, enemy bullets, or auto-pulled gems.
- User likes: hard roguelike, 1s die in 1-2 hits, bosses must not pin you, long words and dense boards rewarded about equally.

## Tasks
- [x] 1. Smooth the Normal (--diff 1) minute-4 jump. Goal: pressure per minute rises steadily, no minute more than ~2x the one before, on Normal and Hard. Look at the 2nd boss (2520) and when 100-999 numbers start.
- [x] 2. Letters at levels 1, 8 and 15. Goal: every letter within x1.4 of target at all three levels. If one CAL can't fit all three, look at what scales wrong with level for that weapon and fix the cause.
- [x] 3. Test all 26 boosts. For each boost letter, build "<weapon> + that boost letter x3" vs a plain filler, measure gain in the lab. Goal: no boost worth more than ~2x the median or under ~0.4x. Weak/useless boosts get bigger amounts; capped ones keep small steps.
- [x] 4. Long words vs dense boards. Same letters, two boards (one long-word board, one dense crossing board), compare lab damage and pressure. Goal: within ~15% of each other. Tune LEN_K and the crossing bonus.
- [x] 5. Morning report: read the sheet (LOG_URL in index.html, add ?n=20), summarize any new runs since 2026-12-29 21:00, and write tools/MORNING_REPORT.md (plain short words, tables). Then mark ALL DONE.

ALL DONE
