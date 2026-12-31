# Five More Minutes: plan for the first version

**31 December 2026. Status: approved by Mohannad. All five stages are built. They still need their tests with real people.**

Ideas, sources and history are in BRAINSTORM.md (kept outside this project). "My call" marks a choice Claude made that Mohannad can change.

## 1. What it is and why

A free browser game. You ride a delivery motorbike through a small model of Doha for three minutes and try to earn enough, keep customers happy and not burn out.

**For employers:** proof that Mohannad can find real problems, choose what matters, write clear rules, test with people and improve. AI tools write the code, and the project page says so.

**For players:** a short, funny and slightly stressful ride they want to try again.

## 2. Goals and limits

**It works if:**
- A stranger finishes a shift without help.
- Three of five test players start a second shift without being asked.
- Players can explain why they won or lost.

**Not in the first version:** traffic, crashes with people, upgrades, more areas, accounts, online scores, a story, sound recorded by actors.

**It must never:** make the rider the joke, use real company names, or invent quotes from riders.

## 3. One shift

A hot late afternoon in May. This avoids the summer months, when daytime motorbike deliveries were banned in Qatar in 2025.

| Order | What happens | What the player learns |
|---|---|---|
| 1 | No problem. Collect and deliver | How to ride and where the shade is |
| 2 | "Five more minutes" | Waiting is unpaid |
| 3 | The map pin is wrong | Asking for help can save time |
| 4 | Nowhere legal to park at the door | A fast choice can be expensive |
| 5, if time allows | The same restaurant says "five more minutes" again | Use what you learned |

Good players finish four or five orders. The order of problems stays the same in the first version, so test players can be compared. Mixing them comes later.

## 4. The four problems

The game stops completely while the player reads and chooses. The time cost is taken off afterwards.

### Five more minutes
The food is not ready. The restaurant asks you to wait outside.

| Choice | Result |
|---|---|
| Trust them | A short or long wait. After a long one, the customer complains |
| Message the customer, then wait | 2 seconds more, but the customer stays happy |
| Leave the order | No pay and a small rating loss, but you save the time |

### Sun or shade
On every trip there is a short sunny way and a shaded way that takes about 9 seconds longer. There is no pop-up. You choose by riding.

### Wrong pin
You arrive and nobody is there.

| Choice | Result |
|---|---|
| Call the customer | They may answer and guide you. If not, you lose time and then get a message |
| Search by yourself | Sometimes quick, sometimes slow. A long search brings a complaint |

### Parking

| Choice | Result |
|---|---|
| Stop at the door | Fast, but there is a risk of a QAR 15 fine |
| Park legally and walk | 6 seconds. Always safe |

**A kind moment (my call):** a customer you kept informed sometimes hands you cold water, worth 10 energy. Riders in Doha told a reporter that water is what they would ask for.

## 5. The numbers

| | Start | Goal | How it changes |
|---|---:|---:|---|
| Time | 180 seconds | | Always running, except during choices |
| Money | QAR 0 | QAR 50 | QAR 14 for each delivery, minus fines |
| Rating | 4.80 | 4.75 or higher | +0.02 good delivery, -0.08 complaint, -0.04 cancelled order |
| Energy | 100 | 20 or more | -12 for each delivery, up to -10 more in the sun |

**One star for each goal, three in total (my call).** A beginner still gets something, and there is a reason to try again. If energy reaches zero, the shift ends early.

### Balance test

Claude ran 4,000 pretend shifts for each style of play (`balance-test.py`). These are guesses, not real players: each trip was assumed to take about 30 seconds. The water gift was not included.

| Style of play | All three stars |
|---|---:|
| Half shade, half sun, messages customers | 90% |
| Always shade | 70% |
| Always sun | 0% |
| Always parks at the door | 54% |
| Cancels every slow order | 0% |
| Rushes everything | 0% |
| Slow beginner | 0%, but usually two stars |

**What this found:** with the first numbers, always choosing shade won every time. Making the shaded way slower and the sun harder fixed that.

**Still weak:** messaging the customer is almost always the best answer, and the rating goal is too easy for careful players. Fix these with real players in stage 3.

### Balance test on the real streets

Stage 3 replaced the guesses with robot riders in the game itself. Stage 4 moved them to the real streets, so the numbers were measured again: 12 shifts for each style (`test/balance.test.ts`). Still robots, not people.

| Style of play | All three stars |
|---|---:|
| Average rider, mixes sun and shade | 92% |
| Average rider, always shade | 42% |
| Average rider, always sun | 42% |
| Good rider, careful | 100% |
| Good rider, stops at the door | 58% |
| Good rider, leaves late orders | 8% |
| Rushes everything | 0% |
| Slow beginner | 0%, but usually two stars |

**Choices Claude made while building:** narrow lanes are shaded and wide roads are sunny; the noodle kitchen is slow or quick for the whole shift, so the second visit can be learned from; a customer who was messaged or called gives water half of the time.

## 6. The end: a shift receipt

It looks like a delivery app receipt and can be saved as a picture.

- Pay, fines and total
- Minutes spent waiting without pay
- Final rating and energy, with the stars
- Two or three short customer reviews that match what you did, for example: "Told me the kitchen was late. Food was hot. 5 stars."
- Two buttons: **One more shift** and **How this game was made**

## 7. Look and controls

- **Place:** 50 to 80 buildings, about eight connected streets and three shortcuts, from Msheireb and Souq Waqif. Street and building shapes come from OpenStreetMap, with a visible credit.
- **Built in stage 4:** 116 buildings along 16 streets (7 wide roads, 6 lanes, 3 shortcuts). That is more than planned, because the real streets only connect well with all of them. Another 135 real buildings stand further away as a background.
- **Look:** an architect's model. Cream, dusty rose and turquoise, dark roads, an orange delivery box, low sun and long shadows. Shadows show where the shade is.
- **Camera:** behind and above. Stage 4 made it a little lower and further back, so the landmarks and the towers of West Bay can be seen.
- **Riding:** the bike moves forward by itself. You steer and brake (my call). This is easy to learn, and the same controls work on a phone with two thumbs.
- **Walls:** touching one slows you down. It never ends the game.
- **Screen:** time, money, rating and energy at the top. Problems appear as phone messages.
- **Languages:** English first, then Arabic in stage 5. Mohannad writes or approves the Arabic.
- **Arabic, built in stage 5:** the whole screen turns to right to left. "Left" and "Right" stay on their real sides. Claude wrote the first draft, including the name خمس دقايق بس. Mohannad still has to approve it.
- **Sound, built in stage 5:** engine, tyres, street noise and short signals, all made by code. A speaker button and the M key turn it off.
- **Device:** computer first. Phone steering is tried in stage 1.
- **Comfort:** a pause button, a mute button, and no flashing or strong camera shake.

## 8. How to build it: three ways

| Way | Good | Bad |
|---|---|---|
| **Web game, simple 3D (TypeScript and Three.js)** | Opens from a link, works with real map shapes, AI tools know it well | We build the riding feel ourselves |
| Unity, exported to the web | Many ready parts for bikes and physics | Large download, slower to open, weaker on phones |
| Web game, flat 2D from above | Fastest to finish | Loses the model city you chose, and shade is harder to see |

**Chosen: the first.** Approved with this plan.

## 9. Stages

Each stage must pass before the next one starts.

| Stage | What gets built | Pass |
|---|---|---|
| 1. Grey blocks | A bike, eight streets, plain boxes, computer and phone steering | Four of five people choose to ride another lap |
| 2. One delivery | Collect, deliver, get paid, plus "five more minutes" | A stranger finishes it without help |
| 3. A full shift | All four problems, the three goals and the receipt | People make different choices and understand the result |
| 4. The Doha look | Real building shapes, colours, light and signs | People recognise the place, and it runs smoothly on an ordinary laptop |
| 5. Finish | Arabic, sound, and the page about how it was made | Three of five start another shift without being asked |

If stage 1 fails twice, change the riding before adding anything else.

**Mohannad does:** find five people for each test, watch them without helping, write down what confuses them, decide what changes, and approve the Arabic.

**AI tools do:** the code, the map, the art and the first draft of the texts.

## 10. Where the problems come from

| Problem | Source | How strong |
|---|---|---|
| Food not ready, waiting outside | [Doha News, 2022](https://dohanews.co/the-true-cost-of-lunch-delivery-riders-urge-protection-from-scorching-summer-heat/): all the riders interviewed said restaurants make them wait outside. Also a US driver survey | Strong, and local |
| Heat | Doha News and Qatar's summer rules | Strong, and local |
| Wrong address | [Study of 10 riders in India, 2024 interviews](https://pmc.ncbi.nlm.nih.gov/articles/PMC12990256/): riders lost income because of wrong addresses | Small study, not local |
| Customer does not answer | [US survey of 500 drivers](https://firstorion.com/case-studies/2022-food-delivery-report): about two thirds had a call ignored | Large, but by a company that sells phone call products |
| Blamed for other people's mistakes | The India study and driver comments in the US survey | Used for the customer reviews |
| Parking | Study of riders in Qatar, linked in BRAINSTORM.md | Local |

**Not done:** nobody has talked to a rider for this project. The project page must say the research came from published interviews and surveys. If Mohannad meets a rider later, the questions are ready in BRAINSTORM.md.

## 11. Before building

1. Mohannad approves this plan.
2. Create the project `five-more-minutes` in Orca on the MacBook.
3. Start with stage 1 only.
