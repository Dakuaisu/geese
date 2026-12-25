// A friend's report, packed into a link. Links come from anywhere, so everything is checked on the way in.
import { VERSION, claims, dealFriend, workerIds, workers, type FriendDeal, type WorkerId } from './content';

export const NAME_LENGTH = 16;
const CODE_LENGTH = 600;

export type FriendReport = FriendDeal & { readonly name: string };

/** Susan never lies, so nobody can write a report as her. */
export const liars: readonly WorkerId[] = workerIds.filter((id) => workers[id].lies > 0);
const isLiar = (value: unknown): value is WorkerId => liars.some((id) => id === value);
const isClaimId = (value: unknown): value is string => claims.some((claim) => claim.id === value);
const isSeed = (value: unknown): value is string | number =>
  (typeof value === 'string' && value.length > 0 && value.length <= 64) || Number.isFinite(value);

const nameLength = (name: string) => [...name].length;

/** What a claim says when it's the only one, which is how it's picked. */
export const sayAlone = (worker: WorkerId, id: string, seed: string) => dealFriend({ worker, claimIds: [id], lie: id, seed }).claims[0]?.say ?? '';

const TRIES = 20_000;
/** The numbers in a claim depend on the claims before it, so three together can say something else. This finds a seed that keeps the words they were picked for. */
export function seedFor(worker: WorkerId, claimIds: readonly string[], seed: string): string {
  const picked = claimIds.map((id) => sayAlone(worker, id, seed));
  for (let i = 0; i < TRIES; i++) {
    const next = `${seed}.${i}`;
    if (dealFriend({ worker, claimIds, lie: '', seed: next }).claims.every(({ say }, at) => say === picked[at])) return next;
  }
  return seed;
}

export function writeLink({ worker, claimIds, lie, seed, name }: FriendReport): string {
  const bytes = new TextEncoder().encode(JSON.stringify([VERSION, worker, claimIds, lie, seed, name]));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function decode(code: string): unknown {
  try {
    const bytes = Uint8Array.from(atob(code.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch (error) {
    // Not base64, not UTF-8 or not JSON. All of them mean a broken link.
    if (error instanceof DOMException || error instanceof TypeError || error instanceof SyntaxError) return null;
    throw error;
  }
}

/** Null if anything at all is wrong with it. */
export function readLink(code: string): FriendReport | null {
  if (code.length > CODE_LENGTH) return null;
  const parts = decode(code);
  if (!Array.isArray(parts) || parts.length !== 6) return null;
  const [version, worker, claimIds, lie, seed, name]: readonly unknown[] = parts;
  if (version !== VERSION || !isLiar(worker) || !isSeed(seed)) return null;
  if (!Array.isArray(claimIds) || claimIds.length !== 3 || new Set(claimIds).size !== 3 || !claimIds.every(isClaimId)) return null;
  if (!isClaimId(lie) || !claimIds.includes(lie)) return null;
  if (typeof name !== 'string' || nameLength(name) > NAME_LENGTH) return null;
  return { worker, claimIds, lie, seed, name };
}
