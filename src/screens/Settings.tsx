import { useState } from 'react';
import { closeAll } from '../play/games';
import { go } from '../route';
import { changeSettings, startAgain, textSizes, useSave, type Settings as SettingsData } from '../save';
import { playSound } from '../sound/player';
import { Question } from '../ui/Dialog';
import { applyLayout, isCalm } from '../ui/layout';
import { Page } from './Page';

const set = (next: Partial<SettingsData>) => {
  changeSettings(next);
  applyLayout();
};

function Switch({ label, hint, on, onChange }: { readonly label: string; readonly hint?: string; readonly on: boolean; readonly onChange: (on: boolean) => void }) {
  return (
    <label className="switch">
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={on} onChange={(event) => onChange(event.currentTarget.checked)} />
      <i aria-hidden="true">{on ? 'On' : 'Off'}</i>
    </label>
  );
}

const licence = (file: string) => `${import.meta.env.BASE_URL}licences/${file}.txt`;

export function Settings() {
  const { settings } = useSave();
  const [asking, setAsking] = useState(false);
  return (
    <Page title="Settings" className="settings">
      <div className="sheet">
        <Switch label="Sound" on={settings.sound} onChange={(sound) => { set({ sound }); if (sound) playSound('duck'); }} />
        <label className="slider">
          <b>Volume</b>
          <input type="range" min="0" max="100" step="5" value={Math.round(settings.volume * 100)} disabled={!settings.sound} onChange={(event) => set({ volume: Number(event.currentTarget.value) / 100 })} onPointerUp={() => playSound('honk')} />
        </label>
        <fieldset className="sizes">
          <legend><b>Text size</b></legend>
          {textSizes.map((size) => (
            <label key={size}><input type="radio" name="text-size" checked={settings.text === size} onChange={() => set({ text: size })} /><span>{size}%</span></label>
          ))}
        </fieldset>
        <Switch label="Less motion" hint="Things fade instead of moving, and nothing shakes." on={isCalm()} onChange={(lessMotion) => set({ lessMotion })} />
        <Switch label="Quick tools" hint="Skips the toys and goes straight to the slip." on={settings.quickTools} onChange={(quickTools) => set({ quickTools })} />
        <div className="again"><button className="button plain" onClick={() => setAsking(true)}>Start again</button><small>Forgets the story and the field guide. Keeps your shifts.</small></div>
        <section className="credits" aria-labelledby="credits">
          <h2 id="credits">Credits</h2>
          <p>There are no picture files and no sound files. Your browser draws and plays all of it, and nothing about you leaves it.</p>
          <p>Set in <a href={licence('besley')}>Besley</a>, <a href={licence('atkinson-hyperlegible-next')}>Atkinson Hyperlegible Next</a> and <a href={licence('atkinson-hyperlegible-mono')}>Atkinson Hyperlegible Mono</a>, under the SIL Open Font License.</p>
        </section>
      </div>
      {asking && (
        <Question
          text="Forget the story, the geese and the field guide, and start again on Monday?" yes="Start again" no="Keep going" onNo={() => setAsking(false)}
          onYes={() => { closeAll(); startAgain(); go(''); }}
        />
      )}
    </Page>
  );
}
