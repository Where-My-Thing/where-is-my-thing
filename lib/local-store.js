/* Keeps everything in this browser (IndexedDB) when the page is not running inside Claude.
   It offers the same small interface the page uses there: db, assets, user and downloads. */
(() => {
  if (window.claude && window.claude.use) return;
  const photos = (window.localPhotos = new Map()); // photo id -> address that an <img> can show
  const done = r =>
    new Promise((ok, no) => {
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const fail = e => Promise.reject({ code: e && e.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unavailable', message: String(e) });
  const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  const ready = new Promise((ok, no) => {
    const r = indexedDB.open('where-is-my-thing', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('docs');
      r.result.createObjectStore('photos');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }).then(async idb => {
    const store = idb.transaction('photos').objectStore('photos');
    const [ids, blobs] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
    ids.forEach((id, n) => photos.set(id, URL.createObjectURL(blobs[n])));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return idb;
  });
  const write = async (name, action) => {
    const tx = (await ready).transaction(name, 'readwrite');
    action(tx.objectStore(name));
    await new Promise((ok, no) => {
      tx.oncomplete = ok;
      tx.onabort = tx.onerror = () => no(tx.error);
    });
  };

  const listeners = []; // [collection, callback]
  const other = 'BroadcastChannel' in window ? new BroadcastChannel('where-is-my-thing') : null; // a second open tab
  const read = async c => {
    const s = (await ready).transaction('docs').objectStore('docs'),
      range = IDBKeyRange.bound(c + '/', c + '/\uffff');
    const [keys, values] = await Promise.all([done(s.getAllKeys(range)), done(s.getAll(range))]);
    return {
      docs: keys.map((k, n) => ({ id: k.slice(c.length + 1), exists: true, data: () => values[n] })),
      metadata: { fromCache: false },
    };
  };
  const tell = async c => {
    const l = listeners.filter(x => x[0] === c);
    if (l.length) {
      const snap = await read(c);
      l.forEach(x => x[1](snap));
    }
  };
  if (other) other.onmessage = e => tell(e.data);
  const queued = new Set();
  const changed = path => {
    const c = path.split('/')[0];
    if (queued.has(c)) return;
    queued.add(c);
    setTimeout(() => {
      queued.delete(c);
      tell(c);
      if (other) other.postMessage(c);
    }, 60);
  };

  const parts = {
    db: {
      doc: path => ({
        set: data => write('docs', s => s.put(data, path)).then(() => changed(path), fail),
        delete: () => write('docs', s => s.delete(path)).then(() => changed(path), fail),
      }),
      collection: c => ({
        onSnapshot: (next, error) => {
          listeners.push([c, next]);
          read(c).then(next, e => error && error({ code: 'unavailable', message: String(e) }));
        },
      }),
    },
    assets: {
      upload: async blob => {
        const id = uid();
        try {
          await write('photos', s => s.put(blob, id));
        } catch (e) {
          throw { code: 'quota_or_state', message: String(e) };
        }
        photos.set(id, URL.createObjectURL(blob));
        return { id };
      },
      delete: async id => {
        await write('photos', s => s.delete(id));
        photos.delete(id);
        return { deleted: true };
      },
    },
    user: { isOwner: async () => true, can: async () => true },
    downloads: {
      save: async ({ filename, data }) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(data);
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      },
    },
  };
  window.claude = {
    use: async name => {
      if (!parts[name]) return null;
      try {
        await ready;
        return parts[name];
      } catch (e) {
        return null;
      }
    },
  };
})();
