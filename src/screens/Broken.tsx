import { Component, type ReactNode } from 'react';
import { dropGames, startAgain } from '../save';

/** If something in the game breaks, or a saved game can't be read, there's still a way back in. */
export class Broken extends Component<{ readonly children: ReactNode }, { readonly broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="page wall-tiles">
        <h1>That wasn’t you</h1>
        <div className="sheet">
          <p>The game broke. Try again first, because your progress is still saved. If it breaks again, start again.</p>
          <div className="answers">
            <button className="button" onClick={() => location.reload()}>Try again</button>
            <button className="button plain" onClick={() => { dropGames(); startAgain(); location.replace(import.meta.env.BASE_URL); }}>Start again</button>
          </div>
        </div>
      </main>
    );
  }
}
