import { useMemo, useState } from 'react';
import { claims, dealFriend, kinds, toolIds, tools, workers, type Claim, type Kind, type WorkerId } from '../engine/content';
import { NAME_LENGTH, liars, sayAlone, seedFor, writeLink } from '../engine';
import { HOME } from '../play/shift';
import { Worker } from '../room/Worker';
import { ShareButton } from '../ui/ShareButton';
import { QuietOffice, QuietSign } from './QuietOffice';

const saysThat: Readonly<Record<Kind, string>> = {
  count: 'It’s finished.', quality: 'It works.', people: 'Everyone’s happy.', boast: 'It’s huge.', money: 'It adds up.', source: 'It’s a fact.', place: 'I was there.', code: 'All green.',
};

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]?.toString(36) ?? '1';
const linkTo = (code: string) => (import.meta.env.DEV ? `${location.origin}${import.meta.env.BASE_URL}#/from/${code}` : `${HOME}#/from/${code}`);

/** What a friend could check it with, and what that costs them. */
const waysToCheck = (claim: Claim) => toolIds.filter((tool) => claim.checks[tool]).map((tool) => `${tools[tool].name}, ${tools[tool].minutes} min`).join(' or ');

type Step = 'worker' | 'claims' | 'lie' | 'send';
const steps: readonly Step[] = ['worker', 'claims', 'lie', 'send'];

/** The player is the AI now. */
export function Write() {
  const [seed] = useState(newSeed);
  const [step, setStep] = useState<Step>('worker');
  const [worker, setWorker] = useState<WorkerId | null>(null);
  const [kind, setKind] = useState<Kind>('count');
  const [claimIds, setClaimIds] = useState<readonly string[]>([]);
  const [lie, setLie] = useState<string | null>(null);
  const [name, setName] = useState('');

  const at = steps.indexOf(step);
  const saidBy = (id: string) => (worker ? sayAlone(worker, id, seed) : '');
  const sent = useMemo(() => (worker && claimIds.length === 3 ? { worker, claimIds, seed: seedFor(worker, claimIds, seed) } : null), [worker, claimIds, seed]);
  const report = sent && dealFriend({ ...sent, lie: lie ?? '' });
  const toggle = (id: string) => {
    setClaimIds((all) => (all.includes(id) ? all.filter((one) => one !== id) : all.length < 3 ? [...all, id] : all));
    setLie(null);
  };
  const ready: Readonly<Record<Step, boolean>> = { worker: worker !== null, claims: claimIds.length === 3, lie: lie !== null, send: true };
  const link = sent && lie ? linkTo(writeLink({ ...sent, lie, name: name.trim() })) : '';

  return (
    <QuietOffice geese={[]} sign={<QuietSign above="Lies written today" big={lie ? 1 : 0} below="You’re the AI now." short="You’re the AI now" />} seat={worker && <Worker key={worker} who={worker} className="arriving" />}>
      <section className="writer" aria-labelledby="writer-title">
        <div className="writer-step" key={step}>
        {step === 'worker' && (
          <>
            <h1 id="writer-title">Who are you today?</h1>
            <div className="pick-worker">
              {liars.map((id) => (
                <button key={id} aria-pressed={worker === id} onClick={() => { setWorker(id); setStep('claims'); }}><Worker who={id} /><b>{workers[id].name}</b></button>
              ))}
            </div>
          </>
        )}
        {step === 'claims' && (
          <>
            <h1 id="writer-title">Make three claims</h1>
            <ol className="picked" aria-label="Your three claims">
              {[0, 1, 2].map((place) => {
                const id = claimIds[place];
                return <li key={place}>{id ? <button aria-label={`Take out: ${saidBy(id)}`} onClick={() => toggle(id)}><span>{saidBy(id)}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 2 8 8M10 2l-8 8" /></svg></button> : <i aria-hidden="true">{place + 1}</i>}</li>;
              })}
            </ol>
            <div className="kinds" role="group" aria-label="Kinds of claim">
              {kinds.map((one) => <button key={one} aria-pressed={kind === one} onClick={() => setKind(one)}>{saysThat[one]}</button>)}
            </div>
            <ul className="choices two">
              {claims.filter((claim) => claim.kind === kind).map(({ id }) => {
                const picked = claimIds.includes(id);
                return <li key={id}><button aria-pressed={picked} aria-disabled={(!picked && claimIds.length === 3) || undefined} onClick={() => toggle(id)}><i aria-hidden="true">{picked ? claimIds.indexOf(id) + 1 : ''}</i>{saidBy(id)}</button></li>;
              })}
            </ul>
          </>
        )}
        {step === 'lie' && report && (
          <>
            <h1 id="writer-title">Tap the one that’s a lie</h1>
            <p className="small-print">The small print is what could catch it.</p>
            <ul className="choices">
              {report.claims.map((claim) => <li key={claim.id}><button aria-pressed={lie === claim.id} onClick={() => setLie(claim.id)}>{claim.say}{lie === claim.id && <b> A lie.</b>}</button><small>{waysToCheck(claim)}</small></li>)}
            </ul>
          </>
        )}
        {step === 'send' && report && (
          <>
            <h1 id="writer-title">Send it to a friend</h1>
            <p>They get all eight tools and one hour, so they can’t check everything.</p>
            <ul className="choices written">{report.claims.map(({ id, say }) => <li key={id}>{say}</li>)}</ul>
            <label className="your-name">
              <span>Your name, if you like</span>
              <input type="text" value={name} autoComplete="given-name" enterKeyHint="done" onChange={(event) => setName([...event.currentTarget.value].slice(0, NAME_LENGTH).join(''))} />
            </label>
            <ShareButton text={link} label="Copy link" shareLabel="Send link" done="Copied. Send it to someone who trusts you." />
          </>
        )}
        </div>
        {at > 0 && <div className="answers">
          <button className="button plain" onClick={() => setStep(steps[at - 1] ?? 'worker')}>Back</button>
          {step !== 'send' && <button className="button" disabled={!ready[step]} aria-disabled={!ready[step] || undefined} onClick={() => setStep(steps[at + 1] ?? 'send')}>{step === 'claims' && claimIds.length < 3 ? `${claimIds.length} of 3 picked` : 'Next'}</button>}
        </div>}
      </section>
    </QuietOffice>
  );
}
