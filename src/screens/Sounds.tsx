import { useSave } from '../save';
import { playSound } from '../sound/player';
import { recipes, soundIds } from '../sound/recipes';
import { Page } from './Page';

/** Not linked anywhere. For listening to every sound and saying which ones are wrong. */
export function Sounds() {
  const { sound, volume } = useSave().settings;
  return (
    <Page title="Every sound" className="sounds">
      <div className="sheet">
        <p>Press one to hear it. The pitch changes a little each time. The numbers are in <code>src/sound/recipes.ts</code>.</p>
        {(!sound || volume === 0) && <p className="closing-note">Sound is off in Settings.</p>}
        <ul>
          {soundIds.map((id) => <li key={id}><button onClick={() => playSound(id)}><svg viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M5 3l12 7-12 7Z" /></svg><b>{recipes[id].name}</b><code>{id}</code></button></li>)}
        </ul>
      </div>
    </Page>
  );
}
