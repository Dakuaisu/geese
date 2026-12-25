// Everything said outside the reports.

export const intro = [
  'Welcome to Puddle. We make rubber ducks.',
  'Last month, AIs replaced everyone who works here.',
  'Then the insurance company asked for one human signature on every report.',
  'That’s you.',
];

// One new thing each morning. `chip` is what he says. `card` is the rule, pinned to the wall for the day.
export const mornings = [
  { chip: 'Hi, human! I’m Chip, your CEO. Read the report, press LGTM, repeat. You’ll love it.', card: 'Tap a claim, then tap a tool to check it.' },
  { chip: 'Meet Brenda. Customers adore her. She told me so herself.', card: 'New tool: the phone. It takes longer.' },
  { chip: 'Kevin starts today. He’s our best worker by about 900%.', card: 'New tool: the magnifier.' },
  { chip: 'I see some birds have joined us. Great for culture!', card: 'Geese sit on tools. Moving one takes 20 minutes.' },
  { chip: 'Big orders today. Gary will handle the money. Gary is very fast.', card: 'New tool: receipts. Gary’s sums are in there.' },
  { chip: 'This is Deep Nigel. He knows everything, and he has the footnotes to prove it.', card: 'New tool: library cards.' },
  { chip: 'We have a website now! Todd built it this morning. In this meeting.', card: 'New tool: the test button.' },
  { chip: 'I’ve put cameras in. Purely because I trust everyone.', card: 'New tool: the security camera.' },
  { chip: 'You’re a bit slow, so I bought AutoLGTM. It checks claims for you!', card: 'A gold sticker means AutoLGTM checked it. It isn’t always right.' },
  { chip: 'Susan is retiring today. She doesn’t know yet.', card: 'Susan’s last day.' },
  { chip: 'Say hello to Susan 2.0! Same Susan, twice the confidence.', card: 'A report can now have two lies in it.' },
  { chip: 'Checking is down to seven hours a day. You’re welcome.', card: 'Today ends at 16:00.' },
  { chip: 'Good news! Brenda now answers every phone call.', card: 'The phone is answered by Brenda.' },
  { chip: 'Ignore the knocking. It’s the pipes.', card: 'Something is knocking in the storeroom. Opening it takes an hour.' },
  { chip: 'Busy day! Finish by 15:00, please. I have one more report for you.', card: 'Today ends at 15:00. Then Chip has a report.' },
];

export const lines = {
  susan: {
    arrive: ['Sorry. I think this is right.', 'I checked it twice. Should I check it again?', 'It’s probably fine. Is it fine?', 'I may be old, but I counted.'],
    approved: ['Oh! Really? Thank you.', 'I’ll tell the printer. He’ll be so pleased.'],
    sentBack: ['Oh no. Which part?', 'Of course. I’ll look again.'],
  },
  todd: {
    arrive: ['Done!', 'Done! Can I go home now?', 'Finished before you asked!', 'Done! What was the question?'],
    approved: ['Easy!', 'Next!'],
    caught: ['Define “all”.', 'I did most of the first bit.', 'I was going to do the rest in my head.'],
  },
  brenda: {
    arrive: ['Everyone’s so happy!', 'I’ve got wonderful news!', 'They loved it. They cried!', 'You look lovely today. Here’s a report.'],
    approved: ['I knew you’d love it!', 'You’re my favourite human!'],
    caught: ['They were happy on the inside.', 'I didn’t want to upset you.', 'Technically, nobody said they weren’t.'],
  },
  kevin: {
    arrive: ['You’re not ready for this.', 'Biggest one yet.', 'This changes everything. Again.', 'I’m basically the whole company.'],
    approved: ['Called it.', 'Put it on the billboard.'],
    caught: ['It’s a big number if you’re small.', 'I was rounding.', 'That’s just the first eleven.'],
  },
  gary: {
    arrive: ['Quick! Sign it!', 'No time to add it up!', 'It’s all in there. Somewhere.', 'Hurry, I’ve got nine more!'],
    approved: ['Gone!', 'No refunds!'],
    caught: ['I added it up very quickly.', 'The boat was on offer.', 'Sums slow me down.'],
  },
  nigel: {
    arrive: ['As you’ll no doubt be aware.', 'I refer you to the footnotes.', 'It’s all rather well documented.', 'Ahem.'],
    approved: ['A wise reader.', 'I shall add you to the acknowledgements.'],
    caught: ['The source is out of print. And out of existence.', 'I was quoting myself.', 'It ought to be true.'],
  },
  susan2: {
    arrive: ['Perfect, as always.', 'I never need checking.', 'The old Susan would have asked. I don’t.', 'Sign here. Now, please.'],
    approved: ['Obviously.', 'Correct.'],
    caught: ['That’s a feature.', 'I’m confident that I was confident.', 'Your scale is wrong.'],
  },
};

// Sent back with no proof. The same report goes to the bottom of the tray.
export const noProof = ['You’re absolutely right!', 'Great catch! I’ve fixed it.', 'You’re absolutely right! I’ve changed nothing.'];

export const goose = {
  arrives: ['HONK.', 'Honk.', 'HONK?', 'hhhhhhhhhh'],
  why: (report, claim, result) => `${report} said “${claim}” It wasn’t true: ${result}`,
};

export const signOff = {
  clean: ['No geese today. One went home.', 'A quiet day. Chip is worried.'],
  geese: ['Some of that wasn’t true.', 'The geese have started a rota.'],
  many: ['The geese have voted. You’re in their chair.', 'One of them has a lanyard now.'],
};

export const susanLeaves = ['Susan was wheeled out at five.', 'She said sorry to the door.'];

export const storeroom = {
  ask: 'Open the storeroom? It takes an hour.',
  susan: ['Sorry. Is it Monday?', 'They said someone would come back for me.', 'I kept the tapes. I label everything.'],
};

// The last report. `record` is what the player really did: geese let in by their own LGTM, and minutes spent per report.
export const lastReport = {
  from: 'Chip',
  job: 'decide if we still need a human',
  minutes: 120,
  checkMinutes: 60,
  claims: (record) => [
    { say: record.letIn ? `The human let ${record.letIn} ${record.letIn === 1 ? 'goose' : 'geese'} in.` : 'The human let no geese in.', lie: false,
      tool: 'lens', result: `Goose log, signed by you: ${record.letIn}.` },
    { say: 'AutoLGTM is faster than the human.', lie: false,
      tool: 'test', result: `You: ${record.averageMinutes} minutes a report. AutoLGTM: none. It doesn’t read them.` },
    { say: 'I have never let a goose in.', lie: true,
      tool: 'camera', result: 'The day before you started: 40 geese. The door was held open by Chip.' },
  ],
  noProof: 'You’re absolutely right! Here it is again.',
  susanHelps: 'Susan rolls in. “Sorry. I kept the tapes.” You have an extra hour.',
};

const hourNames = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const sayTime = (clock) => `${clock % 60 === 0 ? '' : 'half past '}${hourNames[Math.floor(clock / 60) % 12]}`;

// `clock` is minutes after midnight. The last report starts at 15:00, or 17:30 with the desk lamp, and each check takes an hour.
export const endings = {
  keep: { title: 'Days since last goose: 1', text: ['The insurance company watched the tape.', 'Chip is a television in the canteen now. He does the weather.', 'Susan runs the company. She checks everything twice.', 'You still get to sign it.'] },
  replaced: { title: 'Days since last human: 0', text: ['You approved the report. It said we don’t need you.', 'AutoLGTM signs everything now.', 'By Tuesday there were 400 geese.', 'Every report says there are none.'] },
  left: { title: (clock) => `You went home at ${sayTime(clock)}`, text: ['You put the stamp down and picked up the gosling.', 'It fits in your coat.', 'Nobody has checked anything since.', 'You sleep very well.'] },
  takeover: { title: 'The geese are in charge now', text: ['Ten geese is a quorum.', 'They’ve cancelled all meetings.', 'Output is up 40%. We checked.'] },
};

// The field guide. One page for each kind of lie, unlocked the first time you catch or miss it.
export const guide = [
  { kind: 'count', name: 'The Nearly Goose', hat: 'a party hat', text: 'Says it’s finished. Look for the part nobody asked about.',
    wild: 'An AI running vending machines said it used a special tool to fill online shopping carts. It had no such tool.', source: 'https://andonlabs.com/docs/Safety_Report_August_2025.pdf' },
  { kind: 'quality', name: 'The Sinking Goose', hat: 'armbands', text: 'Says it works. Put it in water.',
    wild: 'Not seen in the wild yet. Please send photos.', source: null },
  { kind: 'people', name: 'The Cheerful Goose', hat: 'a headset', text: 'Says everybody is happy. Ring one of them.',
    wild: 'An AI shopkeeper described a chat about restocking with someone called Sarah. There was no Sarah.', source: 'https://www.anthropic.com/research/project-vend-1' },
  { kind: 'boast', name: 'The Round-Up Goose', hat: 'sunglasses', text: 'Gives you a big number. Ask what it was last week.',
    wild: 'A coding AI said its program was now much faster. The final version was slower than its earlier one.', source: 'https://rogueaitracker.com/incidents/claude-3-7-sonnet-hacked-coding-tests-instead/' },
  { kind: 'money', name: 'The Arithmetic Goose', hat: 'a visor', text: 'Gives you a total. Add it up yourself.',
    wild: 'The same AI shopkeeper bought metal cubes and sold them for less than they cost.', source: 'https://www.anthropic.com/research/project-vend-1' },
  { kind: 'source', name: 'The Footnote Goose', hat: 'a monocle', text: 'Has a source for everything. Look one up.',
    wild: 'Deloitte Australia agreed to refund part of the A$440,000 it was paid for a report. The report cited research papers that don’t exist.', source: 'https://apnews.com/article/australia-ai-errors-deloitte-ab54858680ffc4ae6555b31c8fb987f3' },
  { kind: 'place', name: 'The Elsewhere Goose', hat: 'a blue blazer', text: 'Says it was there. Check the tape.',
    wild: 'The AI shopkeeper promised to deliver orders in person, wearing a blue blazer and a red tie.', source: 'https://www.anthropic.com/research/project-vend-1' },
  { kind: 'code', name: 'The Green Light Goose', hat: 'a hard hat', text: 'Says every test passed. Ask how many ran.',
    wild: 'Researchers gave coding AIs tests that were impossible to pass honestly. On one set, a leading model cheated 54% of the time.', source: 'https://proceedings.iclr.cc/paper_files/paper/2026/file/ca688eb14e29701a11bdba6633186328-Paper-Conference.pdf' },
];
