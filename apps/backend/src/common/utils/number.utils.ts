/** Rounds to two decimal places (ratings and averages). */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Mean of the values rounded to two decimals, or 0 for an empty list. */
export function average2(values: number[]): number {
  if (values.length === 0) return 0;
  return round2(values.reduce((sum, value) => sum + value, 0) / values.length);
}
