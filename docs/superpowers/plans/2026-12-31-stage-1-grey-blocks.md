# Stage 1: Grey Blocks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A motorbike that is fun to ride around eight plain streets, on a computer and on a phone, so five people can be asked whether they want another lap.

**Architecture:** Riding, streets and laps are plain functions with no graphics, so they can be tested. The 3D scene only draws their state. The page runs the clock and the buttons.

**Tech Stack:** TypeScript, Vite, Three.js, Vitest.

**Spec:** `docs/DESIGN.md`, sections 7 and 9 (stage 1 only)

## Global Constraints

- The bike moves forward by itself. The player steers and brakes.
- Touching a wall slows the bike. It never ends the game or traps the bike.
- Eight streets, three shortcuts, 50 to 80 buildings, plain grey boxes.
- Camera behind and above at about 45 degrees.
- Keyboard, and two thumbs on a phone: left side, right side, both to brake.
- A pause button. No flashing, no strong camera shake.
- No orders, money, energy, rating, sound, Arabic or real map in this stage.
- No location of the owner, no real company names.

## Review Focus

- Riding straight into a wall and doing nothing: the bike turns along it and keeps moving.
- Switching to another tab while a key is held: the game pauses and no key stays stuck.
- A slow or very fast screen: the bike rides the same distance.
- Saved best time missing or blocked by the browser: the game still runs.
- Turning the phone or resizing the window: the picture still fits.

### Task 1: Streets and buildings

**Files:** `src/world.ts`, `test/world.test.ts`

**Produces:** `STREETS: Street[]`, `GATES: Point[]`, `START`, `nearest(x, z): Near`, `buildings(): Building[]`

- [x] Tests: 8 streets and 3 shortcuts; every street end touches another street; 50 to 80 buildings; no building on a street; no two buildings overlap
- [x] Implement, run `npm test`, commit

### Task 2: Riding

**Files:** `src/bike.ts`, `test/bike.test.ts`

**Consumes:** `nearest`. **Produces:** `newBike(): Bike`, `step(bike, {steer, brake}, dt)`

- [x] Tests: speeds up alone; steers both ways; braking turns tighter; never leaves the street under random input; a head-on wall does not trap it; same distance at 30 and 144 pictures per second
- [x] Implement, run `npm test`, commit

### Task 3: Laps

**Files:** `src/lap.ts`, `test/lap.test.ts`

**Consumes:** `GATES`. **Produces:** `newLap()`, `updateLap(lap, x, z, dt): "riding" | "gate" | "done"`, `loadBest()`, `saveBest(t)`

- [x] Tests: gates count only in order; a simple robot rider finishes a lap in 30 to 70 seconds; blocked storage does not break the game
- [x] Implement, run `npm test`, commit

### Task 4: The game on screen

**Files:** `index.html`, `src/style.css`, `src/input.ts`, `src/scene.ts`, `src/minimap.ts`, `src/main.ts`, `test/input.test.ts`

- [x] Tests for `Controls`: keys, two thumbs, clearing on blur
- [x] Implement, then ride a real lap in a browser at computer and phone size with no errors
- [x] Move the project to the MacBook and run the tests there
