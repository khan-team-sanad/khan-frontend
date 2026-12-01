/**
 * Copies server field errors (ApiError.fields) onto react-hook-form fields.
 * Returns true when at least one field error was applied.
 *
 * @param {{ fields?: Record<string, string> | null } | null | undefined} error
 * @param {(name: string, error: { type: string, message: string }) => void} setError
 * @param {readonly string[]} fieldNames fields that exist in the form
 */
export function applyServerFieldErrors(error, setError, fieldNames) {
  if (!error?.fields) return false;
  let applied = false;
  for (const [name, message] of Object.entries(error.fields)) {
    if (fieldNames.includes(name) && message) {
      setError(name, { type: 'server', message });
      applied = true;
    }
  }
  return applied;
}
