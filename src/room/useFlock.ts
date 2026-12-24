// What each goose is doing. Nobody plans anything: every goose picks something new every 6 to 15 seconds.
import { useEffect, useRef, useState } from 'react';
import type { Goose } from '../engine';
import type { Kind } from '../engine/content';
import { playSound } from '../sound/player';
import type { Pose } from './GooseArt';

/** Somewhere only one goose fits. */
export type Post = 'clock' | 'tub' | 'phone' | 'tray' | 'report';
type Doing = 'stare' | 'peck' | 'honk' | 'carry' | 'headset' | 'nap' | 'door' | Post;

export type Bird = {
  readonly id: number;
  readonly kind: Kind;
  /** Percent of the wall, from the left. */
  readonly x: number;
  readonly home: number;
  readonly flip: boolean;
  /** How long the walk to `x` takes. */
  readonly ms: number;
  readonly pose: Pose;
  readonly post: Post | null;
  readonly paper: boolean;
  readonly headset: boolean;
  readonly going: boolean;
};

type Place = {
  /** The spots on the floor, percent from the left, best first. */
  readonly spots: readonly number[];
  readonly door: number;
  readonly middle: number;
  readonly posts: readonly Post[];
  readonly friday: boolean;
};
type Watch = Place & {
  readonly geese: readonly Goose[];
  /** Geese that are sitting on a tool or in the chair, so they're busy. */
  readonly seated: ReadonlySet<number>;
  readonly calm: boolean;
};

const ARRIVES_MS = 2400;
const LEAVES_MS = 2200;
/** Geese never cover words for more than three seconds. The clock and the tray have none nearby, and the one on the report keeps moving. */
const STAYS_MS: Readonly<Record<Post, number>> = { clock: 5000, tray: 6000, report: 4600, tub: 2800, phone: 2800 };
/** Geese that honk to themselves do it quietly. */
const FAR_AWAY = 0.3;
const SPEED_MS_PER_PERCENT = 55;
const pause = () => 6000 + Math.random() * 9000;
const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

const settle = (bird: Bird): Bird => ({ ...bird, pose: 'side', post: null, paper: false, headset: false });
const walk = (bird: Bird, x: number): Bird => ({ ...bird, x, flip: x > bird.x, ms: Math.max(600, Math.abs(x - bird.x) * SPEED_MS_PER_PERCENT) });

export function useFlock(watch: Watch): { readonly birds: readonly Bird[]; at(post: Post): Bird | undefined; honkBack(id: number): void } {
  const { geese, calm, spots, door } = watch;
  const latest = useRef(watch);
  latest.current = watch;
  const arrive = (goose: Goose, taken: readonly number[], x?: number): Bird => {
    const home = spots.find((spot) => !taken.includes(spot)) ?? pick(spots) ?? 10;
    return { ...goose, home, x: x ?? home, flip: home < latest.current.middle, ms: 0, pose: 'side', post: null, paper: false, headset: false, going: false };
  };
  const [birds, setBirds] = useState<readonly Bird[]>(() => {
    const first: Bird[] = [];
    for (const goose of geese) first.push(arrive(goose, first.map((bird) => bird.home)));
    return first;
  });
  const change = (id: number, next: (bird: Bird) => Bird) => setBirds((all) => all.map((bird) => (bird.id === id ? next(bird) : bird)));

  // Geese that came in start at the door, and geese that left walk back to it.
  const ids = geese.map((goose) => goose.id).join();
  useEffect(() => {
    const here = new Set(geese.map((goose) => goose.id));
    setBirds((all) => {
      const known = new Set(all.map((bird) => bird.id));
      const next = all.map((bird) => (here.has(bird.id) || bird.going ? bird : { ...walk(settle(bird), door), ms: LEAVES_MS, going: true }));
      for (const goose of geese) if (!known.has(goose.id)) next.push(arrive(goose, next.map((bird) => bird.home), door));
      return next;
    });
    // Two frames, so the browser has drawn them at the door before they set off.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        setBirds((all) => all.map((bird) => (bird.ms === 0 && bird.x === door && bird.home !== door ? { ...walk(bird, bird.home), ms: ARRIVES_MS } : bird)));
      });
    });
    const gone = setTimeout(() => setBirds((all) => all.filter((bird) => !bird.going)), ARRIVES_MS + 400);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      clearTimeout(gone);
    };
  }, [ids]); // Only when a goose comes or goes. Everything else is read when it's needed.

  // When the window changes shape the spots do too, so everyone finds a new one.
  const layout = spots.join();
  useEffect(() => {
    setBirds((all) => all.map((bird, i) => {
      const home = spots[i % spots.length] ?? 10;
      return { ...settle(bird), home, x: home, ms: 0, flip: home < latest.current.middle };
    }));
  }, [layout]);

  useEffect(() => {
    if (calm) return undefined;
    const timers = new Map<number, ReturnType<typeof setTimeout>[]>();
    const later = (id: number, ms: number, job: () => void) => timers.get(id)?.push(setTimeout(job, ms));

    const start = (id: number, doing: Doing) => {
      const back = (ms: number) => later(id, ms, () => change(id, (bird) => walk(settle(bird), bird.home)));
      switch (doing) {
        case 'stare': change(id, (bird) => ({ ...bird, pose: 'stare' })); back(3500); break;
        case 'peck': change(id, (bird) => ({ ...bird, pose: 'peck' })); back(3000); break;
        case 'nap': change(id, (bird) => ({ ...bird, pose: 'asleep' })); back(5500); break;
        case 'headset': change(id, (bird) => ({ ...bird, headset: true })); back(5000); break;
        case 'honk':
          change(id, (bird) => ({ ...bird, pose: 'honk', flip: bird.x < latest.current.middle }));
          playSound('honk', FAR_AWAY);
          back(600);
          break;
        case 'carry': {
          const to = pick(latest.current.spots) ?? 10;
          change(id, (bird) => ({ ...walk(bird, to), paper: true }));
          back(6000);
          break;
        }
        case 'door': change(id, (bird) => walk(bird, latest.current.door)); back(9000); break;
        case 'clock': case 'tub': case 'phone': case 'tray': case 'report':
          change(id, (bird) => ({ ...bird, post: doing, pose: doing === 'tray' ? 'asleep' : 'side' }));
          back(STAYS_MS[doing]);
          break;
      }
    };

    const decide = (id: number) => {
      const { posts, friday, seated } = latest.current;
      if (!seated.has(id) && !document.hidden) {
        setBirds((all) => {
          const free = posts.filter((post) => !all.some((bird) => bird.post === post));
          const ideas: readonly Doing[] = ['stare', 'peck', 'honk', 'carry', 'headset', ...(posts.includes('tray') ? [] : (['nap'] as const)), ...free, ...(friday ? (['door', 'door'] as const) : [])];
          const idea = pick(ideas);
          const bird = all.find((one) => one.id === id);
          if (idea && bird && !bird.going && !bird.post) queueMicrotask(() => start(id, idea));
          return all;
        });
      }
      later(id, pause(), () => decide(id));
    };

    for (const id of ids ? ids.split(',').map(Number) : []) {
      timers.set(id, []);
      later(id, ARRIVES_MS + pause() * Math.random(), () => decide(id));
    }
    return () => {
      for (const list of timers.values()) for (const timer of list) clearTimeout(timer);
      setBirds((all) => all.map((bird) => (bird.going ? bird : settle(bird))));
    };
  }, [ids, calm]);

  return {
    birds,
    at: (post) => birds.find((bird) => bird.post === post && !watch.seated.has(bird.id)),
    honkBack(id) {
      playSound('honk');
      change(id, (bird) => ({ ...bird, pose: 'honk' }));
      setTimeout(() => change(id, (bird) => ({ ...bird, pose: 'side' })), 500);
    },
  };
}
