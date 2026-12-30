/** Puts values in a text of the dictionaries: "Stop {number}: {name}". Client components receive plain strings only. */
export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
