/** What only one file needs to remember about a Warden, a tower or a monster. It does not go into world.ts: `const mem = memory(() => ({ n: 0 }))`, then `mem(x).n`. Lost with the host; what must survive a change of host is a field in types.ts. */
export function memory<T>(make: () => T): (o: object) => T {
  const m = new WeakMap<object, T>(); return (o) => { let v = m.get(o); if (v === undefined) m.set(o, (v = make())); return v; };
}
