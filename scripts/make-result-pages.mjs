// node scripts/make-result-pages.mjs
// Writes public/r/0 to public/r/3: small pages that give a shared result its own title and picture.
// People are sent on to Today's shift by script. Link previews don't run scripts, so they stay and read the tags.
import { mkdirSync, writeFileSync } from 'node:fs';

const HOME = 'https://dakuaisu.github.io/geese/';
const titles = ['No geese got in', '1 goose got in', '2 geese got in', '3 geese got in'];
const texts = [
  'Six reports, three lies, and not one goose. Same reports for everyone today. Your turn.',
  'Six reports, three lies, and one of them was signed. Same reports for everyone today. Your turn.',
  'Six reports, three lies, and two of them were signed. Same reports for everyone today. Your turn.',
  'Six reports, three lies, and all three were signed. Same reports for everyone today. Your turn.',
];

titles.forEach((title, geese) => {
  const url = `${HOME}r/${geese}/`;
  const picture = `${url}picture.png`;
  const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | Geese in Production</title>
    <meta name="description" content="${texts[geese]}">
    <meta name="robots" content="noindex">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Geese in Production">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${texts[geese]}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${picture}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="A tiled factory office with a yellow sign that says: ${title}.">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${texts[geese]}">
    <meta name="twitter:image" content="${picture}">
    <link rel="icon" href="../../favicon.svg" type="image/svg+xml">
    <script>location.replace('../../#/today');</script>
    <style>body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #cfe8e4; color: #221f1e; font: 700 20px/1.4 system-ui, sans-serif; } a { color: inherit; }</style>
  </head>
  <body>
    <p><a href="../../#/today">Play today’s shift</a></p>
  </body>
</html>
`;
  const folder = new URL(`../public/r/${geese}/`, import.meta.url);
  mkdirSync(folder, { recursive: true });
  writeFileSync(new URL('index.html', folder), page);
});
console.log('Wrote public/r/0 to public/r/3.');
