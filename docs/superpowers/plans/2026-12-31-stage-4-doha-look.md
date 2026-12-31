# Stage 4: the Doha look

**Goal:** people recognise the place, and the game runs smoothly on an ordinary laptop. The riding does not change.

**Spec:** `docs/DESIGN.md`, sections 7 and 9.

## Decisions

- **Map:** real streets and building shapes from OpenStreetMap, about one third of real size (`src/streets.ts`, `src/city.json`, made by `tools/make-city.mjs`). Buildings are lower than life, so the player can see over them.
- **Two styles** (`src/city.ts`): Msheireb has clean cream and rose blocks with tall windows and turquoise screens. Souq Waqif has mud walls, wooden beams, wooden doors, roof teeth and striped cloth.
- **Landmarks:** Al Koot Fort, Souq Waqif mosque, the Fanar, the clock tower, Al Shuyukh mosque, and the West Bay towers across the water. Simplified, not exact.
- **Signs** (`src/signs.ts`): Arabic and English. Real street names; invented restaurants. The Arabic waits for Mohannad's approval. Three shortcuts have no official name, so theirs are descriptions.
- **Light:** late afternoon. The shadows and the energy rule use the same sun.
- **Credit:** "© OpenStreetMap contributors" on the start card and under the small map.

## Speed

- Every building is one mesh. Shadows are drawn once, because only the bike moves.
- If a computer shows fewer than 45 pictures per second, the game lowers the sharpness step by step.

## Checks

- [x] All rules and balance tests on the new map
- [x] All seven choices in a browser, computer and phone size
- [x] A full lap with the keys at both sizes
- [x] A run without a graphics card
- [ ] A real laptop and a real phone
- [ ] People who know Doha recognise the place
