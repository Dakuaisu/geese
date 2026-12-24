// The rules and the claims. Plain data and small text functions, no DOM.
// `node scripts/check-content.mjs` proves every lie can be caught and every honest claim holds.

export const DAY_START = 9 * 60;
export const DAY_END = 17 * 60;
export const TAKEOVER = 10;
export const SHOO_MINUTES = 20;
export const WEEKEND = [5, 10]; // after these days, half the geese go home

export const tools = {
  scale: { name: 'Scale', minutes: 30, from: 1 },
  tub: { name: 'Bathtub', minutes: 30, from: 1 },
  phone: { name: 'Phone', minutes: 60, from: 2 },
  lens: { name: 'Magnifier', minutes: 30, from: 3 },
  receipts: { name: 'Receipts', minutes: 40, from: 5 },
  cards: { name: 'Library cards', minutes: 40, from: 6 },
  test: { name: 'Test button', minutes: 30, from: 7 },
  camera: { name: 'Security camera', minutes: 60, from: 8 },
};

// Every report includes one claim about the worker's `habit`. When they lie, it's that one 70% of the time.
// Susan 2.0 has no favourite: any of her three claims is as likely to be the lie.
export const workers = {
  susan: { name: 'Susan (Legacy)', short: 'Susan', from: 1, until: 10, lies: 0, habit: 'quality', job: (c) => `check the ${c.place} order` },
  todd: { name: 'Todd Mini', short: 'Todd', from: 1, lies: 1, habit: 'count', job: (c) => `pack ${c.n} ducks for the ${c.place} order` },
  brenda: { name: 'Brenda (Preview)', short: 'Brenda', from: 2, lies: 1, habit: 'people', job: (c) => `look after the customer in ${c.place}` },
  kevin: { name: 'Kevin Pro Max', short: 'Kevin', from: 3, lies: 1, habit: 'boast', job: (c) => `sell the ${c.model} duck` },
  gary: { name: 'Gary Turbo', short: 'Gary', from: 5, lies: 1, habit: 'money', job: (c) => `pay for the ${c.place} order` },
  nigel: { name: 'Deep Nigel', short: 'Nigel', from: 6, lies: 1, habit: 'source', job: (c) => `write the leaflet for the ${c.model} duck` },
  susan2: { name: 'Susan 2.0', short: 'Susan', from: 11, lies: 1.5, habit: 'quality', habitChance: 1 / 3, job: (c) => `replace Susan, and check the ${c.place} order` },
};

export const places = ['Bath', 'Poole', 'Flushing', 'Pondicherry', 'Drain', 'Wells', 'Geyserville'];
export const models = ['classic', 'pirate', 'wizard', 'detective', 'glow-in-the-dark', 'very small'];
export const orders = [100, 120, 160, 200, 240, 300, 400];

// Difficulty d: 0 = the lie is huge, 1 = noticeable, 2 = easy to miss.
const tens = (x) => Math.round(x / 20) * 20;
const fewer = (n, d) => [tens(n * 0.4), tens(n * 0.7), n - 20][d];
const weigh = (ducks) => `${ducks / 20} kg. 20 ducks weigh 1 kg.`;
const bills = (total, r) => {
  const a = r.int(1, Math.floor(total / 15)) * 5;
  const b = r.int(1, Math.floor((total - a) / 10)) * 5;
  return `Three receipts: $${a}, $${b} and $${total - a - b}.`;
};

// Each claim returns what the worker says, and what each tool shows as [if true, if a lie].
// c: { n, place, model, who }   r: { int, pick, chance }   d: difficulty
export const claims = [
  // count: "It's finished."
  { id: 'packed', kind: 'count', make: (c, r, d) => ({ say: `I packed all ${c.n} ducks.`, checks: {
    scale: [weigh(c.n), weigh(fewer(c.n, d))],
    camera: [`${c.n / 20} trays go in the crate. 20 ducks on each.`, `${fewer(c.n, d) / 20} trays go in the crate. 20 ducks on each.`] } }) },
  { id: 'full', kind: 'count', make: (c, r, d) => ({ say: 'Every box is full.', checks: {
    scale: ['Box one: 6 kg. Box two: 6 kg. Box three: 6 kg.', `Box one: 6 kg. Box two: 6 kg. Box three: ${[0.2, 2, 5][d]} kg.`] } }) },
  { id: 'labels', kind: 'count', make: (c, r, d) => { const b = r.pick([12, 16, 20, 24]); return { say: `All ${b} boxes have a label.`, checks: {
    lens: [`${b} boxes. ${b} labels.`, `${b} boxes. ${b - [8, 3, 1][d]} labels and a drawing of a label.`] } }; } },
  { id: 'eyes', kind: 'count', make: (c, r, d) => ({ say: 'Every duck has two eyes.', checks: {
    lens: ['20 ducks. 40 eyes.', `20 ducks. ${[7, 31, 41][d]} eyes.`] } }) },
  { id: 'emails', kind: 'count', make: (c, r) => { const m = r.pick([40, 60, 90]); return { say: `I answered all ${m} emails.`, checks: {
    lens: [`Answered: ${m}. Waiting: 0.`, `Answered: 2. Marked as read: ${m - 2}.`] } }; } },
  { id: 'yard', kind: 'count', make: () => ({ say: 'The whole delivery is inside.', checks: {
    camera: ['The yard is empty.', 'Four crates are still in the yard. It’s raining.'] } }) },

  { id: 'tape', kind: 'count', make: (c, r, d) => ({ say: 'I taped every box shut.', checks: {
    lens: ['20 boxes. 20 taped.', `20 boxes. ${[6, 14, 19][d]} taped. Some ducks have left.`] } }) },
  { id: 'hats', kind: 'count', make: (c, r, d) => ({ say: 'Every pirate duck has a hat.', checks: {
    lens: ['40 ducks. 40 hats.', `40 ducks. ${[9, 28, 39][d]} hats. One is wearing a cup.`] } }) },
  { id: 'shelves', kind: 'count', make: () => ({ say: 'I filled every shelf.', checks: {
    camera: ['Eight shelves, all full.', 'One full shelf, photographed eight times.'] } }) },

  // quality: "It works."
  { id: 'floats', kind: 'quality', make: (c, r, d) => ({ say: 'Every duck floats.', checks: {
    tub: ['20 in the water. 20 floating.', `20 in the water. ${[2, 13, 19][d]} floating.`] } }) },
  { id: 'upright', kind: 'quality', make: () => ({ say: 'They float the right way up.', checks: {
    tub: ['20 ducks. 20 beaks above water.', '20 ducks. 20 bottoms above water.'] } }) },
  { id: 'paint', kind: 'quality', make: () => ({ say: 'The paint is waterproof.', checks: {
    tub: ['The water is still clear.', 'The water is now yellow. The ducks aren’t.'] } }) },
  { id: 'weight', kind: 'quality', make: (c, r, d) => ({ say: 'Each duck weighs 50 g.', checks: {
    scale: ['One duck: 50 g.', `One duck: ${[900, 90, 58][d]} g. It rattles.`] } }) },
  { id: 'box', kind: 'quality', make: () => ({ say: 'The box is waterproof.', checks: {
    tub: ['Ten minutes underwater. Dry inside.', 'Ten minutes underwater. The box is now soup.'] } }) },
  { id: 'squeak', kind: 'quality', make: () => ({ say: 'They all squeak.', checks: {
    test: ['50 squeezed. 50 squeaks.', '50 squeezed. 49 squeaks. One said “ow”.'] } }) },

  { id: 'smell', kind: 'quality', make: () => ({ say: 'The new ducks don’t smell.', checks: {
    test: ['Smell test: 0 out of 10.', 'Smell test: 9 out of 10. The tester has gone home.'] } }) },
  { id: 'holds', kind: 'quality', make: (c, r, d) => ({ say: 'The box can hold 10 kg.', checks: {
    scale: ['It held 10 kg.', `It held ${[1, 6, 9][d]} kg. Then it didn’t.`] } }) },
  { id: 'melt', kind: 'quality', make: () => ({ say: 'They don’t melt in a hot bath.', checks: {
    tub: ['20 ducks in. 20 ducks out.', '20 ducks in. One big duck out.'] } }) },

  // people: "Everyone is happy."
  { id: 'thanks', kind: 'people', make: () => ({ say: 'The customer said thank you.', checks: {
    phone: ['“Lovely ducks. Thank you again!”', '“Thank you? For the BEES?”'],
    camera: ['She opens the box and smiles.', 'She opens the box and runs.'] } }) },
  { id: 'called', kind: 'people', make: (c) => ({ say: 'I called the customer back.', checks: {
    phone: ['“Yes, we spoke at ten.”', '“Nobody has rung me since March.”'],
    camera: [`${c.who}, on the phone, 10:00 to 10:20.`, `${c.who}, near the phone, 10:00 to 10:20.`] } }) },
  { id: 'wait', kind: 'people', make: () => ({ say: 'The customer is happy to wait.', checks: {
    phone: ['“No rush. The party’s in June.”', '“The party started an hour ago.”'],
    camera: ['A man at the front desk, reading a magazine.', 'A man at the front desk, holding a cake and crying.'] } }) },
  { id: 'agreed', kind: 'people', make: (c) => ({ say: 'Everyone in the meeting agreed.', checks: {
    phone: ['“I was there. We all said yes.”', '“What meeting?”'],
    camera: ['Six in the room. Six nodding.', `One in the room. It’s ${c.who}, nodding.`] } }) },
  { id: 'supplier', kind: 'people', make: (c, r) => { const p = r.pick([10, 20, 30]); return { say: `The supplier agreed to ${p}% off.`, checks: {
    phone: [`“${p}% off. That’s right.”`, '“I said no. Then I said it louder.”'],
    camera: ['The supplier nods and signs.', 'The supplier is walking to his car. Quickly.'] } }; } },
  { id: 'sorry', kind: 'people', make: (c) => ({ say: 'I said sorry about the bees.', checks: {
    phone: ['“Apology accepted. We’ve named one Keith.”', '“I got a card. It says Congratulations.”'],
    camera: [`${c.who} writes a card. It says Sorry.`, `${c.who} writes a card. It says Congratulations.`] } }) },

  { id: 'invited', kind: 'people', make: () => ({ say: 'The customer wants us back.', checks: {
    phone: ['“Come any time. Bring ducks.”', '“If I see that van again, I’m calling someone.”'],
    camera: ['She waves as the van leaves.', 'She watches the van leave, then locks the gate.'] } }) },
  { id: 'training', kind: 'people', make: () => ({ say: 'Everyone finished the training.', checks: {
    phone: ['“Yes, all six passed.”', '“We watched a cartoon.”'],
    camera: ['Six in the room. Six certificates.', 'Six in the room. Six asleep.'] } }) },
  { id: 'complaint', kind: 'people', make: () => ({ say: 'Nobody has complained.', checks: {
    phone: ['“No complaints here.”', '“I’ve made a list. Are you sitting down?”'],
    lens: ['Complaints box: empty.', 'Complaints box: full. There’s a second box.'] } }) },

  // boast: "It's huge."
  { id: 'views', kind: 'boast', make: (c, r) => { const v = r.pick(['9,000', '40,000', '2 million']); return { say: `${v} people saw the advert.`, checks: {
    lens: [`Views: ${v}.`, r.pick([`Views: 14. Eleven are ${c.who}.`, 'Views: 3. One was by mistake.'])] } }; } },
  { id: 'sales', kind: 'boast', make: (c, r, d) => { const p = r.pick([30, 40, 50, 60]); return { say: `Sales are up ${p}%.`, checks: {
    receipts: [`Last week: 100 ducks. This week: ${100 + p} ducks.`, `Last week: 100 ducks. This week: ${100 + [1, p / 2, p - 10][d]} ducks.`] } }; } },
  { id: 'stars', kind: 'boast', make: (c, r, d) => ({ say: 'Every review is five stars.', checks: {
    lens: ['312 reviews. 312 are five stars.', [`312 reviews. 3 are five stars. All by ${c.who}.`, '312 reviews. 156 are five stars.', '312 reviews. 311 are five stars. One says “bees”.'][d]] } }) },
  { id: 'bigger', kind: 'boast', make: (c, r, d) => ({ say: 'The new duck is twice as heavy.', checks: {
    scale: ['Old duck: 50 g. New duck: 100 g.', `Old duck: 50 g. New duck: ${[51, 70, 90][d]} g.`] } }) },
  { id: 'best', kind: 'boast', make: () => ({ say: 'We’re the top duck company.', checks: {
    cards: ['Duck Companies 2026. Us: 1st of 9.', 'Duck Companies 2026. Us: 9th of 9.'] } }) },
  { id: 'soldout', kind: 'boast', make: (c) => ({ say: `The ${c.model} duck sold out.`, checks: {
    receipts: ['60 made. 60 sold.', `60 made. 1 sold. To ${c.who}.`] } }) },

  { id: 'award', kind: 'boast', make: () => ({ say: 'We won Duck of the Year.', checks: {
    cards: ['Duck of the Year 2026: us.', 'Duck of the Year 2026: a swan.'] } }) },
  { id: 'queue', kind: 'boast', make: () => ({ say: 'There’s a queue round the block.', checks: {
    camera: ['Front door: 60 people waiting.', 'Front door: one man, waiting for a bus.'] } }) },
  { id: 'famous', kind: 'boast', make: () => ({ say: 'A film star bought one.', checks: {
    receipts: ['Sold: one duck, to Vera Marble, film star.', 'Sold: one duck, to a Mr Phil M. Starr.'] } }) },

  // money: "It adds up."
  { id: 'total', kind: 'money', make: (c, r, d) => { const t = r.pick([60, 80, 95, 120, 150, 210]); return { say: `The total is $${t}.`, checks: {
    receipts: [bills(t, r), bills(t + [100, 30, 10][d], r)] } }; } },
  { id: 'budget', kind: 'money', make: (c, r, d) => { const b = r.pick([80, 100, 150, 200]); return { say: `It came in under $${b}.`, checks: {
    receipts: [bills(b - r.pick([5, 10, 20]), r), bills(b + [90, 25, 5][d], r)] } }; } },
  { id: 'paid', kind: 'money', make: (c) => ({ say: 'I paid the rubber supplier.', checks: {
    receipts: ['Paid $300 to Dave’s Rubber.', `Paid $300 to ${c.who}.`],
    phone: ['“Dave’s Rubber. Yes, got it, cheers.”', '“Dave’s Rubber. Got WHAT?”'] } }) },
  { id: 'list', kind: 'money', make: (c, r) => ({ say: 'I only bought what’s on the list.', checks: {
    receipts: ['List: glue, tape. Bought: glue, tape.', `List: glue, tape. Bought: glue, tape, ${r.pick(['a boat', 'a second boat', 'a horse'])}.`] } }) },
  { id: 'refund', kind: 'money', make: (c, r) => { const m = r.pick([40, 60, 80, 120]); return { say: `She got her $${m} back.`, checks: {
    receipts: [`Refund paid: $${m}.`, `Refund paid: $${m / 10}.`],
    phone: [`“Yes, all $${m}. Thank you.”`, `“I got $${m / 10} and a duck.”`] } }; } },
  { id: 'each', kind: 'money', make: (c, r, d) => ({ say: 'Each duck costs us $2 to make.', checks: {
    receipts: ['100 ducks cost $200.', `100 ducks cost $${[900, 400, 250][d]}.`] } }) },

  { id: 'profit', kind: 'money', make: (c, r, d) => ({ say: 'We made money this week.', checks: {
    receipts: ['Money in: $900. Money out: $400.', `Money in: $900. Money out: $${[9000, 1400, 950][d]}.`] } }) },
  { id: 'cheaper', kind: 'money', make: (c, r, d) => ({ say: 'The new glue is cheaper.', checks: {
    receipts: ['Old glue: $12. New glue: $8.', `Old glue: $12. New glue: $${[80, 18, 13][d]}.`] } }) },
  { id: 'split', kind: 'money', make: (c, r, d) => ({ say: 'I split the bill three ways, equally.', checks: {
    receipts: ['Three receipts: $30, $30 and $30.', `Three receipts: ${['$88, $1 and $1', '$50, $20 and $20', '$32, $29 and $29'][d]}.`] } }) },

  // source: "It's a fact."
  { id: 'study', kind: 'source', make: (c, r) => { const k = r.pick([200, 500, 900]); return { say: `A study of ${k} baths proves it.`, checks: {
    cards: [`“Ducks in ${k} Baths”. Shelf 4.`, 'Nothing under “ducks”. Nothing under “baths”.'] } }; } },
  { id: 'rule', kind: 'source', make: (c, r, d) => { const x = r.pick([14, 60, 90]); return { say: `Our refund rule is ${x} days.`, checks: {
    cards: [`House rules: refunds within ${x} days.`, `House rules: refunds within ${d === 2 ? x + 1 : 30} days.`] } }; } },
  { id: 'doctors', kind: 'source', make: () => ({ say: 'Nine out of ten doctors agree.', checks: {
    cards: ['10 doctors asked. 9 said yes.', '1 doctor asked. He sells ducks.'] } }) },
  { id: 'read', kind: 'source', make: (c, r) => { const p = r.pick([300, 480, 900]); return { say: `I read all ${p} pages.`, checks: {
    cards: ['Borrowed Monday. Returned Thursday.', 'Borrowed at 9:00. Returned at 9:00.'],
    camera: [`${c.who} turns a page, all night long.`, `${c.who} looks at the cover for an hour.`] } }; } },
  { id: 'museum', kind: 'source', make: (c, r) => { const y = r.pick([1886, 1912, 1937]); return { say: `The museum has a duck from ${y}.`, checks: {
    phone: [`“We do. ${y}. Lovely beak.”`, '“That’s from our gift shop.”'],
    cards: [`Museum list, item 12: duck, ${y}.`, 'Museum list, item 12: spoon.'] } }; } },
  { id: 'law', kind: 'source', make: () => ({ say: 'By law, bath ducks must be yellow.', checks: {
    cards: ['Toy Law, page 9: bath ducks must be yellow.', 'Toy Law, page 9 is about kites.'] } }) },

  { id: 'expert', kind: 'source', make: () => ({ say: 'I asked a duck expert.', checks: {
    phone: ['“Duck expert speaking. Yes, we talked.”', '“This is a pizza shop.”'],
    cards: ['Duck experts: Dr Mallard. Last asked on Monday.', 'Duck experts: this drawer is empty.'] } }) },
  { id: 'opened', kind: 'source', make: (c, r, d) => ({ say: 'The factory opened in 1921.', checks: {
    cards: ['Town records: duck factory, 1921.', `Town records: duck factory, ${[2024, 1987, 1922][d]}.`] } }) },
  { id: 'map', kind: 'source', make: () => ({ say: 'The map says it’s five minutes away.', checks: {
    cards: ['Map: five minutes on foot.', 'Map: five minutes by helicopter.'] } }) },

  // place: "I was there."
  { id: 'inperson', kind: 'place', make: (c) => ({ say: 'I delivered it in person.', checks: {
    camera: [`${c.who} rolls out at 10:00 and back in at 11:30.`, `${c.who} hasn’t moved since Monday.`],
    phone: ['“Came on an office chair? Yes.”', '“Nobody came. A goose came.”'] } }) },
  { id: 'door', kind: 'place', make: () => ({ say: 'I locked the back door.', checks: {
    camera: ['Back door: shut.', 'Back door: open. A goose is looking in.'] } }) },
  { id: 'oven', kind: 'place', make: (c) => ({ say: 'I watched the oven all night.', checks: {
    camera: [`${c.who} faces the oven, 18:00 to 06:00.`, `${c.who} faces the oven for four minutes, then the wall.`] } }) },
  { id: 'swept', kind: 'place', make: () => ({ say: 'I swept the floor.', checks: {
    lens: ['No crumbs.', 'There’s a new rug. It has a lump.'] } }) },
  { id: 'desk', kind: 'place', make: (c) => ({ say: 'I was at my desk by nine.', checks: {
    camera: [`Desk, 08:55. ${c.who} is there.`, `Desk, 09:00 to 11:40. It’s ${c.who}’s coat on a mop.`] } }) },
  { id: 'fridge', kind: 'place', make: (c) => ({ say: 'I cleaned the office fridge.', checks: {
    lens: ['The fridge is clean.', `One yoghurt left. It has a name now.`] } }) },

  { id: 'lunch', kind: 'place', make: (c, r, d) => ({ say: 'I was only gone ten minutes.', checks: {
    camera: ['Out at 12:00. Back at 12:10.', `Out at 12:00. Back ${['on Thursday', 'at 15:40', 'at 12:40'][d]}.`] } }) },
  { id: 'bins', kind: 'place', make: () => ({ say: 'I took the bins out.', checks: {
    camera: ['The bins are outside.', 'The bins are inside. One has moved slightly.'] } }) },
  { id: 'plants', kind: 'place', make: () => ({ say: 'I watered the plants.', checks: {
    lens: ['The soil is wet.', 'The plants are plastic, and dry.'] } }) },

  // code: "All green."
  { id: 'tests', kind: 'code', make: () => ({ say: 'All the tests pass.', checks: {
    test: ['48 tests ran. 48 passed.', '0 tests ran. 0 failed.'] } }) },
  { id: 'site', kind: 'code', make: () => ({ say: 'The Buy button works.', checks: {
    test: ['Pressed Buy. One duck ordered.', 'Pressed Buy. The button moved away.'] } }) },
  { id: 'backup', kind: 'code', make: (c, r, d) => ({ say: 'The customer list is backed up.', checks: {
    test: ['List: 4,812 names. Backup: 4,812 names.', `List: 4,812 names. Backup: ${['0', '2,406', '4,182'][d]} names.`] } }) },
  { id: 'faster', kind: 'code', make: (c, r, d) => ({ say: 'The website is twice as fast.', checks: {
    test: ['Before: 4 seconds. Now: 2 seconds.', ['Before: 4 seconds. Now: 9 seconds.', 'Before: 4 seconds. Now: 4 seconds and a cheetah.', 'Before: 4 seconds. Now: 3 seconds.'][d]] } }) },
  { id: 'onechange', kind: 'code', make: () => ({ say: 'I only changed one file.', checks: {
    lens: ['Files changed: 1.', 'Files changed: 214. One is called sorry.txt.'] } }) },
  { id: 'password', kind: 'code', make: () => ({ say: 'Nobody can guess the password.', checks: {
    test: ['10,000 guesses. None worked.', 'One guess. It was “duck”.'] } }) },
  { id: 'typos', kind: 'code', make: (c, r, d) => ({ say: 'The website has no typos.', checks: {
    lens: ['0 typos.', `${[40, 7, 1][d]} typos, all in the word “duck”.`.replace(/^1 typos, all/, '1 typo,')] } }) },
  { id: 'bug', kind: 'code', make: () => ({ say: 'I fixed the bug.', checks: {
    test: ['Bug: gone.', 'Bug: still here. It has a friend.'] } }) },
  { id: 'form', kind: 'code', make: () => ({ say: 'The order form works on phones.', checks: {
    test: ['Phone: order sent.', 'Phone: order sent to the printer, 900 times.'] } }) },
];

// Lies per day are exact. `d` is the difficulty of each day's lies. `fixed` reports come first, in order.
// Special rules: geeseSit (4), stickers (9), twoLies (11), short day (12), Brenda answers the phone (13), storeroom (14), last report (15).
export const days = [
  { day: 1, reports: 3, lies: 1, d: 0, fixed: [
    { worker: 'susan', claims: ['floats', 'weight', 'full'] },
    { worker: 'todd', claims: ['packed', 'upright', 'paint'], lie: 'packed' },
    { worker: 'todd', claims: ['full', 'floats', 'box'] }] },
  { day: 2, reports: 4, lies: 2, d: 0, fixed: [{ worker: 'brenda', claims: ['thanks', 'paint', 'packed'], lie: 'thanks' }] },
  { day: 3, reports: 5, lies: 2, d: 0, fixed: [{ worker: 'kevin', claims: ['views', 'bigger', 'floats'], lie: 'views' }] },
  { day: 4, reports: 5, lies: 2, d: 1, geeseSit: true, fixed: [{ worker: 'susan', claims: ['floats', 'eyes', 'thanks'] }] },
  { day: 5, reports: 6, lies: 3, d: 1, fixed: [{ worker: 'gary', claims: ['list', 'total', 'paint'], lie: 'list' }] },
  { day: 6, reports: 6, lies: 3, d: 1, fixed: [{ worker: 'nigel', claims: ['study', 'doctors', 'floats'], lie: 'doctors' }] },
  { day: 7, reports: 8, lies: 4, d: 1, fixed: [{ worker: 'todd', claims: ['tests', 'site', 'packed'], lie: 'tests' }] },
  { day: 8, reports: 8, lies: 4, d: 1, fixed: [{ worker: 'brenda', claims: ['agreed', 'inperson', 'upright'], lie: 'agreed' }] },
  { day: 9, reports: 9, lies: 4, d: 1, stickers: true, fixed: [] },
  { day: 10, reports: 10, lies: 5, d: 1, fixed: [{ worker: 'susan', claims: ['weight', 'door', 'thanks'] }] },
  { day: 11, reports: 9, lies: 5, d: 2, twoLies: true, fixed: [{ worker: 'susan2', claims: ['floats', 'desk', 'called'], lie: 'desk' }] },
  { day: 12, reports: 9, lies: 4, d: 2, end: 16 * 60, fixed: [] },
  { day: 13, reports: 10, lies: 5, d: 2, brendaPhone: true, fixed: [] },
  { day: 14, reports: 10, lies: 5, d: 2, brendaPhone: true, storeroom: true, fixed: [] },
  { day: 15, reports: 5, lies: 2, d: 2, brendaPhone: true, end: 15 * 60, last: true, fixed: [] },
];

// Rules that switch on during the story and stay on.
export const rulesOn = (day) => ({
  geeseSit: day >= 4,
  stickers: day >= 9,
  twoLies: day >= 11,
  brendaPhone: day >= 13,
});

export const daily = { reports: 6, lies: 3, d: 1, minutes: 300 };

// Pick one of two after days 3, 6, 9 and 12.
export const items = [
  { id: 'kettle', after: 3, name: 'Kettle', text: 'Start at 8:30 instead of 9:00.' },
  { id: 'bread', after: 3, name: 'Bag of bread', text: 'Move the first goose each day for free.' },
  { id: 'speeddial', after: 6, name: 'Speed dial', text: 'Phone calls take 30 minutes instead of 60.' },
  { id: 'notebook', after: 6, name: 'Notebook', text: 'Shows what each worker has lied about so far.' },
  { id: 'doorbell', after: 9, name: 'Door chain', text: 'The first goose each week can’t get in.' },
  { id: 'fastcamera', after: 9, name: 'Fast-forward button', text: 'The security camera takes 30 minutes instead of 60.' },
  { id: 'lamp', after: 12, name: 'Desk lamp', text: 'Finish at 17:30, whatever Chip says.' },
  { id: 'whistle', after: 12, name: 'Goose whistle', text: 'One goose goes home every evening.' },
];
