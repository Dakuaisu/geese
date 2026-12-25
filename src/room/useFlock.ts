// What each goose is doing. Nobody plans anything: they pick something new every so often, and roam.ts keeps the time.
import { useEffect, useRef, useState } from 'react';
import { assertNever, type Goose } from '../engine';
import type { Kind } from '../engine/content';
import { playSound } from '../sound/player';
import type { Pose } from './GooseArt';
import { ARRIVES_MS, posts, roam, type Doing, type Post } from './roam';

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
  /** The posts that are on screen. A goose at any other one would be nowhere, so it goes back on the floor. */
  readonly drawn: Readonly<Partial<Record<Post, boolean>>>;
  /** The ones a goose can take now. */
  readonly free: Readonly<Partial<Record<Post, boolean>>>;
  readonly friday: boolean;
};
type Watch = Place & {
  readonly geese: readonly Goose[];
  /** Geese that are sitting on a tool or in the chair, so they're busy. */
  readonly seated: ReadonlySet<number>;
  /** Busy arriving or honking, so it stays on the floor instead of wandering off. */
  readonly hold?: number | null;
  readonly calm: boolean;
};

const LEAVES_MS = 2200;
const HONKS_MS = 500;
/** Geese that honk to themselves do it quietly. */
const FAR_AWAY = 0.3;
const SPEED_MS_PER_PERCENT = 55;
const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

const settle = (bird: Bird): Bird => ({ ...bird, pose: 'side', post: null, paper: false, headset: false });
const walk = (bird: Bird, x: number): Bird => ({ ...bird, x, flip: x > bird.x, ms: Math.max(600, Math.abs(x - bird.x) * SPEED_MS_PER_PERCENT) });

export function useFlock(watch: Watch): { readonly birds: readonly Bird[]; at(post: Post): Bird | undefined; honkBack(id: number): void } {
  const { geese, calm, spots, door } = watch;
  const latest = useRef(watch);
  latest.current = watch;
  /** Geese that were here all along look at the middle of the room. New ones look where they're going. */
  const arrive = (goose: Goose, taken: readonly number[], from?: number): Bird => {
    const home = spots.find((spot) => !taken.includes(spot)) ?? pick(spots) ?? 10;
    return { ...goose, home, x: from ?? home, flip: home < latest.current.middle && from === undefined, ms: 0, pose: 'side', post: null, paper: false, headset: false, going: false };
  };
  const [birds, setBirds] = useState<readonly Bird[]>(() => {
    const first: Bird[] = [];
    for (const goose of geese) first.push(arrive(goose, first.map((bird) => bird.home)));
    return first;
  });
  const birdsNow = useRef(birds);
  birdsNow.current = birds;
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
    const begin = (id: number, doing: Doing) => {
      switch (doing) {
        case 'stare': case 'peck': change(id, (bird) => ({ ...bird, pose: doing })); break;
        case 'nap': change(id, (bird) => ({ ...bird, pose: 'asleep' })); break;
        case 'headset': change(id, (bird) => ({ ...bird, headset: true })); break;
        case 'honk':
          change(id, (bird) => ({ ...bird, pose: 'honk', flip: bird.x < latest.current.middle }));
          playSound('honk', FAR_AWAY);
          break;
        case 'carry': {
          const to = pick(latest.current.spots) ?? 10;
          change(id, (bird) => ({ ...walk(bird, to), paper: true }));
          break;
        }
        case 'door': change(id, (bird) => walk(bird, latest.current.door)); break;
        case 'clock': case 'tub': case 'phone': case 'tray': case 'report':
          // Only one fits, and another goose may have got there first.
          setBirds((all) => (all.some((bird) => bird.post === doing) ? all : all.map((bird) => (bird.id === id ? { ...bird, post: doing, pose: doing === 'tray' ? 'asleep' : 'side' } : bird))));
          break;
        default: assertNever(doing);
      }
    };
    const stop = roam(ids ? ids.split(',').map(Number) : [], {
      idea(id) {
        const { drawn, free, friday, seated, hold } = latest.current;
        const bird = birdsNow.current.find((one) => one.id === id);
        if (!bird || bird.going || seated.has(id) || id === hold || document.hidden) return undefined;
        const open = posts.filter((post) => drawn[post] && free[post] && !birdsNow.current.some((other) => other.post === post));
        return pick<Doing>(['stare', 'peck', 'honk', 'carry', 'headset', ...(drawn.tray ? [] : (['nap'] as const)), ...open, ...(friday ? (['door', 'door'] as const) : [])]);
      },
      begin,
      end: (id) => change(id, (bird) => walk(settle(bird), bird.home)),
    });
    return () => {
      stop();
      setBirds((all) => all.map((bird) => (bird.going ? bird : settle(bird))));
    };
  }, [ids, calm]);

  const honks = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = honks.current;
    return () => { for (const timer of timers.values()) clearTimeout(timer); };
  }, []);

  const here = birds.map((bird) => (bird.post && !watch.drawn[bird.post] ? { ...bird, post: null } : bird));
  return {
    birds: here,
    at: (post) => here.find((bird) => bird.post === post && !watch.seated.has(bird.id)),
    honkBack(id) {
      playSound('honk');
      clearTimeout(honks.current.get(id));
      change(id, (bird) => ({ ...bird, pose: 'honk' }));
      honks.current.set(id, setTimeout(() => change(id, (bird) => ({ ...bird, pose: 'side' })), HONKS_MS));
    },
  };
}
