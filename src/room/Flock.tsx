import { useEffect, useRef, type TransitionEvent } from 'react';
import type { Kind } from '../engine/content';
import { playSound } from '../sound/player';
import { cssVars } from '../ui/Art';
import { isCalm } from '../ui/layout';
import type { Bird } from './useFlock';
import { GooseArt, type Pose } from './GooseArt';

type Props = {
  readonly birds: readonly Bird[];
  /** Busy sitting on something, so not on the floor. */
  readonly seated: ReadonlySet<number>;
  readonly lanyard: number | null;
  readonly staring: boolean;
  /** The newest goose has something to say. */
  readonly speaker: { readonly id: number; readonly says: string; readonly pose: Pose } | null;
  readonly onTap: (id: number) => void;
};

/** Waddles for exactly as long as the walk. Turning round and fading are transitions too, and those are over much sooner. */
const waddle = ({ currentTarget }: TransitionEvent<HTMLElement>) => {
  currentTarget.toggleAttribute('data-walking', currentTarget.getAnimations().some((animation) => animation instanceof CSSTransition && animation.transitionProperty === 'transform'));
};
const waddles = { onTransitionRun: waddle, onTransitionEnd: waddle, onTransitionCancel: waddle } as const;

/** The geese on the floor. The ones on the clock, in the bath and so on are drawn where they are. */
export function Flock({ birds, seated, lanyard, staring, speaker, onTap }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const animation of ref.current?.getAnimations({ subtree: true }) ?? []) {
      if (staring) animation.pause();
      else animation.play();
    }
  }, [staring]);

  const floor = birds.filter((bird) => !seated.has(bird.id) && !bird.post);
  const speaking = speaker && floor.find((bird) => bird.id === speaker.id);
  return (
    <>
    <div className="flock" ref={ref} style={cssVars({ '--count': floor.length })}>
      {floor.map((bird, i) => (
          <div
            key={bird.id} className="bird" data-going={bird.going || undefined} style={{ ...cssVars({ '--x': bird.x, '--ms': `${bird.ms}ms` }), zIndex: i % 2 }}
            onPointerDown={() => onTap(bird.id)} {...waddles}
          >
            <div className="turn" data-flip={bird.flip || undefined}>
              <GooseArt kind={bird.kind} pose={staring ? 'stare' : speaker?.id === bird.id ? speaker.pose : bird.pose} paper={bird.paper} headset={bird.headset} lanyard={lanyard === bird.id} />
            </div>
          </div>
      ))}
    </div>
    {speaking && <p className="honk-text" data-right={speaking.x > 50 || undefined} style={cssVars({ '--x': speaking.x })}>{speaker.says}</p>}
    </>
  );
}

/** Caught. It looks at the player from behind the chair, then leaves by the door. */
export function CaughtGoose({ kind, leaving, onTheLeft }: { readonly kind: Kind; readonly leaving: boolean; readonly onTheLeft: boolean }) {
  return (
    <div className="caught-goose" data-leaving={leaving || undefined}>
      <div className="turn" data-flip={leaving || !onTheLeft || undefined}><GooseArt kind={kind} pose={leaving ? 'side' : 'stare'} /></div>
    </div>
  );
}

/** Not a goose, officially. It follows the pointer, slowly. With less motion it can't walk there, so it stays put like the geese. */
export function Gosling() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      const gosling = ref.current;
      const wall = gosling?.parentElement?.getBoundingClientRect();
      if (!gosling || !wall || isCalm()) return;
      const x = Math.min(96, Math.max(4, ((event.clientX - wall.left) / wall.width) * 100));
      const before = Number(gosling.style.getPropertyValue('--x'));
      if (Math.abs(x - before) < 3) return;
      gosling.dataset['flip'] = String(x > before);
      gosling.style.setProperty('--x', x.toFixed(1));
    };
    addEventListener('pointermove', follow);
    addEventListener('pointerdown', follow);
    return () => {
      removeEventListener('pointermove', follow);
      removeEventListener('pointerdown', follow);
    };
  }, []);
  return (
    <div
      className="gosling" ref={ref} data-flip="false" style={cssVars({ '--x': 60 })} onPointerDown={() => playSound('gosling')} {...waddles}
    >
      <div className="turn"><GooseArt kind={null} /></div>
    </div>
  );
}
