/** Words appear two letters at a time, as they're said. */
export const TICK_MS = 34;
export const LETTERS_PER_TICK = 2;
export const sayingMs = (text: string) => Math.ceil(text.length / LETTERS_PER_TICK) * TICK_MS;
