const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export const dayName = (day: number) => names[(day - 1) % names.length] ?? 'Monday';
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const geese = (n: number) => (n === 0 ? 'No geese' : count(n, 'goose', 'geese'));
