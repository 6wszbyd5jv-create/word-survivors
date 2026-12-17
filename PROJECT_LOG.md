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
