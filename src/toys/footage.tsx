// What the security camera saw. Each claim has two endings, and the tape stops on the frame that matters.
import type { ReactNode } from 'react';
import { workers, type WorkerId } from '../engine/content';
import { Bin, Crate, DARK, DoorWay, FLOOR, MID, Machine, PALE, Person, Room, Sky, Table, Words } from './footageParts';

type Scene = { readonly lie: boolean; /** What the worker claimed. */ readonly say: string; readonly text: string; readonly who: WorkerId | 'chip' };
type Draw = (scene: Scene) => ReactNode;

const upTo = (count: number) => Array.from({ length: count }, (_, i) => i);
const duck = (x: number, y: number, s: number, key?: number) => <g key={key} transform={`translate(${x} ${y}) scale(${s})`}><use href="#duck" /></g>;
const van = (x: number, className?: string) => <g transform={`translate(${x} ${FLOOR + 8})`}><g className={className}><path fill="#5c7a74" d="M-52-62h70l26 28v28h-96Z" /><path fill={PALE} d="M20-54 38-34H20Z" /><path fill={DARK} d="M-52-12h96v8h-96z" /><circle cx="-30" cy="-4" r="11" fill={DARK} /><circle cx="24" cy="-4" r="11" fill={DARK} />{duck(-46, -58, 0.42)}</g></g>;
const goose = (x: number, y: number, s: number, key?: number) => <g key={key} transform={`translate(${x} ${y}) scale(${s})`}><use href="#goose-legs" /><use href="#goose-body" /><use href="#goose-head" /></g>;

const scenes: Readonly<Record<string, Draw>> = {
  packed({ text }) {
    const trays = Number(/^\d+/.exec(text)?.[0] ?? 0);
    return (
      <>
        <Room /><Crate x={176} s={1.15} />
        {upTo(trays).map((i) => <g key={i} transform={`translate(${16 + (i % 4) * 38} ${FLOOR - 10 - Math.floor(i / 4) * 24})`}><rect width="34" height="7" rx="2" fill={DARK} />{[0, 1, 2].map((n) => duck(1 + n * 11, -11, 0.1, n))}</g>)}
      </>
    );
  },
  yard: ({ lie }) => (
    <>
      <Sky /><path stroke={MID} strokeWidth="7" d="M0 118h300M0 140h300" /><path stroke={MID} strokeWidth="10" d={upTo(8).map((i) => `M${10 + i * 40} 104v60`).join('')} />
      {lie ? <><Crate x={40} s={0.62} /><Crate x={112} s={0.62} /><Crate x={76} y={118} s={0.62} /><Crate x={196} s={0.62} /><path className="rain" stroke={PALE} strokeWidth="3" strokeLinecap="round" d={upTo(26).map((i) => `M${(i * 47) % 300} ${(i * 71) % 170}l-7 16`).join('')} /></> : <circle cx="248" cy="44" r="20" fill="#fff" />}
    </>
  ),
  shelves: ({ lie }) => (
    <>
      <Room />
      {upTo(8).map((i) => <g key={i} transform={`translate(${14 + (i % 4) * 70} ${i < 4 ? 82 : 150})`}><rect width="62" height="8" fill={DARK} />{(!lie || i === 0) && upTo(4).map((n) => duck(n * 15 - 1, -17, 0.155, n))}</g>)}
      {lie && <><path fill="none" stroke="#fff" strokeWidth="5" d="M8 40h74v56H8Z" /><path fill="#fff" d="m88 34 5 9 10 1-8 7 3 10-10-5-9 5 2-10-7-7 10-1Z" /></>}
    </>
  ),
  thanks: ({ lie }) => (
    <>
      <Sky /><Crate x={176} s={0.7} /><path fill="#b08147" d="M170 112l22-14 12 14ZM250 112l-22-14-12 14Z" />
      {lie ? <><Person x={74} pose="run" mood="sad" flip className="fast-run" /><g className="bees" fill={DARK}>{upTo(14).map((i) => <ellipse key={i} cx={210 - ((i * 59) % 101)} cy={100 - ((i * i * 17) % 67)} rx="4" ry="3" />)}</g></> : <><Person x={132} pose="hold" mood="happy" />{duck(188, 92, 0.3)}</>}
    </>
  ),
  called: ({ lie, who }) => (
    <>
      <Room /><Table x={172} w={92} /><Machine who={who} x={104} flip={lie} />
      {lie ? <g transform="translate(188 82) scale(.32)"><use href="#phone" /></g> : <><g transform="translate(188 82) scale(.32)"><use href="#phone-base" /></g><g className="fast-nod" transform="translate(126 66) rotate(64) scale(.32)"><use href="#phone-receiver" /></g></>}
    </>
  ),
  wait: ({ lie }) => (
    <>
      <Room /><path fill={DARK} d="M176 104h124v60H176z" /><path fill={MID} d="M168 96h132v10H168z" /><Words x={238} y={140} size={15}>{null}</Words>
      {lie ? (
        <Person x={104} pose="hold" mood="sad" size={1.15}><path fill="#fff" d="M0-34h34v15H0z" /><path stroke="#fff" strokeWidth="3" d="M7-34v-10M17-34v-10M27-34v-10" /><path className="tears" fill="#fff" d="M-6-56c-3 4 3 5 1 0ZM6-54c-3 4 3 5 1 0Z" /></Person>
      ) : <Person x={104} pose="hold" size={1.15}><path fill="#fff" d="M-2-46l16 4 16-4v24l-16 4-16-4Z" /><path stroke={MID} strokeWidth="2" d="M14-42v24" /></Person>}
    </>
  ),
  agreed: ({ lie, who }) => (
    <>
      <Room />
      {lie ? <><Machine who={who} x={150} size={0.4} className="fast-nod" />{[38, 78, 222, 262].map((x) => <path key={x} fill="none" stroke={DARK} strokeWidth="6" strokeLinejoin="round" d={`M${x - 11} 104v60M${x + 11} 134v30M${x - 11} 134h22`} />)}</> : upTo(6).map((i) => <Person key={i} x={36 + i * 46} y={FLOOR - 4} mood="happy" size={0.95} className="fast-nod" />)}
      <path fill={DARK} d="M16 138h268v11H16z" />
    </>
  ),
  supplier: ({ lie }) => lie
    ? <><Sky /><g transform={`translate(226 ${FLOOR + 6})`}><path fill="#fff" d="M-52-10c0-16 8-20 20-22l14-18h34l16 18c14 2 20 8 20 22Z" /><path fill={MID} d="M-14-32-4-44H4v12ZM10-32v-12h6l10 12Z" /><circle cx="-28" cy="-8" r="11" fill={DARK} /><circle cx="28" cy="-8" r="11" fill={DARK} /></g><Person x={108} pose="run" mood="sad" className="fast-run" /><path stroke={MID} strokeWidth="4" strokeLinecap="round" d="M30 104h32M20 122h34M34 140h26" /></>
    : <><Room /><Table x={120} w={120} /><Person x={110} pose="sit" mood="happy" size={1.1} className="fast-nod" /><path fill="#fff" d="M152 106l52-4 4 18-56 2Z" /><path stroke={DARK} strokeWidth="3" fill="none" strokeLinecap="round" d="M166 114c6-7 8 4 14-2s7 3 13-2" /></>,
  sorry: ({ lie, who }) => (
    <><Room /><Machine who={who} x={72} size={0.44} /><g transform="rotate(-5 206 92)"><rect x="132" y="44" width="150" height="94" rx="4" fill="#fff" />{duck(188, 52, 0.32)}<Words x={207} y={120} size={lie ? 17 : 26}>{lie ? 'Congratulations' : 'Sorry'}</Words></g></>
  ),
  invited: ({ lie }) => (
    <><Sky />{van(lie ? 256 : 214, 'fast-drive')}
      {lie ? <><path stroke={DARK} strokeWidth="6" d={`${upTo(6).map((i) => `M${14 + i * 22} 78v86`).join('')}M6 94h126M6 146h126`} /><rect x="110" y="114" width="28" height="22" rx="4" fill="#fff" /><path fill="none" stroke="#fff" strokeWidth="5" d="M117 114v-8c0-9 14-9 14 0v8" /><Person x={162} mood="sad" pose="hold" flip /></> : <Person x={76} pose="wave" mood="happy" className="fast-nod" />}
    </>
  ),
  training: ({ lie }) => (
    <><Room />{upTo(6).map((i) => <g key={i}><Person x={30 + i * 48} y={FLOOR - 2} size={0.94} pose={lie ? 'asleep' : 'hold'} mood="happy" />{lie ? <Words x={44 + i * 48} y={76 - (i % 2) * 8} size={15}>z</Words> : <g transform={`translate(${26 + i * 48} 124)`}><rect width="24" height="17" fill="#fff" /><circle cx="12" cy="8" r="4" fill={MID} /></g>}</g>)}</>
  ),
  queue: ({ lie }) => (
    <><Sky /><path fill={MID} d="M206 30h94v134h-94z" /><DoorWay x={236} w={44} h={92} />
      {lie ? <><path stroke={DARK} strokeWidth="6" d="M70 60v104" /><rect x="44" y="40" width="52" height="30" rx="4" fill="#fff" /><Words x={70} y={61} size={16}>Bus</Words><Person x={118} flip /></> : <>{upTo(11).map((i) => <Person key={`b${i}`} x={6 + i * 20} y={146} size={0.6} />)}{upTo(9).map((i) => <Person key={i} x={14 + i * 26} y={FLOOR + 6} size={0.78} mood="happy" className="fast-nod" />)}</>}
    </>
  ),
  read: ({ lie, say, who }) => (
    <><rect width="300" height="200" fill="#8fa9a3" /><path fill="#7b9690" d={`M0 ${FLOOR}h300v40H0Z`} /><rect x="196" y="22" width="72" height="58" fill={DARK} /><path fill="#fff" d="M240 36a16 16 0 1 0 10 28 14 14 0 0 1-10-28Z" /><Machine who={who} x={104} size={0.46} />
      <Table x={168} w={104} />{lie ? <g><rect x="190" y="88" width="58" height="34" rx="3" fill="#d9c3a5" /><Words x={219} y={110} size={11}>{/\d+/.exec(say)?.[0]} pages</Words></g> : <g className="fast-nod"><path fill="#fff" d="M178 116c14-10 28-10 40-2 12-8 26-8 40 2v-26c-14-8-28-8-40 0-12-8-26-8-40 0Z" /><path stroke={MID} strokeWidth="2.500" d="M218 92v22M186 98h24M186 105h24M226 98h24M226 105h24" /></g>}
    </>
  ),
  inperson: ({ lie, who }) => lie
    ? <><Room /><Machine who={who} x={150} size={0.52} /><g fill="none" stroke="#fff" strokeWidth="2.500"><path d="M84 40l44 44M84 40v52M84 40h52M84 58c10 2 16-4 18-18M84 78c22 2 34-14 38-38" /><path d="M216 64l-26 22M216 64v32M216 64h-34M216 78c-8 0-12-6-14-14" /></g></>
    : <><Room /><DoorWay x={206} w={62} h={118} open /><Machine who={who} x={132} size={0.44} className="fast-roll" /><Crate x={52} s={0.5} /><path stroke={MID} strokeWidth="4" strokeLinecap="round" d="M34 96h28M24 112h30" /></>,
  door: ({ lie }) => (
    <><Room /><DoorWay x={106} w={84} h={132} open={lie} />{lie && <g transform="translate(116 62) scale(.44)"><use href="#goose-legs" /><use href="#goose-body" /><use href="#goose-stare" /></g>}<Words x={60} y={62} size={13}>Back door</Words></>
  ),
  oven: ({ lie, who }) => (
    <><Room /><rect x="196" y="62" width="84" height="102" rx="5" fill={DARK} /><rect x="208" y="96" width="60" height="48" rx="4" fill="#fff" />{duck(221, 104, 0.28)}<g fill={MID}><circle cx="216" cy="78" r="5" /><circle cx="238" cy="78" r="5" /><circle cx="260" cy="78" r="5" /></g>
      <Machine who={who} x={lie ? 74 : 138} size={0.44} flip={!lie} />{lie && <><path fill="#93b1aa" d="M0 0h22v164H0z" /><path stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" d="M38 92H26" /></>}
    </>
  ),
  desk: ({ lie, who }) => (
    <><Room />{lie ? <><path stroke={DARK} strokeWidth="7" strokeLinecap="round" d="M104 40v124" /><path fill={PALE} d="M82 36c4-16 40-16 44 0-6 10-38 10-44 0Z" /><path fill="#5c7a74" d="M76 62c14-8 42-8 56 0l12 78h-24l-4-44-2 48H94l-2-48-4 44H64Z" /><g fill="#fff"><circle cx="104" cy="86" r="3" /><circle cx="104" cy="102" r="3" /></g></> : <Machine who={who} x={104} size={0.46} />}<Table x={166} w={104} /><rect x="196" y="84" width="46" height="34" rx="4" fill={DARK} /><path fill={DARK} d="M212 116h14v8h-14z" /></>
  ),
  lunch: ({ lie, who }) => (
    <><Room /><DoorWay x={206} w={60} h={114} open />{lie ? <><path fill="none" stroke={DARK} strokeWidth="7" strokeLinecap="round" d="M84 164v-24M66 164l18-14 18 14" /><rect x="58" y="122" width="54" height="15" rx="7" fill="#5c7a74" /><rect x="64" y="60" width="42" height="56" rx="10" fill="#5c7a74" /><path fill="none" stroke="#fff" strokeWidth="2.500" d="M64 60l24 26M64 60v34M64 60h34M64 78c8 0 14-8 16-18" /></> : <Machine who={who} x={150} size={0.42} className="fast-roll" />}
      <rect x="112" y="22" width="80" height="26" rx="4" fill="#fff" /><Words x={152} y={40} size={13}>Lunch</Words></>
  ),
  bins: ({ lie }) => lie
    ? <><Room /><Bin x={92} /><Bin x={168} tilt={-4} /><path stroke="#fff" strokeWidth="3" strokeLinecap="round" d="M196 124h12M198 138h14" /><DoorWay x={226} w={52} h={104} /></>
    : <><Sky /><path fill={MID} d="M0 40h112v124H0z" /><DoorWay x={36} w={46} h={96} /><Bin x={168} /><Bin x={230} /><circle cx="256" cy="40" r="17" fill="#fff" /></>,
  'last-3': () => (
    <><Sky /><path fill={MID} d="M182 0h118v164H182z" /><rect x="196" y="38" width="74" height="126" fill={DARK} /><g transform="translate(170 14) scale(.44)"><use href="#chip" /></g>
      {upTo(22).map((i) => goose(((i * 47) % 200) - 22, 74 + Math.floor(i / 8) * 26, 0.26 + Math.floor(i / 8) * 0.05, i))}</>
  ),
};

/** The time in the corner of the tape. The scene decides where it stops. */
export function stopsAt(text: string): string {
  if (/Thursday/.test(text)) return 'Thu 09:00';
  return [...text.matchAll(/\d\d:\d\d/g)].at(-1)?.[0] ?? '14:20';
}

export function Footage({ id, ...scene }: Scene & { readonly id: string }) {
  const draw = scenes[id];
  return draw ? draw(scene) : <><Room />{scene.who !== 'chip' && <><Machine who={scene.who} x={150} size={0.5} /><Words x={150} y={30} size={12}>{workers[scene.who].short}</Words></>}</>;
}
