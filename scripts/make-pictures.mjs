// npm run pictures
// Takes the pictures for link previews and the README from the real game.
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4180, strictPort: true } });
const home = 'http://localhost:4180/geese/';
const browser = await chromium.launch();

const kinds = ['count', 'people', 'code', 'boast'];
const story = (geese) => ({
  shape: 1,
  settings: { sound: true, volume: 0.6, text: 100, lessMotion: true, quickTools: false },
  earned: { met: true, taught: 3, daysDone: 0, seen: [], shifts: {}, bestOvertime: 0 },
  atWork: false, picks: {},
  games: { today: null, overtime: null, friend: null, story: { mode: 'story', phase: 'morning', day: 1, lastGoose: 0, items: [], gosling: false, geese: Array.from({ length: geese }, (_, id) => ({ id: id + 1, kind: kinds[id % kinds.length] })) } },
});

/** The office with some geese in it, a big sign, and nothing on the desk but the stamps. */
async function office({ geese, sign, path, withGary = false }) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript((save) => localStorage.setItem('geese:v1', JSON.stringify(save)), story(geese));
  await page.goto(home);
  await page.locator('.menu').waitFor();
  await page.addStyleTag({ content: `
    :root { --u: 1px !important; }
    .game { grid-template-rows: 510px 120px !important; min-height: 0 !important; }
    .menu, .door-hit { display: none !important; }
    .sign { left: 50% !important; top: 34px !important; width: max-content !important; padding: 14px 40px 20px !important; transform: translateX(-50%); border-width: 8px !important; border-radius: 16px !important; font: 900 76px/1.05 Besley, serif !important; }
    .sign p { font: inherit; } .sign small { display: block; margin-top: 12px; font: 700 27px/1.2 'Atkinson Hyperlegible Next', sans-serif; }
    .worker.nobody { left: 50%; width: 340px; margin-left: -170px; bottom: -52px; }
    .flock { --bird: 236px !important; } .bird { bottom: -40px !important; }
    .desk { padding: 0 !important; }
  ` });
  if (withGary) {
    // Every AI in this picture is sitting on a goose.
    await page.evaluate(() => {
      const chair = document.querySelector('.worker.nobody');
      chair.style.cssText = '--c:#3b3f47; width: 272px !important; margin-left: -136px !important; bottom: -36px !important;';
      chair.innerHTML = '<use href="#chair"/><g transform="translate(22 22) scale(.92)"><use href="#goose-body"/><use href="#hat-quality"/><use href="#goose-head"/></g><g transform="translate(18 -58) scale(.94)"><use href="#gary"/></g>';
    });
  }
  await page.evaluate(({ title, line }) => {
    document.querySelector('.sign').innerHTML = `<p>${title}</p><small>${line}</small>`;
    const places = { 1: [73], 2: [73, 25], 3: [76, 24, 8] };
    const birds = [...document.querySelectorAll('.bird')];
    birds.forEach((bird, i) => {
      bird.style.setProperty('--x', String((places[birds.length] ?? [])[i] ?? 50));
      const turn = bird.querySelector('.turn');
      if (i === 0) delete turn.dataset.flip; else turn.dataset.flip = '';
    });
    const stamps = document.createElement('div');
    stamps.innerHTML = '<svg viewBox="0 0 120 132" style="position:absolute;left:470px;bottom:26px;width:112px;--c:#1a7f45"><use href="#stamp"/></svg><svg viewBox="0 0 120 132" style="position:absolute;left:618px;bottom:26px;width:112px;--c:#c8321f"><use href="#stamp"/></svg>';
    document.querySelector('.desk').append(stamps);
  }, sign);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path });
  await context.close();
}

await office({ geese: 3, sign: { title: 'Geese in Production', line: 'AIs write the reports. You sign them.' }, path: 'public/picture.png', withGary: true });
const results = ['No geese got in', '1 goose got in', '2 geese got in', '3 geese got in'];
for (const [geese, title] of results.entries()) await office({ geese, sign: { title, line: 'Geese in Production, today’s shift' }, path: `public/r/${geese}/picture.png` });

// The desk, for the README. The same reports are dealt every time, so its description stays true.
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => { crypto.getRandomValues = (list) => list.fill(3); Math.random = () => 0.4; });
await page.addInitScript((save) => localStorage.setItem('geese:v1', JSON.stringify(save)), { ...story(0), settings: { ...story(0).settings, lessMotion: true, quickTools: true } });
await page.goto(`${home}#/day/5?geese=5`);
await page.getByRole('button', { name: 'Thanks, Chip' }).click();
await page.getByRole('button', { name: 'Start work' }).click();
await page.getByRole('button', { name: 'I only bought what’s on the list.' }).click();
await page.waitForTimeout(500);
const receipts = page.locator('.tool[data-tool=receipts]');
if (await receipts.getAttribute('data-goose')) {
  await receipts.click();
  await page.getByRole('button', { name: 'Move it' }).click();
  await page.waitForTimeout(600);
}
await receipts.click();
await page.waitForTimeout(1200);
await page.screenshot({ path: 'art/screenshot.png' });

await browser.close();
await new Promise((done) => server.httpServer.close(done));
console.log('Took public/picture.png, public/r/0 to 3, and art/screenshot.png.');
process.exit(0);
