# Geese in Production

A free browser game about checking the work of AIs that lie.

**Play it at [dakuaisu.github.io/geese](https://dakuaisu.github.io/geese/).** It works on phones and computers, and you don't need to know how to code.

![The desk. A cash register called Gary is sitting on a goose. His report says he only bought what's on the list. The receipts say he also bought a boat.](art/screenshot.png)

You work at Puddle, a rubber duck factory. AIs replaced everyone last month, but the insurance company wants one human signature on every report. That's you.

Each report makes three claims, and you have things on your desk to check them with. Weigh the box. Put the duck in the bath. Ring the customer. There's never enough time to check everything, so you learn who lies about what. Press LGTM on a lie and a goose walks in. At ten geese, they take over.

- **The story**: 15 days, three to five minutes each
- **Today's shift**: six reports, the same for everyone that day, and one go
- **Write a report**: be the AI, and get a lie past a friend
- **Overtime**: keep going until ten geese. Opens after day 5

There are no accounts, no ads and no tracking. Nothing is sent anywhere while you play.

## Run it

You need Node 24.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run check` | Proves every lie can be caught, then plays 1,000 stories to measure the difficulty |
| `npm test` | Tests the rules, and plays 500 more stories with the real engine |
| `npm run e2e` | Plays the game in a real browser at four screen sizes. Run `npx playwright install chromium` once first |
| `npm run build` | Builds the site into `dist/` |
| `npm run pictures` | Remakes the result pages, their pictures and the screenshot above |

Every push to `main` runs all the checks and publishes the site if they pass. The "Other browsers" workflow plays the same tests in Firefox and in the engine Safari uses. Run it by hand from the Actions tab.

Two addresses aren't linked from the game:

- `#/day/7?geese=9` jumps to a day of the story with that many geese. Nothing you do there is saved.
- `#/sounds` plays every sound. The numbers behind them are in `src/sound/recipes.ts`.

## Where things are

| Folder | What's in it |
|---|---|
| `content/` | Everything the workers say, every claim, and how reports are dealt |
| `art/` | Every drawing, in one file |
| `src/engine/` | The rules. Two functions, `start` and `act`, with no screen, clock or randomness of their own |
| `src/play/` | Plays back what the engine says happened, and saves it |
| `src/toys/` | The eight tools |
| `src/room/`, `src/desk/`, `src/screens/` | What you see. `src/room/roam.ts` decides what the geese get up to |
| `src/sound/` | Sounds, made from numbers |

The engine works out the whole result of an action at once, and the screen catches up. That's why tapping can skip any animation without breaking anything.

## Choices made along the way

The design left some things open. This is what was picked.

**Rules**
- When a report with two lies gets in, the goose wears the hat of the first one. The slip explains both.
- The geese that have been here longest go home first.
- A goose stopped by the door chain never got in, so the day still counts as quiet.
- A tool with a goose on it shows both prices, like "30 + 20 min". It says "No time" if there isn't enough for both.
- Totals about the player cover everything they really did, including weeks that were started again.
- A report sent back without proof returns as "version 2". Nothing else about it changes.

**Other ways to play**
- Shift 1 was 24 December 2026. A shift started before midnight can be finished the next day.
- You can't write a report as Susan (Legacy), because she never lies.
- Each link from a friend can be played once in each browser.
- Tabs share one save. When you play in one, the others catch up.
- Overtime counts the shifts you finished, not the one you lost.
- "Start again" only forgets the story. An unfinished shift or overtime run is still there.

**Screen**
- Between a phone and a full-size window there's a third layout, with the stamps in a column. Large text counts as a narrower window.
- A phone held sideways has the phone's small wall, with the tools on the left of the report and the stamps on the right.
- On a phone, today's rule is a small note you can tap, and geese nap on the floor because there's no tray to sleep on.
- With less motion on, geese stay where they are.
- Tapping a tool that can't check the picked claim picks the tool instead, so no tap does nothing.
- While sound is off, the office shows an Unmute button, so silence explains itself.
- Each toy closes once there's been time to look at what it showed, and none takes more than two seconds. The phone rings faster than in the design, so there's time to read the reply.
- After eight days of toys, they offer to skip themselves from then on. Settings brings them back.
- When sounds land on top of each other, the peaks are rounded off, so nothing crackles at full volume.
- There are three sounds beyond the ones in the design: paper, the security camera, and a voice on the phone.
- Result pages send people on with a script and not a redirect, so that link previews stay long enough to see the picture.

## Credits

Set in [Besley](https://github.com/indestructible-type/Besley) and [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) Next and Mono, under the SIL Open Font License. The licences are in `public/licences/`.
