// The ONE data-access interface. UI and engine only ever import `repo` from here.
// Phase 2: set BACKEND = 'firebase' and add FirebaseAdapter (same methods as LocalAdapter).
import { LocalAdapter } from './localAdapter.js';
import { seedLocal } from './seed.js';

export const CONFIG = { BACKEND: 'local' }; // 'local' | 'firebase'

let adapter;
if (CONFIG.BACKEND === 'local') adapter = new LocalAdapter();
else throw new Error('FirebaseAdapter is added in Phase 2.');

export { randomPassportId } from './localAdapter.js';
export const repo = adapter;
export const ready = adapter.init(seedLocal);
export const isDev = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) || new URLSearchParams(location.search).has('dev');

/** Shared loader for emission factor data (static defaults + admin-added versions in the repo). */
export async function loadFactorSets() {
  await ready;
  const list = await repo.factors.list();
  const def = (await repo.factors.getDefaultId()) || (list[0] && list[0].id);
  return { list, defaultId: def, get: (id) => list.find((f) => f.id === id) || list.find((f) => f.id === def) };
}
export async function loadAssumptions() {
  const stored = localStorage.getItem('cl_assumptions');
  if (stored) return JSON.parse(stored);
  return (await fetch(new URL('./assumptions.json', import.meta.url))).json();
}
export const saveAssumptions = (a) => localStorage.setItem('cl_assumptions', JSON.stringify(a));
