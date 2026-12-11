export const lap = 600,
  finish = 3 * lap;
export const colors = [
  "#fed960",
  "#62ead7",
  "#f887ab",
  "#9fa7ff",
  "#ff9861",
  "#71afe8",
  "#b5e775",
  "#de95ed",
  "#f2c49f",
  "#f5f3e4",
];
export const itemNames = { turbo: "涡轮", shield: "护盾", pulse: "脉冲" };
export type Item = keyof typeof itemNames;
export interface Car {
  x: number;
  distance: number;
  speed: number;
  boost: number;
  shield: number;
  slow: number;
  itemsUsed: number;
  finished: number | null;
}
export interface RaceView {
  tick: number;
  cars: Car[];
  order: number[];
  item: Item | null;
}
export function bend(m: number) {
  return Math.sin(m / 62) * 0.68 + Math.sin(m / 24) * 0.32;
}
