// node scripts/check-content.mjs
// Proves the content is fair, then plays the story with different kinds of player to check the difficulty.
import { readFileSync } from 'node:fs';
import { DAY_END, DAY_START, SHOO_MINUTES, TAKEOVER, WEEKEND, claims, daily, days, items, rulesOn, tools, workers } from '../content/game.mjs';
import { dealDaily, dealFriend, dealOvertime, dealStory, honestTools, random } from '../content/deal.mjs';
import * as words from '../content/words.mjs';

const problems = new Set();
const check = (ok, message) => ok || problems.add(message);
const numbers = (text) => [...text.replaceAll(',', '').matchAll(/\d+(\.\d+)?/g)].map((m) => Number(m[0]));

// For claims with numbers in them: does this result, as written, agree with the claim, as written?
const agrees = {
  packed: (say, slip, tool) => numbers(say)[0] === numbers(slip)[0] * 20,
  full: (say, slip) => new Set(numbers(slip)).size === 1,
  labels: (say, slip) => numbers(say)[0] === numbers(slip)[1],
  eyes: (say, slip) => numbers(slip)[1] === numbers(slip)[0] * 2,
  emails: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  floats: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  weight: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  squeak: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  sales: (say, slip) => numbers(slip)[1] === numbers(slip)[0] + numbers(say)[0],
  stars: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  bigger: (say, slip) => numbers(slip)[1] === numbers(slip)[0] * 2,
  soldout: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  total: (say, slip) => numbers(say)[0] === numbers(slip).reduce((a, b) => a + b),
  budget: (say, slip) => numbers(slip).reduce((a, b) => a + b) < numbers(say)[0],
  refund: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  each: (say, slip) => numbers(slip)[1] === numbers(slip)[0] * numbers(say)[0],
  rule: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  tests: (say, slip) => numbers(slip)[0] > 0 && numbers(slip)[0] === numbers(slip)[1],
  backup: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  faster: (say, slip) => numbers(slip)[0] === numbers(slip)[1] * 2,
  onechange: (say, slip) => numbers(slip)[0] === 1,
  tape: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  hats: (say, slip) => numbers(slip)[0] === numbers(slip)[1],
  holds: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  profit: (say, slip) => numbers(slip)[0] > numbers(slip)[1],
  cheaper: (say, slip) => numbers(slip)[1] < numbers(slip)[0],
  split: (say, slip) => new Set(numbers(slip)).size === 1,
  opened: (say, slip) => numbers(say)[0] === numbers(slip)[0],
  typos: (say, slip) => numbers(slip)[0] === 0,
};

// 1. Every claim, many times, at every difficulty.
for (const claim of claims) {
  const at = `claim ${claim.id}`;
  check(claims.filter((c) => c.id === claim.id).length === 1, `${at}: duplicate id`);
  for (let i = 0; i < 400; i++) {
    const r = random(`${claim.id}${i}`);
    const { say, checks } = claim.make({ n: r.pick([100, 160, 200, 400]), place: 'Bath', model: 'glow-in-the-dark', who: 'Brenda' }, r, i % 3);
    check(say.length <= 44, `${at}: too long to say (${say.length}): ${say}`);
    check(Object.keys(checks).some((tool) => tool !== 'phone'), `${at}: only the phone can check it, which fails once Brenda answers`);
    for (const [tool, [ifTrue, ifLie]] of Object.entries(checks)) {
      check(tools[tool], `${at}: unknown tool ${tool}`);
      check(ifTrue !== ifLie, `${at}: the ${tool} shows the same thing for the truth and a lie: ${ifTrue}`);
      for (const text of [ifTrue, ifLie]) {
        check(text.length <= 62, `${at}: ${tool} result too long (${text.length}): ${text}`);
        check(!/undefined|NaN/.test(text) && !numbers(text).some((n) => n < 0), `${at}: broken text: ${text}`);
      }
      if (agrees[claim.id] && tool !== 'camera' && !text0(ifTrue)) {
        check(agrees[claim.id](say, ifTrue, tool), `${at}: the ${tool} disagrees with an honest claim: ${say} / ${ifTrue}`);
        check(!agrees[claim.id](say, ifLie, tool), `${at}: the ${tool} agrees with a lie: ${say} / ${ifLie}`);
      }
    }
  }
}
function text0(text) { return numbers(text).length === 0; }

// 2. The written reports, before dealing anything around them.
const known = new Map(claims.map((c) => [c.id, c]));
for (const plan of days) {
  const at = `day ${plan.day}`;
  const working = honestTools(plan.day);
  check(plan.fixed.filter((f) => f.lie).length <= plan.lies && plan.fixed.length <= plan.reports, `${at}: more written reports or lies than the day has`);
  for (const f of plan.fixed) {
    check(workers[f.worker]?.from <= plan.day, `${at}: ${f.worker} hasn’t started yet`);
    check(!f.lie || (workers[f.worker].lies > 0 && f.claims.includes(f.lie)), `${at}: ${f.worker} can’t tell that lie`);
    for (const id of f.claims) {
      const checks = known.get(id)?.make({ n: 200, place: 'Bath', model: 'classic', who: 'Todd' }, random(id), 0).checks ?? {};
      check(Object.keys(checks).some((tool) => working.includes(tool)), `${at}: nothing can check “${id}” yet`);
    }
  }
}
const stop = () => {
  console.error(`\n${problems.size} problems:\n- ${[...problems].slice(0, 40).join('\n- ')}`);
  process.exit(1);
};
if (problems.size) stop();

// 3. Every kind of deal, many seeds.
const inspect = (name, reports, day, lies) => {
  const working = honestTools(day);
  check(reports.filter((r) => r.claims.some((c) => c.lie)).length === lies, `${name}: wrong number of lying reports`);
  for (const report of reports) {
    const worker = workers[report.worker];
    check(report.claims.length === 3 && new Set(report.claims.map((c) => c.id)).size === 3, `${name}: a report needs three different claims`);
    check(worker.lies > 0 || report.claims.every((c) => !c.lie), `${name}: ${worker.name} never lies`);
    for (const claim of report.claims) {
      const usable = Object.keys(claim.checks).filter((tool) => working.includes(tool));
      check(usable.length > 0, `${name}: “${claim.say}” can’t be checked that day`);
      if (claim.lie) check(usable.every((tool) => !claim.checks[tool].answeredBy), `${name}: Brenda covers for a lie`);
    }
  }
};
const repeats = [];
for (let seed = 0; seed < 600; seed++) {
  const told = [];
  const story = dealStory(seed);
  for (const plan of days) {
    const reports = story[plan.day - 1];
    inspect(`day ${plan.day}`, reports, plan.day, plan.lies);
    const said = reports.flatMap((r) => r.claims.map((c) => c.id));
    check(plan.day < 4 || new Set(said).size === said.length, `day ${plan.day}: the same claim twice in one day`);
    told.push(...reports.flatMap((r) => r.claims.filter((c) => c.lie).map((c) => c.id)));
  }
  repeats.push(told.length - new Set(told).size);
  inspect('daily', dealDaily(seed), 8, daily.lies);
  const shift = 1 + (seed % 16);
  const overtime = dealOvertime(shift, seed);
  inspect('overtime', overtime, 8, Math.ceil(overtime.length / 2));
}
check(JSON.stringify(dealDaily(7)) === JSON.stringify(dealDaily(7)), 'daily: the same number must give the same reports');
check(JSON.stringify(dealDaily(7)) !== JSON.stringify(dealDaily(8)), 'daily: different numbers must give different reports');
inspect('friend', [dealFriend({ worker: 'todd', claimIds: ['packed', 'thanks', 'tests'], lie: 'tests', seed: 'x' })], 8, 1);

// 4. Words and pictures.
const art = readFileSync(new URL('../art/sprites.svg', import.meta.url), 'utf8');
const kinds = [...new Set(claims.map((c) => c.kind))];
for (const kind of kinds) check(claims.filter((c) => c.kind === kind).length >= 9, `${kind} needs at least nine claims, or lies repeat`);
check(words.mornings.length === days.length, 'one morning message per day');
for (const { chip, card } of words.mornings) check(chip.length <= 96 && card.length <= 70, `morning too long: ${chip} / ${card}`);
for (const id of Object.keys(workers)) {
  const said = words.lines[id];
  check(said?.arrive.length >= 4 && said.approved.length >= 2 && (workers[id].lies ? said.caught?.length >= 3 : said.sentBack), `lines missing for ${id}`);
  for (const line of Object.values(said ?? {}).flat()) check(line.length <= 60, `line too long: ${line}`);
  check(art.includes(`id="${id === 'susan2' ? 'susan' : id}"`), `no picture of ${id}`);
}
for (const [tool, picture] of Object.entries({ scale: 'scale', tub: 'tub', phone: 'phone', lens: 'lens', receipts: 'receipts', cards: 'cards', test: 'bench', camera: 'camera' })) check(tools[tool] && art.includes(`id="${picture}"`), `no picture of ${tool}`);
for (const kind of kinds) check(words.guide.filter((g) => g.kind === kind).length === 1, `field guide needs one page for ${kind}`);
for (const after of [3, 6, 9, 12]) check(items.filter((item) => item.after === after).length === 2, `two items after day ${after}`);
for (const letIn of [0, 1, 7]) check(words.lastReport.claims({ letIn, averageMinutes: 40 }).filter((c) => c.lie).length === 1, 'the last report needs exactly one lie');
const banned = /chatgpt|openai|claude|gemini|copilot|cursor|gpt|llama|mistral/i;
for (const text of [JSON.stringify(words.lines), JSON.stringify(words.mornings), JSON.stringify(words.endings), JSON.stringify(words.intro)]) check(!banned.test(text), 'no real AI products in the jokes');

// 5. Play it.
const players = {
  'signs everything': { order: () => [], maxChecks: 0 },
  'one check, at random': { order: (claimsLeft, r) => r.shuffle(claimsLeft), maxChecks: 1 },
  'checks in order': { order: (claimsLeft) => claimsLeft, maxChecks: 3 },
  'new player': { order: (claimsLeft, r) => r.shuffle(claimsLeft), maxChecks: 3, shares: true, misreads: 0.15 },
  'learns the habits': { order: (claimsLeft, r, habit) => r.shuffle(claimsLeft).sort((a, b) => (b.kind === habit) - (a.kind === habit)), maxChecks: 3, shares: true, trusts: 'susan', misreads: 0.05 },
};

function playDay(reports, player, { minutes, blocked, owned = new Set() }, r) {
  let left = minutes;
  let letIn = 0;
  const stuck = new Set(owned.has('bread') ? blocked.slice(1) : blocked);
  const price = (tool) => ((tool === 'phone' && owned.has('speeddial')) || (tool === 'camera' && owned.has('fastcamera')) ? 30 : tools[tool].minutes);
  reports.forEach((report, i) => {
    const habit = workers[report.worker].habit;
    let caught = false;
    if (report.worker !== player.trusts) {
      const share = player.shares ? left / (reports.length - i) + 20 : Infinity;
      let spent = 0;
      for (const claim of player.order(report.claims, r, habit).slice(0, player.maxChecks)) {
        const usable = Object.keys(claim.checks).filter((tool) => !claim.checks[tool].answeredBy);
        const cost = (tool) => price(tool) + (stuck.has(tool) ? SHOO_MINUTES : 0);
        const tool = usable.sort((a, b) => cost(a) - cost(b))[0];
        if (cost(tool) > left || spent + cost(tool) > share) continue;
        left -= cost(tool);
        spent += cost(tool);
        stuck.delete(tool);
        if (claim.lie && !r.chance(player.misreads ?? 0)) { caught = true; break; }
      }
    }
    if (!caught && report.claims.some((c) => c.lie)) letIn++;
  });
  return { letIn, left };
}

// Ten geese ends the week, not the game: the player starts again on Monday with new reports.
function playStory(player, seed) {
  const r = random(`player:${seed}`);
  let owned = new Set();
  let geese = 0;
  let chain = false;
  let restarts = 0;
  let firstLoss = null;
  let story = dealStory(`${seed}.0`);
  let monday = { geese, chain, owned: [] };
  for (let i = 0; i < days.length; i++) {
    const plan = days[i];
    if (plan.day % 5 === 1) monday = { geese, chain, owned: [...owned] };
    const open = Object.keys(tools).filter((id) => tools[id].from <= plan.day);
    const blocked = rulesOn(plan.day).geeseSit ? r.shuffle(open).slice(0, Math.min(3, Math.floor(geese / 2))) : [];
    const end = owned.has('lamp') ? 17 * 60 + 30 : (plan.end ?? DAY_END);
    const start = owned.has('kettle') ? DAY_START - 30 : DAY_START;
    let { letIn } = playDay(story[plan.day - 1], player, { minutes: end - start, blocked, owned }, r);
    if (letIn && chain) { letIn--; chain = false; }
    geese += letIn;
    if (geese >= TAKEOVER) {
      firstLoss ??= plan.day;
      if (++restarts === 10) return { geese, restarts, firstLoss };
      ({ geese, chain } = monday);
      owned = new Set(monday.owned);
      story = dealStory(`${seed}.${restarts}`);
      i = plan.day - 1 - ((plan.day - 1) % 5) - 1;
      continue;
    }
    if (!letIn && geese) geese--;
    if (owned.has('whistle') && geese) geese--;
    if (WEEKEND.includes(plan.day)) { geese = Math.floor(geese / 2); chain = owned.has('doorbell'); }
    const offer = items.filter((item) => item.after === plan.day && !owned.has(item.id));
    if (offer.length === 2) { const item = r.pick(offer).id; owned.add(item); if (item === 'doorbell') chain = true; }
  }
  return { geese, restarts, firstLoss };
}

// Overtime: carry on until ten geese. Every goose rule is on, there are no weekends and no desk items.
function playOvertime(player, seed) {
  const r = random(`overtime-player:${seed}`);
  let geese = 0;
  for (let shift = 1; shift <= 60; shift++) {
    const blocked = r.shuffle(Object.keys(tools)).slice(0, Math.min(3, Math.floor(geese / 2)));
    const { letIn } = playDay(dealOvertime(shift, seed), player, { minutes: DAY_END - DAY_START, blocked }, r);
    geese += letIn;
    if (geese >= TAKEOVER) return shift - 1;
    if (!letIn && geese) geese--;
  }
  return 60;
}

const RUNS = 1000;
const mean = (list) => (list.length ? (list.reduce((a, b) => a + b, 0) / list.length).toFixed(1) : '-');
const share = (list, test) => `${Math.round((list.filter(test).length / list.length) * 100)}%`;
console.log(`\n${'player'.padEnd(24)}${'finishes'.padEnd(10)}${'first try'.padEnd(11)}${'restarts'.padEnd(10)}${'geese at end'.padEnd(14)}${'daily: geese'.padEnd(14)}${'daily: none'.padEnd(13)}overtime`);
for (const [name, player] of Object.entries(players)) {
  const runs = Array.from({ length: RUNS }, (_, seed) => playStory(player, seed));
  const done = runs.filter((run) => run.restarts < 10);
  const dailies = Array.from({ length: RUNS }, (_, n) => playDay(dealDaily(n), player, { minutes: daily.minutes, blocked: [] }, random(`d${n}`)).letIn);
  console.log(name.padEnd(24) + share(runs, (run) => run.restarts < 10).padEnd(10) + share(runs, (run) => !run.restarts).padEnd(11) + mean(done.map((run) => run.restarts)).padEnd(10) + mean(done.map((run) => run.geese)).padEnd(14) + mean(dailies).padEnd(14) + share(dailies, (n) => n === 0).padEnd(13) + mean(Array.from({ length: 300 }, (_, seed) => playOvertime(player, seed))));
}

console.log(`\n${claims.length} claims, ${kinds.length} kinds, ${days.reduce((n, d) => n + d.reports, 0)} story reports. A lie is told twice ${mean(repeats)} times per story.`);
check(Number(mean(repeats)) <= 8, 'too many repeated lies in one story');
if (problems.size) stop();
console.log('Every lie can be caught. Every honest claim holds.');
