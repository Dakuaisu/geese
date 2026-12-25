// Who does what next, and for how long. One timer for each goose, so nothing it starts is cut short by something it did before.

/** Somewhere only one goose fits. */
export const posts = ['clock', 'tub', 'phone', 'tray', 'report'] as const;
export type Post = (typeof posts)[number];
export type Doing = 'stare' | 'peck' | 'honk' | 'carry' | 'headset' | 'nap' | 'door' | Post;

/** Geese never cover words for more than three seconds. The clock and the tray have none nearby, and the one on the report keeps moving. */
export const LASTS_MS: Readonly<Record<Doing, number>> = {
  stare: 3500, peck: 3000, honk: 600, carry: 6000, headset: 5000, nap: 5500, door: 9000, clock: 5000, tray: 6000, report: 4600, tub: 2800, phone: 2800,
};
/** How long a new goose takes to walk in. */
export const ARRIVES_MS = 2400;
const REST_MS = 1500;
const pause = () => 6000 + Math.random() * 9000;

type Flock = {
  /** Nothing, if this goose is busy or nobody's looking. */
  readonly idea: (id: number) => Doing | undefined;
  readonly begin: (id: number, doing: Doing) => void;
  readonly end: (id: number) => void;
};

/** Every goose picks something new every 6 to 15 seconds. Returns a way to stop them all. */
export function roam(ids: readonly number[], { idea, begin, end }: Flock): () => void {
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const later = (id: number, ms: number, job: () => void) => { timers.set(id, setTimeout(job, ms)); };
  const decide = (id: number) => {
    const wait = pause();
    const doing = idea(id);
    if (!doing) {
      later(id, wait, () => decide(id));
      return;
    }
    begin(id, doing);
    later(id, LASTS_MS[doing], () => {
      end(id);
      later(id, Math.max(REST_MS, wait - LASTS_MS[doing]), () => decide(id));
    });
  };
  for (const id of ids) later(id, ARRIVES_MS + pause() * Math.random(), () => decide(id));
  return () => { for (const timer of timers.values()) clearTimeout(timer); };
}
