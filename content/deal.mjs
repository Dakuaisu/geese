// Deals a day's reports from a seed. The same seed always gives the same reports, on every device.
// Bump VERSION when a change would alter past deals: daily shifts and friends' links depend on it.
import { claims, daily, days, models, orders, places, rulesOn, tools, workers } from './game.mjs';

export const VERSION = 1;

const hash = (text) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

export function random(seedText) {
  let a = hash(seedText);
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (from, to) => from + Math.floor(next() * (to - from + 1));
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { int, shuffle, chance: (p) => next() < p, pick: (list) => list[int(0, list.length - 1)] };
}

const byId = new Map(claims.map((claim) => [claim.id, claim]));

// Tools whose answer can be trusted. Once Brenda answers the phone, it isn't one of them.
export const honestTools = (day) =>
  Object.keys(tools).filter((id) => tools[id].from <= day && !(id === 'phone' && rulesOn(day).brendaPhone));

const sample = { n: 200, place: 'Bath', model: 'classic', who: 'Todd' };
const toolsFor = new Map(claims.map((claim) => [claim.id, Object.keys(claim.make(sample, random(claim.id), 0).checks)]));

function writeReport({ worker, claimIds, lieIds, d, day, r }) {
  const c = { n: r.pick(orders), place: r.pick(places), model: r.pick(models), who: workers[worker].short };
  const stickers = rulesOn(day).stickers;
  return {
    worker,
    job: workers[worker].job(c),
    claims: claimIds.map((id) => {
      const lie = lieIds.includes(id);
      const { say, checks } = byId.get(id).make(c, r, d);
      const results = Object.fromEntries(
        Object.entries(checks)
          .filter(([tool]) => tools[tool].from <= day)
          .map(([tool, [ifTrue, ifLie]]) => {
            const brenda = tool === 'phone' && rulesOn(day).brendaPhone;
            return [tool, { text: lie && !brenda ? ifLie : ifTrue, answeredBy: brenda ? 'brenda' : undefined }];
          }),
      );
      // AutoLGTM stickers: right two times in three at first, a coin toss from day 11.
      const sticker = stickers && r.chance(lie && day < 11 ? 0.15 : 0.3);
      return { id, kind: byId.get(id).kind, say, lie, sticker, checks: results };
    }),
  };
}

function deal({ day, reports, lies, d, fixed = [], twoLies = false, seed, told = new Set() }) {
  const r = random(`${VERSION}:${seed}`);
  const usable = honestTools(day);
  const possible = claims.filter((claim) => toolsFor.get(claim.id).some((tool) => usable.includes(tool)));
  const today = new Set(fixed.flatMap((f) => f.claims));
  const written = fixed.map((f) => ({ worker: f.worker, claimIds: f.claims, lieIds: f.lie ? [f.lie] : [] }));
  for (const f of fixed) if (f.lie) told.add(f.lie);

  // Who comes in, and which of them have a lie to tell. Nobody comes in twice in a row if it can be helped.
  const staff = Object.keys(workers).filter((id) => workers[id].from <= day && day <= (workers[id].until ?? Infinity));
  const liars = staff.filter((id) => workers[id].lies > 0).flatMap((id) => Array(workers[id].lies > 1 ? 2 : 1).fill(id));
  const liesLeft = lies - fixed.filter((f) => f.lie).length;
  const roles = r.shuffle([...Array(liesLeft).fill(true), ...Array(reports - fixed.length - liesLeft).fill(false)]);
  const dealt = [];
  for (const lying of roles) {
    const previous = (dealt.at(-1) ?? written.at(-1))?.worker;
    const pool = lying ? liars : staff;
    const others = pool.filter((id) => id !== previous);
    dealt.push({ worker: r.pick(others.length ? others : pool), lying });
  }

  // Prefers a claim nobody has made today and, for a lying report, a lie nobody has told yet in this story.
  const choose = (list, lying) => {
    const worn = (claim) => (today.has(claim.id) ? 2 : 0) + (lying && told.has(claim.id) ? 1 : 0);
    const least = Math.min(...list.map(worn));
    const claim = r.pick(list.filter((c) => worn(c) === least));
    today.add(claim.id);
    return claim;
  };
  // Everyone's habit is chosen first, so that kind never runs out.
  for (const report of dealt) {
    const habit = possible.filter((claim) => claim.kind === workers[report.worker].habit);
    report.claims = [choose(habit.length ? habit : possible, report.lying)];
    if (report.lying) told.add(report.claims[0].id);
  }
  for (const { claims: mine, lying } of dealt) {
    for (let i = 0; i < 2; i++) mine.push(choose(possible.filter((claim) => mine.every((m) => m.kind !== claim.kind)), lying));
  }

  return [
    ...written,
    ...dealt.map(({ worker, lying, claims: [habit, ...others] }) => {
      const lieIds = lying ? [r.chance(workers[worker].habitChance ?? 0.7) ? habit.id : r.pick(others).id] : [];
      if (lying && twoLies && r.chance(0.3)) lieIds.push(r.pick([habit, ...others].filter((c) => !lieIds.includes(c.id))).id);
      for (const id of lieIds) told.add(id);
      return { worker, claimIds: r.shuffle([habit, ...others]).map((c) => c.id), lieIds };
    }),
  ].map((report) => writeReport({ ...report, d, day, r }));
}

// All 15 days at once, so that a lie isn't told again until most of the others have been.
export function dealStory(seed) {
  const told = new Set(days.flatMap((plan) => plan.fixed.map((f) => f.lie).filter(Boolean)));
  return days.map((plan) => deal({ ...plan, twoLies: rulesOn(plan.day).twoLies, seed: `story:${seed}:${plan.day}`, told }));
}

// Same reports for everyone on the same calendar date. Every tool, no Brenda, no stickers.
export const dealDaily = (number) => deal({ ...daily, day: 8, seed: `daily:${number}` });

// Overtime carries on after the story: more reports and the hardest lies.
export function dealOvertime(shift, seed) {
  const reports = Math.min(12, 6 + Math.floor(shift / 2));
  return deal({ day: 8, reports, lies: Math.ceil(reports / 2), d: 2, twoLies: true, seed: `overtime:${seed}:${shift}` });
}

// A report written by a friend. `lie` is the claim they made up.
export const dealFriend = ({ worker, claimIds, lie, seed }) =>
  writeReport({ worker, claimIds, lieIds: [lie], d: 1, day: 8, r: random(`${VERSION}:friend:${seed}`) });
