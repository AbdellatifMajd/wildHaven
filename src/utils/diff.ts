const isEqual = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isEqual(item, b[index]));
  }
  return Object.is(a, b);
};

/**
 * Returns only the keys whose value changed, so that PATCH requests send the
 * fields the user actually edited.
 */
export function changedFields<T extends Record<string, unknown>>(initial: T, current: T): Partial<T> {
  const changes: Partial<T> = {};
  for (const key of Object.keys(current) as (keyof T)[]) {
    if (!isEqual(initial[key], current[key])) changes[key] = current[key];
  }
  return changes;
}

export const hasChanges = (changes: object) => Object.keys(changes).length > 0;
