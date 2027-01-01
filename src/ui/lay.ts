/** Lays the parts of a list that is kept in several files (words, icons) together to one. Two parts that bring the same key are a mistake, and in dev it is said at once. */
type Both<U> = (U extends unknown ? (x: U) => void : never) extends (x: infer I) => void ? I : never;
type Flat<T> = { [K in keyof T]: T[K] };
export function lay<P extends object[]>(what: string, ...parts: P): Flat<Both<P[number]>> {
  const out: Record<string, unknown> = {};
  for (const part of parts) for (const [k, v] of Object.entries(part)) { if (import.meta.env?.DEV && k in out) throw new Error(`[ui] ${what}: "${k}" stands in two files`); out[k] = v; }
  return out as Flat<Both<P[number]>>;
}
