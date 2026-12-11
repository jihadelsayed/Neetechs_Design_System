/**
 * A named-callback registry owned by one navigation engine. Navigation
 * configuration refers to actions and conditions by name only; the
 * callbacks are registered by application code. Configuration can never
 * supply executable code.
 */
export interface NtNavRegistry<T> {
  register(name: string, value: T): () => void;
  unregister(name: string): boolean;
  get(name: string): T | undefined;
  has(name: string): boolean;
  readonly entries: ReadonlyMap<string, T>;
}

const NAME = /^[A-Za-z][\w.:-]{0,63}$/;

export function ntCreateNavRegistry<T>(kind: string, initial: Readonly<Record<string, T>> = {}): NtNavRegistry<T> {
  const map = new Map<string, T>();
  const register = (name: string, value: T): (() => void) => {
    if (!NAME.test(name)) throw new TypeError(`Invalid ${kind} name "${name}".`);
    if (typeof value !== 'function') throw new TypeError(`The ${kind} "${name}" must be a function.`);
    map.set(name, value);
    return () => {
      if (map.get(name) === value) map.delete(name);
    };
  };
  for (const [name, value] of Object.entries(initial)) register(name, value);
  return {
    register,
    unregister: (name) => map.delete(name),
    get: (name) => map.get(name),
    has: (name) => map.has(name),
    entries: map,
  };
}
