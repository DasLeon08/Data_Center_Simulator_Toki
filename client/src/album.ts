// The photo album. It lies in the browser's database (pictures would fill the place saves need) and stays on this
// device. Where there is no database, the photos last until the page is closed.
export interface Photo { id: number; at: number; /** The picture as it was painted, not enlarged. */ url: string; title: string }
export const ALBUM_MAX = 30;
let kept: Photo[] | null = null;

const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('dcs-album', 1); r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
async function use<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await open();
    try { return await new Promise<T>((ok, no) => { const tx = db.transaction('photos', mode), r = f(tx.objectStore('photos')); tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); }
  } catch { return null; }
}
const fine = (p: Photo) => !!p && Number.isFinite(p.id) && typeof p.url === 'string' && p.url.startsWith('data:image/png;base64,') && typeof p.title === 'string';

/** All photos, the newest first. */
export async function album(): Promise<Photo[]> {
  if (!kept) kept = ((await use('readonly', (s) => s.getAll() as IDBRequest<Photo[]>)) ?? []).filter(fine).sort((a, b) => b.id - a.id);
  return kept;
}
export async function keepPhoto(url: string, title: string): Promise<Photo> {
  const l = await album(), at = Date.now(), p: Photo = { id: Math.max(at, (l[0]?.id ?? 0) + 1), at, url, title };
  l.unshift(p); await use('readwrite', (s) => s.put(p));
  for (const old of l.splice(ALBUM_MAX)) await use('readwrite', (s) => s.delete(old.id));
  return p;
}
export async function dropPhoto(id: number) { const l = await album(), i = l.findIndex((p) => p.id === id); if (i >= 0) l.splice(i, 1); await use('readwrite', (s) => s.delete(id)); }
