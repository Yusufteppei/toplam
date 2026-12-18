import type {
  EncounterPayload,
  FacilityOverview,
  QueueItem,
  SyncResponse,
} from '../types';
import { ApiError, postSync } from './api';

const DB_NAME = 'toplam-facility-offline';
const DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const SNAPSHOT_STORE = 'snapshots';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in window)) {
    return Promise.reject(new Error('This browser does not support offline storage.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        const store = db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
        store.createIndex('facilityId', 'facilityId', { unique: false });
      }
      if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
        db.createObjectStore(SNAPSHOT_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createQueueItem(
  facilityId: string,
  source: QueueItem['source'],
  label: string,
  payload: EncounterPayload,
): QueueItem {
  return {
    id: makeId('sub'),
    facilityId,
    createdAt: new Date().toISOString(),
    source,
    label,
    payload,
    status: 'pending',
    attempts: 0,
  };
}

export async function enqueueItems(items: QueueItem[]): Promise<void> {
  if (!items.length) return;
  const db = await openDatabase();
  const transaction = db.transaction(QUEUE_STORE, 'readwrite');
  const store = transaction.objectStore(QUEUE_STORE);
  for (const item of items) {
    store.put(item);
  }
  await transactionDone(transaction);
}

export async function listQueue(facilityId?: string): Promise<QueueItem[]> {
  const db = await openDatabase();
  const transaction = db.transaction(QUEUE_STORE, 'readonly');
  const store = transaction.objectStore(QUEUE_STORE);
  const all = await requestToPromise(store.getAll() as IDBRequest<QueueItem[]>);
  return all
    .filter((item) => !facilityId || item.facilityId === facilityId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateQueueItem(item: QueueItem): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(QUEUE_STORE, 'readwrite');
  transaction.objectStore(QUEUE_STORE).put(item);
  await transactionDone(transaction);
}

export async function deleteQueueItems(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await openDatabase();
  const transaction = db.transaction(QUEUE_STORE, 'readwrite');
  const store = transaction.objectStore(QUEUE_STORE);
  ids.forEach((id) => store.delete(id));
  await transactionDone(transaction);
}

export async function retryQueueItem(id: string): Promise<void> {
  const items = await listQueue();
  const item = items.find((entry) => entry.id === id);
  if (!item) return;
  await updateQueueItem({ ...item, status: 'pending', lastError: undefined });
}

export async function flushQueue(
  facilityId: string,
  batch?: {
    source: string;
    fileLabel: string;
    totalRows: number;
    mappedRows?: number;
  },
): Promise<{
  response?: SyncResponse;
  accepted: number;
  rejected: number;
  pending: number;
  skippedOffline: boolean;
}> {
  if (!navigator.onLine) {
    const queue = await listQueue(facilityId);
    return {
      accepted: 0,
      rejected: 0,
      pending: queue.filter((item) => item.status === 'pending').length,
      skippedOffline: true,
    };
  }

  const allItems = await listQueue(facilityId);
  const items = allItems.filter((item) => item.status === 'pending');
  if (!items.length) {
    return { accepted: 0, rejected: 0, pending: 0, skippedOffline: false };
  }

  let response: SyncResponse;
  try {
    response = await postSync(
      facilityId,
      items.map((item) => ({ id: item.id, payload: item.payload })),
      batch,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 0) {
      return {
        accepted: 0,
        rejected: 0,
        pending: items.length,
        skippedOffline: true,
      };
    }
    throw error;
  }

  const byId = new Map(items.map((item) => [item.id, item]));
  const removeIds: string[] = [];
  const updates: QueueItem[] = [];
  for (const result of response.results) {
    const item = byId.get(result.id);
    if (!item) continue;
    if (result.ok) {
      removeIds.push(item.id);
    } else {
      updates.push({
        ...item,
        status: 'needs_attention',
        attempts: item.attempts + 1,
        lastError: result.error ?? 'The server rejected this record.',
      });
    }
  }
  for (const item of updates) await updateQueueItem(item);
  await deleteQueueItems(removeIds);

  const remaining = (await listQueue(facilityId)).filter(
    (item) => item.status === 'pending',
  ).length;
  return {
    response,
    accepted: response.accepted,
    rejected: response.rejected,
    pending: remaining,
    skippedOffline: false,
  };
}

export async function saveFacilitySnapshot(
  overview: FacilityOverview,
): Promise<void> {
  if (!('indexedDB' in window)) return;
  const db = await openDatabase();
  const transaction = db.transaction(SNAPSHOT_STORE, 'readwrite');
  const safeSnapshot: FacilityOverview = {
    ...overview,
    recentEncounters: [],
    recentImports: [],
  };
  transaction.objectStore(SNAPSHOT_STORE).put({
    key: overview.facility.id,
    savedAt: new Date().toISOString(),
    value: safeSnapshot,
  });
  await transactionDone(transaction);
}

export async function loadFacilitySnapshot(
  facilityId: string,
): Promise<{ savedAt: string; value: FacilityOverview } | null> {
  if (!('indexedDB' in window)) return null;
  const db = await openDatabase();
  const transaction = db.transaction(SNAPSHOT_STORE, 'readonly');
  const record = await requestToPromise(
    transaction.objectStore(SNAPSHOT_STORE).get(facilityId) as IDBRequest<
      { savedAt: string; value: FacilityOverview } | undefined
    >,
  );
  return record ?? null;
}
