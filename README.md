# Five More Minutes

A small 3D browser game about a food delivery rider. The game is set in Doha. Speed alone will not win it: the rider has to balance money, rating and energy.

**This is stage 2: one delivery.** Collect an order, deal with a kitchen that needs "five more minutes", bring the food to the customer and get paid. The city is still grey boxes on purpose. "Just ride a lap" from stage 1 is still there for the riding test.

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

## The tests with people

These have not happened yet. So far only automatic tests and simulated riders have played the game.

- **Riding:** five people choose "Just ride a lap", with no help. It passes if four of the five then choose "Another lap". The last screen shows how many laps each person rode.
- **One delivery:** a stranger chooses "Start a delivery" and finishes it without help.

## Who made it

The idea, the design decisions and the testing are by Mohannad Abuimeish. AI tools wrote the code from those decisions. The full plan is in [docs/DESIGN.md](docs/DESIGN.md).

## For developers

TypeScript, Vite and Three.js. The rules of the game (`src/world.ts`, `src/bike.ts`, `src/order.ts`, `src/lap.ts`, `src/input.ts`) do not know about the 3D picture (`src/scene.ts`), so they can be tested alone.

```bash
npm test
npm run build
```
