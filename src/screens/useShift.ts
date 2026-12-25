import { useEffect, useState } from 'react';
import { shiftOn } from '../play/shift';

/** Today's shift number. The date is read when a screen opens and when the player comes back to it, never in the middle of anything. */
export function useShift() {
  const [shift, setShift] = useState(() => shiftOn(new Date()));
  useEffect(() => {
    const back = () => { if (!document.hidden) setShift(shiftOn(new Date())); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);
  return [shift, setShift] as const;
}
