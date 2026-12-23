/* Runtime configuration, read once from Vite env. No hardcoded secrets. */
const rawBase = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export const config = {
  /** Full API base including the versioned path, e.g. https://host/api/v1 */
  apiBase: `${rawBase}/api/v1`,
  /** When true, all requests are served from the in-memory mock layer. */
  useMocks: String(import.meta.env.VITE_USE_MOCKS).toLowerCase() === 'true',
} as const;
