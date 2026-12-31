# Stage 5: Arabic, sound and the story

**Goal:** a finished first version that an employer or a player can open in English or Arabic.

**Spec:** `docs/DESIGN.md`, sections 7 and 9.

## Decisions

- **Texts:** all in `src/messages.ts`, one object for each language with the same shape, so TypeScript finds a missing text. The English page texts stay in `index.html`; `data-t` names connect them to the Arabic ones.
- **First language:** a link with `?lang=ar` or `?lang=en`, then the last choice, then the language of the browser.
- **Reviews:** the rules store a name for each review, not its words.
- **Sound:** `src/sound.ts`, Web Audio only, no files. It starts after the first tap, because browsers require that. It is silent during cards and pauses, except for short signals.
- **Story page:** `how/index.html`, a plain page without scripts, in English. It says that AI wrote the code, that no rider was interviewed and that no group test has happened.

## Checks

- [x] Tests: every page text, street, restaurant, dish, answer and result exists in Arabic
- [x] All rules and balance tests
- [x] All seven choices played in a browser, with Arabic and English
- [x] Sound measured: engine, signals, mute and pause
- [ ] Sound judged by a person
- [ ] The Arabic approved by Mohannad
- [ ] Three of five people start another shift without being asked
