# Five More Minutes

A small 3D browser game about a food delivery rider. The game is set in Doha. Speed alone will not win it: the rider has to balance money, rating and energy.

**This is stage 1: only the riding.** Grey boxes, a motorbike, eight streets with three narrow shortcuts, and one lap. There are no deliveries yet. The question for this stage is simple: is the riding fun enough that people ask for another lap?

## Play it

You need [Node.js](https://nodejs.org) 22 or newer.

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

## The test

Five people ride one lap each, with no help. At the end of the lap the game offers "Another lap" or "I'm finished". Stage 1 passes if four of the five choose another lap. The last screen shows how many laps each person rode.

## Who made it

The idea, the design decisions and the testing are by Mohannad Abuimeish. AI tools wrote the code from those decisions. The full plan is in [docs/DESIGN.md](docs/DESIGN.md).

## For developers

TypeScript, Vite and Three.js. The rules of the game (`src/world.ts`, `src/bike.ts`, `src/lap.ts`, `src/input.ts`) do not know about the 3D picture (`src/scene.ts`), so they can be tested alone.

```bash
npm test
npm run build
```
