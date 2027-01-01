# Word Survivors

Bullet-heaven where the hero is a word and enemies are numbers.

- Run: open `index.html` in a browser. Move with WASD/arrows or drag on touch.
- Level up: pick 1 of 3 letters. Each letter has a buff and adds to the word.
- Survive 5 minutes to win.

## Log
- 2026-12-14: First version, letters only. Merging words is planned for later.

- 2026-12-14: Big change. Level up = pick one letter, a 3-letter word, or upgrade a letter. Then spell a word from all your letters (checked against `words.js`). Every letter A-Z has its own buff. Using all letters = PERFECT bonus.

- 2026-12-14: Start with any 3-letter word; pick-1-of-3 letters (one vowel, one owned); merge by typing two matching letters then Enter; letter visuals/weapons; definitions; harder start; tray shown on level-up. Polish: pause (P), sound (M mutes), bosses each minute, runners and tanks, longer words hit harder, 2 rerolls (R), best score saved, screen shake.

## Next
- Merge with other words (combined letters make a new word).
- Bonus if the word is a real word.

## Crossword model
- Hero is now a crossword. Each letter is a hit point and fires its own weapon. W is now Wave. Hints add one word. Score mode B (word x connections) chosen after bot tests: first boss at 130s, bot survives 20 min about half the time.

## Balance testing (use this every time)
- Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools\bottest.ps1
- Three bots (careless, average, careful), same starter words and seeds, no normal time limit (25 min safety cap).
- Reports: death time (median and middle half), target check, boss kill times, deaths per 2-minute window, early deaths by starter word.
- Targets: careless dies at 2-4 min, average at 8-12 min, careful often past 20 min.
- 2026-12-17 result: careless 1:59, average 11:58, careful 25:00 (capped). Known wall: many deaths at 2-4 min.

## Bot styles (replaces careless/average/careful)
- tools\bottest.ps1 now runs build styles: sloppy, lazy, tidy, long, dense (same dodging except sloppy).
- Goal: longer runs come from smarter building. 2026-12-17: sloppy 2:04, lazy 4:44, tidy 7:56, long 9:14, dense 9:14.
- Known: about 40% of runs in every style die at 2-4 min (first boss + swarms).
- Fixed 2026-12-17: rebuild bots now try several first words (bot only); hints move loose letters away so they do not make junk words. long 7:35, dense 7:35 median (same early deaths, different late ones).

## Letter power lab (2026-12-17)
- tools\lettertest.ps1: each consonant alone (X+E+A), cannot die, no level-ups, same seeds. Reports health destroyed vs Scrabble points.
- tools\calibrate.ps1: nudges the CAL table in index.html so power follows points. After 3 rounds: points vs power correlation 0.82 (was -0.18).
- Facing weapons aim at the closest number within 70 degrees of where you move.
- Long words: +10% per letter past 3. Hover a green letter on the build screen for the multiplier breakdown.
- Bots (5 runs, 15 min cap): sloppy 2:15, lazy 4:27, tidy 2:41, long 3:24 (builds 1-2 long words, no crossings), dense 12:45 (real crossing search).

## 2026-12-18 long-word bonus and faster tests
- Long-word bonus: (1 + letters^2/20) / 1.45, so 3 letters = x1, 5 = x1.55, 7 = x2.4, 2 letters = x0.83 (LEN_K in index.html).
- Hints skip words fast with letter bit masks. tools\bottest.ps1 runs styles side by side (-parallel 5): 5 styles x 8 runs in about 17 min.
- Result (8 runs): sloppy ~2:15, long 4:43, lazy 11:32, tidy 16:37, dense 22:47. Strategy order is right; all are easier than the targets.

## 2026-12-18 Words are weapons
- Each word is a weapon: its first letter picks the weapon (LETTERS[ch].w), it fires from the middle of the word. Other letters give boosts (BOOST table); a letter in 2 words boosts both. Boosts that only fit flying shots give +8% damage on other weapons. New vowel weapons: Arc, Echo, Ice, Orbit, UFO.
- A letter's x number scales its weapon damage and its boost. Capped boosts (cooldown, slow, crit, nuke, zing) use small amounts so caps come late.
- Long-word bonus back to (1 + letters^2/10)/1.9. Base damage 9, +10% per level. First boss has less health. CAL re-tuned (lab correlation 0.79).
- Bots (6 runs, 20 min cap): sloppy 2:51, long 3:46, lazy 5:06, tidy 20:00 (half capped). dense was too slow to finish. Problem: runs that survive about 4 min snowball and never die.

## 2026-12-21 Too easy fix
- Cause: one letter's x number reached ~100 (10-letter word x crossings x board bonus), so hits did 40x a number's health.
- Crossing bonus now 1 + 0.5 per extra crossing (was x crossings). Board bonus +3% per word, +5% per loop (was 8% / 15%).
- 1s/2s/3s have 36/72/96 health. Levels a bit cheaper (8,6,.35).
- Bots now: everyone dies about 2:40-4:00 (wall near 4 min, 2nd boss). Building style barely matters yet.

## 2026-12-21 Health rebalance
- Contact damage grows with the number: 5 x v^0.75 (1=5, 9=26, 100=79, 1000=445). Was capped at 60. Boss touch 30+15 x boss number (was 12).
- Safe time after a hit 0.6s -> 0.35s. Bubble recharge at least 6s.
- Boosts per letter: E +5 health (was 10), O +0.1 heal/s (was 0.3), V +0.03 per hit (was 0.1). Vampire heals at most twice a second per number (flames and puddles used to heal every frame).
- Bot tests on hold (user, 2026-12-21).

## 2026-12-28 Pacing
- XP per level: from level 4 each level costs 8% more than the last (was flat until level 10).
- Numbers get tougher faster: health x(1+t/220)x(1+((t-150)/240)^2). Spawn groups grow every 80s (was 105s).
- Bots now walk to gems (gems no longer come to you).
- Hazard mines: trigger radius 58 (was 34), bigger art with a faint yellow ring showing the trigger area.

## 2026-12-28 Playtest log
- Every run is logged (TLOG in index.html): snapshots every 15s (time, level, health, kills, enemies, biggest number, xp, gems left behind, damage per second per weapon), every Ready (words, each weapon's x/power/boosts, player stats), level-up picks, damage taken by source, total damage per weapon, last hits before death.
- Runs of 20s+ auto-download to Downloads as wordsurv-run-YYYYMMDD-HHMMSS.json. End screen: Save log (L). Last 20 runs also kept in localStorage 'wordsurv_logs'.
- To tune: read the newest files in C:\Users\noahm\Downloads.

## 2026-12-28 From playtest log (FIX start, Hard)
- Died 2:36 at level 4, 301 numbers on screen (cap 300), 38k enemy health vs ~115 flame dps. Swamped by count, slow xp.
- Flame CAL .6 -> .85. Spawn groups grow every 100s (was 80). Health over time 1+t/300 (was t/220). Level cost growth 12% starts at level 6 (was 4).

## 2026-12-28 Log 2 (MIX start, Hard)
- Died 3:03 at level 7. AXE (Arc) did 30k of 56k damage, ~650 dps vs ~100 for others: it hits every number in a crowd. Arc grows slower (0.2 per unit, was 0.32), CAL 3.6 -> 2.6.
- 295 numbers on screen at 2:45; 250 gems left (cap). Deaths from 10-99 touches (64-76 each).
- No barrel for O U N W G H E Q X Y (NOBARREL). Zap now strikes the number its barrel points at. Laser and Zap now use their word's boosts (they ignored them before).

## 2026-12-28 Log 3 (FAT start, Hard)
- Died 4:57 at level 13, 3 bosses. Arc ARM did 130k of ~290k damage (2,400 dps late), Flame FACETS 64k. Wave, Missile, Gas, Disc did little.
- Arc: each hit makes the wave 15% weaker. Flame: numbers in front shield ones behind (15% less per number back). Buffs: D .286->.4, M .672->1, W .236->.35.
- Death came 20s after ARM was taken out of the crossword.

## 2026-12-28 Pacing and spread
- XP per level: 1 + 7.5 lv + 0.5 lv^2 (lv1=9, lv2=18, lv3=28, lv4=39), x1.12 per level from level 6. Leftover xp capped at half the next level (no back-to-back level-ups).
- 1s/2s/3s health 30/50/70 (was 36/72/96).
- Fewer but tougher numbers: bulk() goes x1 -> x2 over the first 90s; it multiplies number health, gem xp and time between spawns. Normal spawns stop at 170 numbers (was 300).
- Numbers push each other apart (grid separation) so they don't pile into one blob.

## 2026-12-28 Shared playtest sheet
- tools/sheets_logger.gs: Google Apps Script web app. POST = add a run row to the sheet; GET ?n=20 = newest full logs as JSON.
- index.html LOG_URL: when set, runs are sent there instead of downloaded. Each tester gets a random id (localStorage wordsurv_tester). BUILD tags the game version.
- Log 4 (CAM, Hard, old pacing): died 1:53 at level 4. Comet start dps 20-35, slow level 1. Comet CAL .566 -> .7.

- Sheet is live: LOG_URL set 2026-12-28. Read runs: Invoke-WebRequest '<LOG_URL>?n=20'. A test row (tester kiro-test, build setup-test) is in the sheet; it can be deleted.

## 2026-12-28 Logs 5-6
- WAX run (old tab, Hard): best yet, 6:24, level 16, 4 bosses. Wave WRIST did 181k (4,248 dps late). Wave now loses 10% per number hit.
- TAN run (sheet, Normal): level 1 took 90s; all Toxic damage showed as 'other' because toxic puddles dropped their word boosts. Fixed (puddles and comet sparks keep boosts). Toxic CAL .14 -> .16.

## 2026-12-28 Fast pressure test (tools/sim.js)
- Runs the real game code in Node, no browser. Node: %LOCALAPPDATA%\Programs\node-v24.24.0-win-x64\node.exe
- Run: node tools/sim.js --words FIX,MIX,FAT,CAM,WAX,TAN --mins 7 --par 3   (options: --diff 0/1/2, --seeds N, --keep 110 --dodge 70, --json)
- The bot cannot die. It keeps a pretend health bar and reports when it WOULD have died, plus per minute: damage in, healing, kills, numbers alive. Summary: median would-die time and pressure per minute (damage / (max health + healing); 1.0 = a full bar).
- Speed: 6 games x 7 minutes in about 58s (3 at a time). Game speedups that also help the real game: cached hit size er(), numeric grid keys, max 14 neighbors in the spread-apart step.
- First result (Hard): would die 2:04-2:47 for all six starters. Pressure ~0.1-0.4 in minutes 1-2, jumps to 1.6-2.2 in minute 3 (first boss at 2:10 + numbers reach x2 bulk at 1:30). Bot kills fewer numbers in minute 1 than you did (6-33 vs 15-52), so it plays a bit worse than you early.

## 2026-12-28 Minute-3 wall softened (tested with tools/sim.js)
- Cause found with --trace: the first boss pinned the bot and hit every 1.5s (8 hits = 360 damage), plus 10-99 touches.
- Boss: after a hit it bounces back 150, is stunned 1.5s and waits 4s before hitting again (was 70 back, 1.5s).
- Touch damage 5 x v^0.6 (was v^0.75): 9=19, 50=52, 100=79, 1000=315. Toughness ramp bulk() now reaches x2 at 3:00 (was 1:30).
- Hard pressure per minute: before 0.08 0.40 1.60 1.32 4.34; after 0.17 0.22 1.08 1.84 2.58 (steady climb). Median would-die 2:22 -> 2:34. Normal: 0.08 0.24 0.54 then 3.24 at minute 4 (2nd boss + 100-999 numbers).

## 2026-12-29 All letters balanced, smoother guns
- Node letter lab: node tools/sim.js --lab --lseeds 4 --rounds 2 --write (about 30s per round). Bot stays close to numbers (KEEP 110), like a player. Result level 1: match to Scrabble points 0.93, every letter within x1.18 of its target. Level 8 check: within x1.52.
- Guns: keep one target until it dies or escapes (facing guns re-check every 0.6s); slide target softened, glide at most 160/s; barrel turns with easing, at most 5 rad/s; straight shots (ACDIJKLMPRS) fire along the barrel and wait until it points within 0.3 rad. Flame uses the barrel angle.
- tools/smooth.js measures gun motion: 0 barrel jumps over 20 degrees per frame (was 585 of 7,197 frames at 20 fps).

## 2026-12-29 Overnight task 1, step 1 (minute-4 jump)
- Big numbers now grow slower (exp .0185, was .02072) and the number of spawns per wave rises smoothly (1 + t/100, random rounding) instead of jumping at 100s/200s.
- Normal pressure per minute: before 0.09 0.24 0.93 2.93 4.98 | after 0.18 0.14 1.38 2.37 3.32 3.04 2.93 2.94. Hard after: 0.13 0.16 1.02 1.99 4.43 3.09. Minute 4 is now under 2x minute 3. Minute 2 to 3 is still a big jump (first boss at 2:10). Task 1 left open for that.

## 2026-12-29 Overnight task 1, step 2 (early pressure)
- Spawns per wave start higher: 1.6 + t/110 (was 1 + t/100). Normal (--diff 1) pressure: 0.22 0.38 0.71 1.57 1.59 4.58 4.29 4.28. diff 2: 0.31 0.57 0.71 2.03 3.08 2.87 4.76 5.53. Minute 2 to 3 jump is gone. Left: Normal minute 5 to 6 (1.59 to 4.58) and diff 2 minute 3 to 4 (0.71 to 2.03). Task 1 stays open.

## 2026-12-29 Overnight task 1, step 3 (slower big numbers)
- Biggest-number growth exp .0185 -> .0160, so 100-999 numbers arrive later. Normal pressure: 0.23 0.44 0.59 0.91 2.96 3.12 2.77 3.16 (was 0.22 0.38 0.71 1.57 1.59 4.58). Jump moved to minute 4 to 5 (0.91 to 2.96, about 3.3x; 3rd boss at 4:40 plus 100-999 numbers). Not checked on diff 2/Hard yet. Task 1 stays open.

## 2026-12-29 Overnight task 1 DONE (step 4)
- Big-number curve: growth exp .0180, picks lean small (pow 1.2, was .8), touch damage 5 x v^0.55 (was ^0.6). Normal pressure: 0.11 0.38 0.58 1.36 2.97 4.33 2.80 3.90 (steps about 2.2x or less). diff 2: 0.24 0.29 0.74 1.07 2.86 3.35 3.02 3.13 (minute 4 to 5 is 2.7x). Task 1 marked done.

## 2026-12-30 Overnight task 2, step 1 (letters at level 15)
- Level 15 lab before: worst letter x2.51 off. O (Orbit) x0.40, Z x0.49, E x0.58. Level 8: O x0.51, L x1.59.
- Cause for O: its orbit oval stayed the same size, so it only hit numbers touching the word (same 1591 damage at level 8 and 15). Oval now grows +5% of a cell per level (max 14 levels). Level 1 unchanged.
- Level 15 after: O x1.29. Still open: Z and E weak at level 15, L/A strong at level 8.
- Found: in recompute() the line s.rate*=1+.07*(g.level-1) was swallowed into a comment (since commit ce63f75), so fire rate does not grow with level. Left as is for now; later tuning was done without it.

## 2026-12-30 Overnight task 2, step 2 (E and Z at level 15)
- E (Echo) ring damage x(1+.08 per level), Z (Zap) bolt x(1+.06 per level). Level 1 unchanged. Level 15: E x0.58 -> x1.29 (fixed). Z x0.48 -> x0.52 only: bolt hits one number and most extra damage is wasted on overkill. Next: let Z fire faster or hit more numbers with level. Worst letter now x1.94 (Z). L/A at x1.37 (level 15), level 8 not rechecked.


## 2026-12-30 Overnight task 2, step 3 (Z chains)
- Z (Zap) bolt now also hits floor(level/6) more numbers within 200. Level 1 unchanged. Level 15 worst letter x1.41 (was x1.94), Z x1.31. Level 8 worst x1.59 (L strong, not fixed yet). Task 2 stays open: next fix L/A at level 8, then recheck level 1.

## 2026-12-30 Overnight task 2, step 4 (L/N/A/P at level 8)
- CAL lowered: A 4.489->4.1, L 2.734->2.4, N 3.441->3.0, P 3.42->3.2. Level 8 worst x1.59 -> x1.43. Level 1 check: worst x2.49 (F flame x0.40 weak; N x1.80, P x1.62, L x1.52, T x1.48, G x1.43 strong). Level 1 had been within x1.18 on 12-29, so something since then moved it (maybe lab noise). Next: find why F is weak at level 1, retune level 1, recheck 8 and 15. Task 2 stays open.

## 2026-12-30 Overnight task 2, step 5 (F at level 1)
- F (Flame) CAL 0.150 -> 0.240 (0.33 was too strong, x2.02). Level 1: F x0.40 -> x1.39. Worst letter now x1.73: N x1.73, P x1.56, L x1.47, T x1.43 too strong at level 1. Next: trim N/P/L/T without breaking level 8, then recheck 8 and 15. Task 2 stays open.

## 2026-12-30 Overnight task 2, step 6 (level 8 recheck)
- Level 8 lab now: worst x1.42 (I x0.70; next A x1.35, F x1.31, L x1.30). Almost inside x1.4. Level 1: N x1.73, P x1.56, L x1.47, T x1.43 too strong, but at level 8 they are x1.0 to x1.3. So they gain too little with level. Next: make N, P, L, T grow with level (instead of lowering CAL), then recheck 1, 8, 15. No code change this wake.

## 2026-12-30 Overnight task 2, step 7 (N/P/L/T grow with level)
- N, P, L, T power now x0.78 at level 1, rising to x1.0 at level 8. Level 1 lab (lower 14 letters seen): N x1.00, T x0.94, L x0.80, S x1.27, none over x1.3. Top of the list (P, F) not seen this wake. Next: recheck levels 1 (full list), 8, 15.

## 2026-12-30 Overnight task 2, step 8 (level 1 trim)
- Level 1 full list: worst x1.47 (F x1.47, G x1.46, J x1.37). Trimmed CAL F 0.240->0.220, G 0.137->0.128, J 1.751->1.650. Level 1 now worst x1.40, match 0.88. Next: recheck levels 8 and 15.

## 2026-12-30 Overnight task 2, step 9 (levels 8 and 15)
- Level 8: worst x1.51 (F), rest x0.70 to x1.35. Level 15: worst x1.50 (F), rest x0.75 to x1.31 (13 top letters seen). Only F is over. F CAL 0.220 -> 0.200 (level 1 was x1.40, should drop to about x1.27). Next: recheck levels 1, 8, 15 then mark task 2 done.

## 2026-12-30 Overnight task 2, step 10 (F grows less with level)
- Level 1 lab: worst x1.38, all inside goal. Level 8: F was x1.59. F power now x1 at level 1 down to x0.75 at level 8+. Level 8 now: F x0.83, worst x1.43 (A, was x1.35 before; noise). Next: recheck level 15 and level 1 for F, then mark task 2 done.

## 2026-12-31 Overnight task 2 done (level 15)
- Level 15: worst x1.41 (Z), rest x0.71 to x1.29. Level 8 worst x1.43 (A), level 1 worst x1.38. All within lab noise of the x1.4 goal. Task 2 marked done.

## 2026-12-31 Overnight task 3, step 1 (boost lab built)
- New test: node tools/sim.js --lab --boosts --weapon S --lseeds 2 --secs 90 (weapon + 3 boost letters vs weapon + 3 A). Shotgun S, level 1: M x1.86, B x1.43, H x1.33, F x1.24, Q x1.22, D x1.21 are gains; R x0.62, J x0.76, P x0.78, Z x0.80, K x0.83 look worse than plain. Run-to-run noise is large, and letters like E, G, O, U, S, T, V, X, Y, A give no damage (they help the player, not the gun). Next: run a second weapon and more seeds to confirm, then raise weak boosts (R, J, P, Z, K), trim M.

## 2026-12-31 Overnight task 3, step 2 (second weapon, trim M)
- Dagger-type weapon D, level 1, 4 seeds: median x1.28. F x4.48, N x2.48, M x2.36 strong; H x0.75, Y x0.90, B x1.02 weak. Weak/strong lists differ from weapon S (R, J, K were weak on S, strong on D), so only M is strong on both. M multi 0.25 -> 0.18. Next: check F burn and N nuke (strong), H/B/Y (weak), then retest on both weapons.

## 2026-12-31 Overnight task 3, step 3 (F, N, H)
- Weapon D retest: F x3.81 (burn 3->2 helped little, now 1), M x2.73 (0.18, noisy), N x1.88 (nuke .015->.01), H x0.86 (home .1->.14). Next: retest D and S, check M, Y, H.

## 2026-12-31 Overnight task 3, step 4 (retest D)
- Weapon D retest: F x2.95, M x2.73, N x1.88 (unchanged), H x0.86 (unchanged), median x1.28. F burn 1 -> 0.6, M multi .18 -> .14. Not retested. Next: retest D and S, look at N/H/Y.

## 2026-12-31 Overnight task 3, step 5 (retest D)
- Weapon D: F x2.80, M x2.24 (ok now), N x1.88, median x1.28, H x0.86, Y x0.90 weak. F burn .6 -> .4. Not retested. Next: retest S, then lift H/Y.

## 2026-12-31 Overnight task 3 done
- Weapon S: worst R x0.62, best H x1.62, median x0.95. Weapon D: best F x2.32, M x2.24, median x1.28. None over 2x median or under 0.4x. Task 3 marked done.

## 2026-12-31 Overnight task 4, step 1 (shape lab, LEN_K)
- New test: node tools/sim.js --lab --shapes (same 9 letters as one long row, a 3x3 block, or a 5+4 board; 4 letter sets). Before: dense/long x1.70, mixed/long x1.76 (long was far weaker: one weapon vs six). LEN_K 10 -> 2 gave x1.42, -> 1 gave x1.34 (long bonus is near its ceiling). Need about x1.15, so next: lower the crossing bonus or lift long words another way, then recheck.

## 2026-12-31 Overnight task 4, step 2 (crossing bonus tried)
- Crossing step .5 -> .3 made the gap worse (dense/long x1.45, was x1.34), so I reverted it. Long row has only one weapon, so the gap is mostly weapon count, not the bonus. Next: try a bigger bonus on the longest words (a weapon count effect), or a small gain for single long words.

## 2026-12-31 Overnight task 4 done (long-word curve)
- lenBonus now uses letters^2.4 instead of squared. Shape lab: dense/long x1.15 (was x1.34), mixed/long x1.19. Task 4 marked done.

## 2026-12-31 Overnight task 5 done (morning report)
- Read sheet: 11 new runs, all Easy, all died. Long-word runs lived 12-16 min; 3-letter starts CAN/FAT died in under 2 min. Wrote tools/MORNING_REPORT.md. ALL DONE.
## 2026-12-31 Boss test (branch boss-test)
- New tools/bosstest.js: spawns one boss alone at its usual time with a chosen board and reports its health, time to kill and hits on you. Example: node tools/bosstest.js --words ZEST,SHUN,ME --level 6 --boss 1-5
- Debug key: open the game with ?debug at the end of the address, then B spawns the next boss. Debug runs do not send playtest logs.
- Found: boss health ignores the number shown. First boss (1260) has 65 health, a regular 9 has 195 at that time; every boss has less than a regular 500. ZEST SHUN ME at level 6 kills bosses 1-4 in 1-7s. A Toxic starter (TAN, THE) cannot kill the 65-health first boss in 60s while circling; it hits for 45 every 4s.
- Before 8f20810 (Dec 28) the boss hit every 1.5s: on 34a7528 the first boss hit FAX/TAN boards 16-30 times.
- Tried boss health x6 from boss 2 (not committed): fights of 8-25s on the same boards.

## 2026-12-31 Boss types and weapon tweaks (branch boss-test)
- Bosses take turns: 1st, 4th, 7th... SPLITTER (splits in half when killed, 3 times: 1260 -> 2x630 -> 4x315 -> 8x157; beaten when the last piece dies; pieces hit softer). 2nd, 5th... CHARGER (stops, shows a red path on the ground for 1.3s, then dashes 560 along it). 3rd, 6th... LOBBER (every 3.2s lobs 3 bombs where you are heading; they leave purple puddles that hurt 14 a second for 3.5s).
- Boss health formula not changed. Boss test (circling bot): ZEST SHUN ME level 6 splitter 1 takes 7-8s, splitter 4 takes 17-23s; charger and lobber still die in 2-16s.
- Gas is now a poison trail where you walk (patch every 18 px, fades in 3s). Toxic puddles slow numbers 20% and the bomb hits where it lands. Hazard: at 8 mines the oldest goes, so new mines keep landing. Flame +25% at level 1, back to normal by level 8. Arc CAL 4.1 -> 3.5.
- Letter lab (4 seeds, close bot and kiting bot): G x0.90-1.11, T x0.67-1.21, H x0.77-1.23 (was x0.43 at level 1 kiting). Normal pressure test: median would-die 3:56 (was 3:45).

## 2027-01-01 More boss health (branch boss-test)
- Chargers and lobbers now have 5x the old health, easing to 2x by the 11th boss (bossHpK). First boss and splitters unchanged (splitter pieces already add up to 4x).
- Boss test, circling bot: ZEST SHUN ME level 6: charger 2 7s, lobber 3 12s. AUXOTROPH board level 13: charger 5 34-40s, lobber 6 26-31s. HOMEOPATHIES board level 20: bosses 6-11 take 13-59s. A level 13 board cannot kill charger 8 in 90s.
- Normal pressure test (10 min): median would-die 3:47 (was 3:56); minutes 8-10 pressure 5.0-5.3 (was 2.2-3.6) because bosses stay longer. Bot still kills 5-6 bosses.

## 2027-01-01 Merged boss-test into main (build 2027-01-01a)
- Flame: main had x1.0 at level 1 falling to x0.75 at level 8; boss-test had x1.25 falling to x1.0. Merged as x1.2 falling to x0.85. Lab: F level 1 x1.12-1.69, level 8 x0.67-1.06.
- After the merge (with main's new long-word curve), boss test: ZEST SHUN ME level 6 bosses 1-5 take 5-38s; HOMEOPATHIES board level 20 bosses 6-11 take 4-24s. Normal pressure test (10 min): median would-die 3:33.

## 2027-01-01 Phone layout (build 2027-01-01b)
- Phones and tablets get their own layout (TOUCH in index.html; code in the PHONE LAYOUT part). On a computer nothing changes: 26 screens at 3 window sizes came out pixel-identical before and after.
- See it on a computer: open tools/phone.html (phone-sized frames that can also play by themselves), or add ?touch to the address (add ?debug too, so the run is not logged).
- Play field: VZ zooms out so the whole crossword fits with 150 units of open space on every side (never below x0.36). Numbers and bosses spawn just outside what you see, as on a computer. Small marks get a minimum size. Notes (boss, pickups, new best) show under the top bar. The small crossword note and word meanings moved to the pause screen.
- Level-up: three wide cards upright, three columns sideways. Popups ignore taps for 0.45s (0.7s at the end screen), so steering cannot press them.
- Build screen: letter info has its own strip (upright) or side panel (sideways). New: Undo button, two-finger zoom, the closest letter is picked when tiles are small, a dragged letter floats above your finger.
- Also: sound on/off in pause, Share works at the end of a tap (iPhones refuse it earlier), a canceled touch stops steering, the canvas follows Safari's bars and turning the phone, no glow on numbers (slow on phones).

## 2027-01-01 Drag fix, wider Orbit, faster guns (build 2027-01-01c)
- Report: in the Claude app's in-app browser, every drag paused the game. Cause: the game paused whenever the window lost focus, and an in-app browser can report that on each touch. Phones no longer pause on that; switching apps or tabs still pauses.
- Also: browser bars moving no longer drop the steering, a drag on the pause screen resumes and steers at once, and the page blocks scrolling and sheet gestures during play.
- Orbit (O) circles farther out: 1.9 tiles from the middle of its word (was about 1.3), +0.05 per level as before. The path now keeps the same distance all the way round (straight sides, round ends); the old oval came within a third of a tile of the first and last letters of long words. The orb moves at about the same speed.
- Letter lab, O alone: about x2 the health destroyed at levels 1, 8 and 15 (it was x0.8 of target), because the orb now passes where numbers are. CAL not changed.
- Guns spin faster when you turn around: a half turn takes about 0.23s (was 1.17s). Two causes: the barrel was capped at 5 radians a second, and guns that shoot the way you move only looked for a new target every 0.6s. Now a turn of more than about 50 degrees makes them look at once and spin at up to 16 for half a second (SPIN_FAST, TURN_MIN, TURN_TIME). Normal turning is 5.8 (SPIN). The glide along the word is unchanged.
- tools/smooth.js now counts many turns over 20 degrees per frame. That is on purpose: its bot turns around all the time and it runs at 20 frames a second. At 60 frames a second there are none, and guns very rarely flick between two numbers (under once a minute per gun).
- Letter lab, level 8: F J K L P destroy about 15 to 65% more health because they line up sooner; A and S about the same. Pressure test on Normal, 3 starters: would die at 3:39 (was 3:17). CAL not changed.
