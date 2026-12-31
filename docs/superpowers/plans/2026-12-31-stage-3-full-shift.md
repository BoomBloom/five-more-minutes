# Stage 3: A Full Shift

**Goal:** three minutes, up to five orders, all four problems, three goals and a receipt.

**Spec:** `docs/DESIGN.md`, sections 3 to 6.

**Not in this stage:** the Doha look, real map shapes, sound and the mute button, Arabic, the page about how the game was made (the button opens the README for now).

- `src/shift.ts`: the rules and numbers. `src/messages.ts`: every text. `src/picture.ts`: the receipt as a picture.
- `src/world.ts`: `inShade(x, z)`. Lanes are shaded, roads are sunny except in a building's shadow. The picture and the rules use the same sun.
- `test/shift.test.ts`: every choice and every ending. `test/balance.test.ts`: whole shifts by robot riders in eight styles.
- The single delivery from stage 2 became the first two orders of the shift. The practice lap stays.
