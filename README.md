# Five More Minutes

A small 3D browser game about a food delivery rider. The game is set in Doha. Speed alone will not win: the rider has to balance money, rating and energy.

**This is stage 3: a full shift.** You have three minutes, up to five orders and three goals: earn QAR 50, keep a rating of 4.75, and finish with 20 energy. Wide roads are quick but sunny, and the sun costs energy. Narrow lanes are shaded but slower. On the way you meet late kitchens, a wrong map pin and a door with no parking. The city is still grey boxes on purpose.

## Play it

**[Play in your browser](https://boombloom.github.io/five-more-minutes/)**, on a computer or a phone. Nothing to install.

To run it yourself, you need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open the address it shows. To try it on a phone, run `npm run phone` and open the "Network" address on a phone that uses the same Wi-Fi.

| | Computer | Phone |
|---|---|---|
| Steer | Left and right arrows, or A and D | Hold the left or right side |
| Brake | Space, or down arrow | Hold both sides |
| Pause | P or Escape | Pause button |

## The tests with people

These have not happened yet. So far only automatic tests and simulated riders have played the game.

- **Riding:** five people choose "Just ride a lap", with no help. It passes if four of the five then choose "Another lap". The last screen shows how many laps each person rode.
- **A full shift:** a stranger finishes the first delivery without help. Different people make different choices, and can explain why they won or lost.

## How the balance is checked

`test/balance.test.ts` lets robot riders play whole shifts on the real streets in eight styles. The test fails if one simple habit becomes the best answer: mixing sun and shade must beat always taking the sun or always taking the shade, and careful answers must beat shortcuts. Robots can check the rules. They cannot check the fun.

## Who made it

The idea and the design decisions are by Mohannad Abuimeish. AI tools wrote the code from those decisions and ran the automatic tests. The full plan is in [docs/DESIGN.md](docs/DESIGN.md).

## For developers

TypeScript, Vite and Three.js. The rules of the game (`src/world.ts`, `src/bike.ts`, `src/shift.ts`, `src/lap.ts`, `src/input.ts`) do not know about the 3D picture (`src/scene.ts`), so they can be tested alone.

```bash
npm test
npm run build
```
