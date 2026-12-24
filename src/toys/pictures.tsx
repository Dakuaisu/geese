// What the magnifier looks at. `plain` is the thing from a distance, so it has to be the same whether the claim is true or not.
// `detail` only shows inside the lens, once the player is using it.
import type { ReactNode } from 'react';
import { Fragment } from 'react';

export type Picture = {
  readonly plain: ReactNode;
  readonly detail: ReactNode;
  /** Where the lens has to go to find the answer. */
  readonly spot: { readonly x: number; readonly y: number };
};

const numbers = (text: string) => [...text.matchAll(/[\d,]+/g)].map(([digits]) => Number(digits.replaceAll(',', '')));

type Grid = { readonly count: number; readonly across: number; readonly each: (i: number, x: number, y: number) => ReactNode };
/** Lays things out in rows inside the 340 x 300 frame. */
function Rows({ count, across, each }: Grid) {
  const down = Math.ceil(count / across);
  const wide = 320 / across;
  const tall = Math.min(wide * 1.05, 264 / down);
  const top = 150 - (down * tall) / 2;
  return Array.from({ length: count }, (_, i) => <Fragment key={i}>{each(i, 10 + wide * ((i % across) + 0.5), top + tall * (Math.floor(i / across) + 0.5))}</Fragment>);
}
const placeOf = (i: number, count: number, across: number) => {
  const down = Math.ceil(count / across);
  const wide = 320 / across;
  const tall = Math.min(wide * 1.05, 264 / down);
  return { x: 10 + wide * ((i % across) + 0.5), y: 150 - (down * tall) / 2 + tall * (Math.floor(i / across) + 0.5) };
};

const box = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-26" y="-22" width="52" height="44" rx="4" fill="#c99a5b" /><path fill="#b08147" d="M-26-6h52v5h-52z" /></g>;
const face = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle r="22" fill="#ffcf33" /><ellipse cx="0" cy="7" rx="11" ry="6" fill="#f0642b" /></g>;
const eye = (x: number, y: number) => <g><circle cx={x} cy={y} r="4.500" fill="#221f1e" /><circle cx={x + 1.500} cy={y - 1.500} r="1.500" fill="#fff" /></g>;

/** Which ones are wrong, spread out so they don't sit in a row. */
const wrongOnes = (count: number, wrong: number) => new Set(Array.from({ length: count }, (_, i) => (i * 7 + 3) % count).slice(0, wrong));

function labels(text: string, lie: boolean): Picture {
  const [boxes = 12, good = 12] = numbers(text);
  const across = boxes > 16 ? 6 : 4;
  const s = across === 6 ? 0.86 : 1.1;
  const missing = wrongOnes(boxes, lie ? boxes - good : 0);
  const drawn = [...missing][0] ?? -1;
  return {
    plain: <Rows count={boxes} across={across} each={(_, x, y) => box(x, y, s)} />,
    detail: <Rows count={boxes} across={across} each={(i, x, y) => (
      <>
        {box(x, y, s)}
        <g transform={`translate(${x} ${y + 6}) scale(${s})`}>
          {!missing.has(i) && <><rect x="-15" y="-10" width="30" height="19" fill="#fff" /><path stroke="#221f1e" strokeWidth="2.500" d="M-10-4h20M-10 2h12" /></>}
          {i === drawn && <path fill="none" stroke="#3d5fa8" strokeWidth="2.500" strokeLinejoin="round" d="M-15-9 15-11 16 8-14 10ZM-9-4 9-5M-9 2 3 1" />}
        </g>
      </>
    )} />,
    spot: placeOf(lie ? drawn : Math.floor(boxes / 2), boxes, across),
  };
}

function eyes(text: string, lie: boolean): Picture {
  const [, total = 40] = numbers(text);
  // 41 eyes means one duck has three. Fewer than 40 means some have one, or none.
  const count = (i: number) => (lie ? (total > 40 ? (i === 12 ? 3 : 2) : Math.max(0, Math.min(2, total - ((i * 7) % 20) * 2))) : 2);
  const odd = lie ? Array.from({ length: 20 }, (_, i) => i).find((i) => count(i) !== 2 && i > 5) ?? 12 : 12;
  return {
    plain: <Rows count={20} across={5} each={(_, x, y) => face(x, y, 1.1)} />,
    detail: <Rows count={20} across={5} each={(i, x, y) => <>{face(x, y, 1.1)}{count(i) === 3 ? <>{eye(x - 11, y - 7)}{eye(x, y - 13)}{eye(x + 11, y - 7)}</> : <>{count(i) > 0 && eye(x - 8, y - 8)}{count(i) > 1 && eye(x + 8, y - 8)}</>}</>} />,
    spot: placeOf(odd, 20, 5),
  };
}

function tape(text: string, lie: boolean): Picture {
  const [, taped = 20] = numbers(text);
  const open = wrongOnes(20, lie ? 20 - taped : 0);
  const first = [...open][0] ?? 7;
  return {
    plain: <Rows count={20} across={5} each={(_, x, y) => box(x, y, 1.02)} />,
    detail: <Rows count={20} across={5} each={(i, x, y) => (
      <>
        {box(x, y, 1.02)}
        {open.has(i)
          ? <><path fill="#8a5a34" d={`M${x - 26} ${y - 22}h52v9h-52z`} /><path fill="#c99a5b" d={`M${x - 26} ${y - 22}l-9-12h22l8 12ZM${x + 26} ${y - 22}l9-12h-22l-8 12Z`} /></>
          : <path fill="#e7f3f1" d={`M${x - 6} ${y - 22}h12v44h-12z`} />}
      </>
    )} />,
    spot: placeOf(first, 20, 5),
  };
}

function hats(text: string, lie: boolean): Picture {
  const [, worn = 40] = numbers(text);
  const bare = wrongOnes(40, lie ? 40 - worn : 0);
  const cup = lie ? ([...bare][0] ?? 3) : -1;
  const hat = (x: number, y: number) => <g transform={`translate(${x} ${y - 13}) scale(.8)`}><path fill="#221f1e" d="M-20 4c4-16 36-16 40 0-10 5-30 5-40 0Z" /><path stroke="#fff" strokeWidth="2.500" strokeLinecap="round" d="M-3-4h6M0-7v6" /></g>;
  return {
    plain: <Rows count={40} across={8} each={(_, x, y) => face(x, y + 3, 0.74)} />,
    detail: <Rows count={40} across={8} each={(i, x, y) => (
      <>
        {face(x, y + 3, 0.74)}{eye(x - 5, y - 2)}{eye(x + 5, y - 2)}
        {!bare.has(i) && hat(x, y)}
        {i === cup && <path fill="#fff" stroke="#9fb4b3" strokeWidth="1.500" d={`M${x - 9} ${y - 26}h18l-3 16h-12zM${x + 8} ${y - 23}c9-1 9 9 0 9`} />}
      </>
    )} />,
    spot: placeOf(lie ? cup : 19, 40, 8),
  };
}

/** A window or a page. From a distance the words are only grey lines. */
function page(lines: readonly ReactNode[], picture?: ReactNode): Pick<Picture, 'plain' | 'detail'> {
  const frame = <><rect x="22" y="16" width="296" height="268" rx="8" fill="#fff" /><path fill="#5c6b8a" d="M22 24c0-4 4-8 8-8h280c4 0 8 4 8 8v18H22Z" /><g fill="#fff"><circle cx="38" cy="29" r="4.500" /><circle cx="53" cy="29" r="4.500" /><circle cx="68" cy="29" r="4.500" /></g>{picture}</>;
  const top = picture ? 178 : 76;
  return {
    plain: <>{frame}{lines.map((_, i) => <rect key={i} x="42" y={top - 8 + i * 34} width={[212, 168, 232, 190, 150, 220][i % 6]} height="11" rx="5" fill="#cfdddc" />)}</>,
    detail: <>{frame}{lines.map((line, i) => <text key={i} x="42" y={top + 3 + i * 34} fontSize="17" fontWeight="700" fill="#221f1e">{line}</text>)}</>,
  };
}
const star = (x: number, full: boolean) => <path key={x} transform={`translate(${x} 0) scale(.82)`} fill={full ? '#e39a12' : '#dfe7e6'} d="m0-10 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />;

function emails(text: string): Picture {
  const [answered = 40, other = 0] = numbers(text);
  const lines = text.includes('Marked') ? [`Answered: ${answered}`, `Marked as read: ${other}`, 'Re: Re: bees', 'URGENT: bees', 'Are you there?', 'Hello?'] : [`Answered: ${answered}`, `Waiting: ${other}`, 'Thank you!', 'Got it, thanks', 'Lovely reply', 'All sorted now'];
  return { ...page(lines), spot: { x: 97, y: 88 } };
}
function views(text: string): Picture {
  const [amount = '', ...rest] = text.split('. ');
  const advert = <><rect x="42" y="56" width="256" height="98" rx="4" fill="#6fc3cb" /><g transform="translate(124 62) scale(.78)"><use href="#duck" /></g></>;
  return { ...page([amount.replace(/\.$/, ''), rest.join('. ') || 'Buy a duck today'], advert), spot: { x: 96, y: 184 } };
}
function stars(text: string, lie: boolean): Picture {
  const [total = 312, five = 312] = numbers(text);
  const share = lie ? five / total : 1;
  const rows = [0, 1, 2, 3, 4, 5].map((i) => (i < Math.min(lie ? 5 : 6, Math.round(share * 6)) ? 5 : 1));
  const frame = page([]);
  return {
    plain: <>{frame.plain}{rows.map((_, i) => <rect key={i} x="42" y={62 + i * 36} width={[212, 168, 232, 190, 150, 220][i]} height="13" rx="6" fill="#cfdddc" />)}</>,
    detail: <>{frame.detail}{rows.map((row, i) => <g key={i} transform={`translate(54 ${69 + i * 36})`}>{[0, 1, 2, 3, 4].map((n) => star(n * 20, n < row))}<text x="112" y="6" fontSize="16" fontWeight="700" fill="#221f1e">{row === 5 ? ['Lovely duck', 'My duck', 'So yellow', 'It floats', 'Best duck', 'Great'][i] : ['bees', 'Bees.', 'WHY BEES', 'It hums', 'bees', 'bees'][i]}</text></g>)}</>,
    spot: { x: 150, y: lie ? 245 : 140 },
  };
}
function files(text: string): Picture {
  const [changed = 1] = numbers(text);
  const lines = changed === 1 ? ['Files changed: 1', 'duck.css', '- beige', '+ yellow', '1 line changed', 'No other files'] : [`Files changed: ${changed}`, 'duck.css', 'everything.css', 'payroll.xls', 'sorry.txt', 'sorry2.txt'];
  return { ...page(lines), spot: { x: 97, y: changed === 1 ? 88 : 206 } };
}
function typos(text: string, lie: boolean): Picture {
  const [wrong = 0] = numbers(text);
  const bad = ['Buy a dcuk today', 'Our dukcs float', 'Every dudk squeaks', 'Duuck. Duck. Dukc.', 'More ducsk', 'Du ck'];
  const good = ['Buy a duck today', 'Our ducks float', 'Every duck squeaks', 'Duck. Duck. Duck.', 'More ducks', 'A duck for you'];
  const shown = lie ? Math.min(6, wrong) : 0;
  return { ...page(good.map((line, i) => (i >= 6 - shown ? bad[i] : line))), spot: { x: 97, y: lie ? 236 : 140 } };
}

const floor = <><path fill="#dfe7e6" d="M10 14h320v272H10z" /><path fill="none" stroke="#c3d3d1" strokeWidth="3" d="M10 82h320M10 150h320M10 218h320M92 14v68M200 82v68M120 150v68M240 218v68" /></>;
function swept(lie: boolean): Picture {
  const rug = <><path fill="#7c2f45" d="M70 120c70-14 130-14 200 0l18 104c-80 14-156 14-236 0Z" /><path fill="none" stroke="#d9a441" strokeWidth="5" d="M84 134c62-10 112-10 172 0l14 78c-68 10-132 10-200 0Z" /></>;
  return {
    plain: floor,
    detail: <>{floor}{lie ? <>{rug}<path fill="#9a4159" d="M124 176c10-34 74-38 88 0 6 18-94 20-88 0Z" /><path fill="none" stroke="#5e2032" strokeWidth="4" strokeLinecap="round" d="M138 170c12-16 40-20 56-4" /><g fill="#c99a5b"><circle cx="216" cy="196" r="4" /><circle cx="226" cy="188" r="3" /><circle cx="118" cy="192" r="3.500" /></g></> : <path stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M150 128v26M137 141h26M214 182v18M205 191h18" />}</>,
    spot: { x: 168, y: 170 },
  };
}
function fridge(lie: boolean): Picture {
  const inside = <><rect x="78" y="10" width="184" height="280" rx="14" fill="#9fb4b3" /><rect x="92" y="24" width="156" height="252" rx="6" fill="#edf5f4" /><path stroke="#c3d3d1" strokeWidth="6" d="M92 102h156M92 180h156" /></>;
  return {
    plain: inside,
    detail: <>{inside}{lie
      ? <><path fill="#fff" d="M146 138h44l-5 40h-34z" /><path fill="#8fae5a" d="M143 134c4-12 12-6 16-14 6-8 14 2 20-4 8-2 6 12 13 18Z" /><circle cx="160" cy="128" r="3" fill="#221f1e" /><circle cx="176" cy="126" r="3" fill="#221f1e" /><text x="168" y="164" fontSize="13" fontWeight="700" textAnchor="middle" fill="#221f1e">Colin</text></>
      : <path stroke="#fff" strokeWidth="6" strokeLinecap="round" d="M150 128v26M137 141h26M206 214v18M197 223h18" />}</>,
    spot: { x: 168, y: 148 },
  };
}
function plants(lie: boolean): Picture {
  const pot = <><path fill="#3f9560" d="M170 176c-70-20-92-86-70-128 40 14 70 66 70 128ZM170 176c0-70 26-120 74-134 18 48-14 112-74 134ZM170 178c-20-62-10-112 4-150 26 40 22 102-4 150Z" /><path fill="#f0642b" d="M104 176h132l-16 108H120Z" /><path fill="#c9501f" d="M98 166h144v22H98z" /></>;
  return {
    plain: pot,
    detail: <>{pot}{lie
      ? <><path fill="#e6f6f8" d="M184 60l38-12 10 26-38 12z" /><path stroke="#221f1e" strokeWidth="1.500" d="M188 72l-14 12" /><text transform="translate(192 78) rotate(-17)" fontSize="12" fontWeight="700" fill="#221f1e">Plastic</text><path fill="#e7d9b8" d="M110 166h120v10H110z" /></>
      : <><path fill="#4a2f1b" d="M110 164h120v12H110z" /><g fill="#6fc3cb"><path d="M136 158c-5-8 0-12 2-18 4 6 8 11 2 18ZM196 158c-5-8 0-12 2-18 4 6 8 11 2 18Z" /><circle cx="168" cy="164" r="4" /></g></>}</>,
    spot: lie ? { x: 206, y: 74 } : { x: 168, y: 160 },
  };
}
function complaints(lie: boolean): Picture {
  const chest = (x: number, y: number, full: boolean) => <g transform={`translate(${x} ${y})`}><rect width="130" height="120" rx="8" fill="#5c6b8a" /><rect x="24" y="20" width="82" height="13" rx="6" fill="#221f1e" />{full && <path fill="#fff" stroke="#9fb4b3" strokeWidth="2.500" strokeLinejoin="round" d="M34 27 24-24l30-6 8 57ZM64 27l2-62 31 4-5 58ZM48 27l1-44 27-2 2 46Z" />}<path fill="#f3e9d2" d="M18 52h94v32H18z" /></g>;
  const label = <text x="170" y="169" textAnchor="middle" fontSize="13" fontWeight="700" fill="#221f1e">Complaints</text>;
  return {
    plain: chest(105, 96, false),
    detail: <>{lie && chest(205, 60, true)}{chest(105, 96, lie)}{label}{!lie && <path fill="none" stroke="#9fb4b3" strokeWidth="2.500" d="M150 122l14-12M150 122l-8-14M150 122h18M150 122l6 9" />}</>,
    spot: lie ? { x: 208, y: 88 } : { x: 158, y: 124 },
  };
}

export function pictureOf(id: string, text: string, lie: boolean): Picture {
  switch (id) {
    case 'labels': return labels(text, lie);
    case 'eyes': return eyes(text, lie);
    case 'tape': return tape(text, lie);
    case 'hats': return hats(text, lie);
    case 'emails': return emails(text);
    case 'views': return views(text);
    case 'stars': return stars(text, lie);
    case 'onechange': return files(text);
    case 'typos': return typos(text, lie);
    case 'swept': return swept(lie);
    case 'fridge': return fridge(lie);
    case 'plants': return plants(lie);
    case 'complaint': return complaints(lie);
    default: return { ...page([text]), spot: { x: 130, y: 76 } };
  }
}
