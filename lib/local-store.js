/* Keeps everything in this browser (IndexedDB) when the page is not running inside Claude.
   It offers the same small interface the page uses there: db, assets, user and downloads.
   Every change also gets a time stamp, so that js/sync.js can merge two devices. */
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
    const r = indexedDB.open('where-is-my-thing', 2);
    r.onupgradeneeded = () => {
      // 'times' holds {t: last change, gone: true when deleted} for every document
      for (const name of ['docs', 'photos', 'times']) if (!r.result.objectStoreNames.contains(name)) r.result.createObjectStore(name);
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close(); // lets a newer version of the app open in another tab
      ok(r.result);
    };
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
    Array.isArray(name) ? action(tx) : action(tx.objectStore(name));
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
  const newPhotos = async () => {
    // photos that another tab has saved
    const s = (await ready).transaction('photos').objectStore('photos');
    for (const id of await done(s.getAllKeys())) if (!photos.has(id)) photos.set(id, URL.createObjectURL(await photoBlob(id)));
  };
  const photoBlob = async id => done((await ready).transaction('photos').objectStore('photos').get(id));
  if (other) other.onmessage = e => newPhotos().then(() => tell(e.data));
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

  /* one change with its time stamp, always later than the previous change to the same document */
  const save = (path, data) =>
    write(['docs', 'times'], tx => {
      const times = tx.objectStore('times'),
        old = times.get(path);
      old.onsuccess = () => {
        const t = Math.max(Date.now(), (old.result?.t || 0) + 1);
        data ? tx.objectStore('docs').put(data, path) : tx.objectStore('docs').delete(path);
        times.put(data ? { t } : { t, gone: true }, path);
      };
    }).then(() => {
      changed(path);
      window.localSync.onChange();
    }, fail);

  window.localSync = {
    onChange: () => {},
    photoBlob,
    addPhoto: async (id, blob) => {
      await write('photos', s => s.put(blob, id));
      photos.set(id, URL.createObjectURL(blob));
    },
    /* everything as {path: {t, data} or {t, gone}} */
    dump: async () => {
      const tx = (await ready).transaction(['docs', 'times']),
        d = tx.objectStore('docs'),
        m = tx.objectStore('times');
      const [dk, dv, mk, mv] = await Promise.all([done(d.getAllKeys()), done(d.getAll()), done(m.getAllKeys()), done(m.getAll())]);
      const out = {};
      mk.forEach((k, n) => {
        if (mv[n].gone) out[k] = mv[n];
      });
      const times = new Map(mk.map((k, n) => [k, mv[n].t]));
      dk.forEach((k, n) => (out[k] = { t: times.get(k) || 1, data: dv[n] }));
      return out;
    },
    /* take over entries that are newer than what is here; force takes them all */
    load: async (entries, force) => {
      const touched = new Set();
      await write(['docs', 'times'], tx => {
        const docs = tx.objectStore('docs'),
          times = tx.objectStore('times');
        for (const [path, e] of Object.entries(entries)) {
          const old = times.get(path);
          old.onsuccess = () => {
            if (!force && (old.result?.t || 0) >= e.t) return;
            e.gone ? docs.delete(path) : docs.put(e.data, path);
            times.put(e.gone ? { t: e.t, gone: true } : { t: e.t }, path);
            touched.add(path.split('/')[0]);
          };
        }
      });
      touched.forEach(c => changed(c + '/'));
    },
  };

  const parts = {
    db: {
      doc: path => ({
        set: data => save(path, data),
        delete: () => save(path, null),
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
