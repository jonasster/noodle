/**
 * Reads a localStorage value, first moving it over from an older key if only that one exists.
 * Used for keys that were renamed, so people keep what they saved before.
 */
export function readRenamedKey(key: string, legacyKey: string): string | null {
  const current = localStorage.getItem(key);
  if (current !== null) return current;

  const legacy = localStorage.getItem(legacyKey);
  if (legacy === null) return null;

  localStorage.setItem(key, legacy);
  localStorage.removeItem(legacyKey);
  return legacy;
}
