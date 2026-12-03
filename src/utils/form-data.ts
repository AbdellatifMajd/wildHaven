type FieldValue = string | number | boolean | Date | null | undefined;
type FileValue = File | readonly File[] | null | undefined;

/**
 * Builds a multipart body without setting Content-Type manually (the browser
 * adds the boundary). Empty optional fields are skipped so that the backend
 * applies its own defaults; numbers and booleans are sent as strings
 * (`priceFrom` is coerced, `published` uses `z.stringbool()`). Files keep their
 * order and repeat the same key (read with `form.getAll(key)`).
 */
export function toFormData(fields: Record<string, FieldValue>, files: Record<string, FileValue> = {}) {
  const form = new FormData();

  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === "") continue;
    form.append(key, value instanceof Date ? value.toISOString() : String(value));
  }

  for (const [key, value] of Object.entries(files)) {
    if (!value) continue;
    const list = Array.isArray(value) ? value : [value as File];
    for (const file of list) form.append(key, file);
  }

  return form;
}
