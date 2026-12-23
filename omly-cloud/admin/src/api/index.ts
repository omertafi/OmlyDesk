/* Single entry point for the admin API. Picks the transport once,
   based on VITE_USE_MOCKS, so screens just `import { api }`. */
import { config } from '@/lib/config';
import type { AdminApi } from './contract';
import { httpApi } from './http';
import { mockApi } from './mock';

export const api: AdminApi = config.useMocks ? mockApi : httpApi;

export * from './types';
export type { AdminApi } from './contract';
