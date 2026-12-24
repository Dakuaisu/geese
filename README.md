# Geese in Production

A free browser game about checking the work of AIs that lie.

**Play it at [dakuaisu.github.io/geese](https://dakuaisu.github.io/geese/).**

You work at Puddle, a rubber duck factory. AIs replaced everyone last month, but the insurance company wants one human signature on every report. That's you. Weigh the box. Put the duck in the bath. Press LGTM on a lie and a goose walks in. At ten geese, they take over.

It's being built one step at a time. The story and all three other ways to play are there now.

## Run it

You need Node 24.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run check` | Proves every lie can be caught, then plays 1,000 stories to measure the difficulty |
| `npm test` | Tests the rules |
| `npm run e2e` | Plays the game in a real browser, at four screen sizes. Needs `npx playwright install chromium` once |
| `npm run build` | Builds the site into `dist/` |
