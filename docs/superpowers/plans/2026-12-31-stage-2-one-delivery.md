# Stage 2: One Delivery

**Goal:** a stranger can collect one order, handle "five more minutes", deliver it and get paid, without help.

**Spec:** `docs/DESIGN.md`, sections 4 (five more minutes), 5 (numbers), 6 (receipt) and 9 (stage 2 only).

**Not in this stage:** the 180 second clock, energy, sun and shade, wrong pin, parking, stars, sound, Arabic, the Doha look.

**Kept from stage 1:** the practice lap, because its test with five people has not happened yet.

## Rules (`src/order.ts`, no graphics)

- Money starts at QAR 0, rating at 4.80. The clock counts up and stops while the player reads.
- The first restaurant always says "five more minutes".
- Trust them: 5 seconds, or 12 seconds four times in ten. After 12 the customer complains (-0.08).
- Message the customer, then wait: the same, plus 2 seconds, and never a complaint.
- Leave: 2 seconds, no pay, -0.04. A new order comes from another restaurant, and that food is ready.
- A delivery pays QAR 14. Without a complaint the rating gains 0.02.

The waiting times are the ones used in the balance test for the approved plan.

## Tasks

1. `src/order.ts` and `test/order.test.ts`: every choice, both waits, places are on streets and far enough apart, arriving in the wrong place does nothing.
2. Scene: the light can stand anywhere, turquoise for the restaurant and orange for the customer.
3. Page: order message, the choice, the wait, the receipt, "Deliver again", and the practice lap.
4. Ride a delivery in a browser for each choice, at computer and phone size, then move it to the MacBook.
