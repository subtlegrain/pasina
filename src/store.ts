import { openDB, type IDBPDatabase } from 'idb';
import { emptyState, type State } from './core/model';
import { normalizeState } from './core/normalize';

const DB = 'pasina';
const STORE = 'kv';
const KEY = 'state';

let dbp: Promise<IDBPDatabase> | null = null;
let memory: State | null = null;
export let persistent = true;

function db(): Promise<IDBPDatabase> {
  if (!dbp) {
    dbp = openDB(DB, 1, {
      upgrade(d) {
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      },
    });
  }
  return dbp;
}

export async function loadState(): Promise<State> {
  try {
    const raw = await (await db()).get(STORE, KEY);
    return raw ? normalizeState(raw) : emptyState();
  } catch {
    persistent = false;
    return memory ?? emptyState();
  }
}

export async function saveState(s: State): Promise<boolean> {
  memory = s;
  if (!persistent) return false;
  try {
    await (await db()).put(STORE, s, KEY);
    return true;
  } catch {
    persistent = false;
    return false;
  }
}
