import type { Kind } from '../engine/content';

export type Pose = 'side' | 'honk' | 'stare' | 'peck' | 'asleep';
type Props = {
  readonly kind: Kind | null;
  readonly pose?: Pose | undefined;
  readonly legs?: boolean;
  readonly lanyard?: boolean;
  readonly paper?: boolean;
  /** Wearing Brenda's headset instead of its own hat. */
  readonly headset?: boolean;
};

const HEADS: Readonly<Record<Pose, string>> = { side: 'goose-head', honk: 'goose-honk', stare: 'goose-stare', peck: 'goose-head', asleep: 'goose-asleep' };
const ON_THE_BODY: readonly (Kind | null)[] = ['quality', 'place'];
/** These need a second drawing when the goose looks straight at you. */
const HAS_FRONT: readonly (Kind | null)[] = ['people', 'boast', 'money', 'source'];

/** A goose as SVG shapes, in a 230 x 250 frame. Put it inside an <svg>. */
export function GooseShapes({ kind, pose = 'side', legs = true, lanyard = false, paper = false, headset = false }: Props) {
  const onHead = headset ? 'people' : ON_THE_BODY.includes(kind) ? null : kind;
  const front = pose === 'stare' && HAS_FRONT.includes(onHead) ? '-front' : '';
  return (
    <>
      {legs && <use className="goose-legs" href="#goose-legs" />}
      <use href="#goose-body" />
      {kind && ON_THE_BODY.includes(kind) && <use href={`#hat-${kind}`} />}
      <g className="goose-neck">
        <use href={`#${HEADS[pose]}`} />
        {onHead && pose !== 'asleep' && (
          <g transform={pose === 'honk' ? 'translate(-16 10)' : undefined}><use href={`#hat-${onHead}${front}`} /></g>
        )}
        {paper && (
          <g transform="rotate(-7 20 60)"><rect x="-26" y="46" width="62" height="78" fill="#fff" /><path stroke="#9fb4b3" strokeWidth="4" d="M-16 62h42M-16 74h42M-16 86h28" /></g>
        )}
        {lanyard && <use className="lanyard" href="#lanyard" />}
      </g>
    </>
  );
}

export function GooseArt({ className, onTap, ...goose }: Props & { readonly className?: string; readonly onTap?: () => void }) {
  return (
    <svg className={`art goose ${className ?? ''}`} data-pose={goose.pose ?? 'side'} viewBox="0 0 230 250" aria-hidden="true" onPointerDown={onTap}>
      <GooseShapes {...goose} />
    </svg>
  );
}
