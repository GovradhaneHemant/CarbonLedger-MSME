// The ONE data-access interface. UI and engine only ever import `repo` from here.
// Phase 2: switch BACKEND to 'firebase' once js/firebase-config.js has real project values.
// Offline demo mode remains available with ?backend=local.
import { LocalAdapter } from './localAdapter.js?v=20261223';
import { FirebaseAdapter } from './firebaseAdapter.js?v=20261223d';
import { isFirebaseConfigured } from '../firebase-config.js?v=20261223d';

export const CONFIG = { BACKEND: isFirebaseConfigured() ? 'firebase' : 'local' }; // 'local' | 'firebase'

const isLocalHost = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const override = isLocalHost ? new URLSearchParams(location.search).get('backend') : null;
if (isLocalHost && (override === 'local' || override === 'firebase')) sessionStorage.setItem('cl_backend', override);
const activeBackend = isLocalHost
  ? (override === 'local' || override === 'firebase' ? override : (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('cl_backend')) || CONFIG.BACKEND)
  : CONFIG.BACKEND;

let adapter;
if (activeBackend === 'firebase') adapter = new FirebaseAdapter();
else adapter = new LocalAdapter();

export { randomPassportId } from './localAdapter.js?v=20261223';
export const repo = adapter;
export const ready = adapter.init(
  activeBackend === 'local'
    ? async (a) => (await import('./seed.js?v=20261223')).seedLocal(a)
    : undefined
);
export const isDev = () => activeBackend === 'local' && isLocalHost;

/** Shared loader for emission factor data (static defaults + admin-added versions in the repo). */
export async function loadFactorSets() {
  await ready;
  const list = await repo.factors.list();
  const def = (await repo.factors.getDefaultId()) || (list[0] && list[0].id);
  return { list, defaultId: def, get: (id) => list.find((f) => f.id === id) || list.find((f) => f.id === def) };
}
export async function loadAssumptions() {
  try {
    const stored = localStorage.getItem('cl_assumptions');
    if (stored) return JSON.parse(stored);
  } catch {}
  return (await fetch(new URL('./assumptions.json', import.meta.url))).json();
}
export const saveAssumptions = (a) => localStorage.setItem('cl_assumptions', JSON.stringify(a));
