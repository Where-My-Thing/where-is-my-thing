/* ---------- actions ---------- */
let assetsAsked = false;
const newDraft = o => {
  draft = {
    id: '',
    name: '',
    qty: 1,
    category: '',
    photos: [],
    rackId: null,
    roomId: null,
    row: null,
    col: null,
    spot: '',
    container: '',
    notes: '',
    expires: '',
    ...o,
    photos: [...(o.photos || [])],
    removed: [],
    added: [],
    busy: 0,
  };
};
const startForm = (o, edit) => {
  const same = draft && !draft.id && !edit && !Object.keys(o).length;
  if (!same) {
    if (draft && !draft.id) draft.added.forEach(x => doomed.add(x));
    newDraft(edit ? o : { ...o, id: '' });
  }
  go({ name: 'form' }, true);
  const r = draft.rackId && S.racks.get(draft.rackId);
  if (r) lookAt(r);
};
const cancelForm = () => {
  const d = draft;
  draft = null;
  d.added.forEach(x => doomed.add(x));
  sweep();
  go(d.id ? { name: 'item', id: d.id } : { name: 'find' });
};
const clean = d => ({
  name: String(d.name || '').trim(),
  qty: d.qty || 1,
  category: categoryKey(d.category),
  photos: d.photos,
  rackId: d.rackId || null,
  roomId: d.rackId ? null : d.roomId || null,
  row: d.rackId ? d.row || null : null,
  col: d.rackId ? d.col || null : null,
  spot: d.rackId || d.roomId ? d.spot || '' : '',
  container: String(d.container || '').trim(),
  notes: String(d.notes || '').trim(),
  expires: d.expires || '',
});
const afterSave = (d, again) => {
  d.removed.forEach(x => doomed.add(x));
  draft = null;
  if (again) {
    newDraft({ rackId: d.rackId, roomId: d.roomId, row: d.row, col: d.col, spot: d.spot, container: d.container, category: d.category });
    go({ name: 'form' }, true);
    panel.scrollTop = 0;
  }
};
const saveItem = again => {
  const d = draft;
  if (!String(d.name).trim() && !d.photos.length) {
    toast(tr('Add a name or a photo first'));
    $('i-name')?.focus();
    return;
  }
  const old = d.id && S.items.get(d.id),
    id = d.id || uid(),
    now = Date.now(),
    it = { ...(old || { createdAt: now }), ...clean(d), id, updatedAt: now };
  if (old) {
    const a = placeLine(old),
      b = placeLine(it);
    if (a !== b) it.log = [...(old.log || []), { t: now, from: a }].slice(-20);
  }
  commit([['items', id, it]], old ? tr('Saved') : tr('Added {name}', { name: it.name || tr('Photo') }));
  afterSave(d, again);
  if (!again) go({ name: 'item', id });
};
const savePhotos = () => {
  const d = draft,
    now = Date.now();
  commit(
    d.photos.map((p, n) => {
      const id = uid() + n;
      return ['items', id, { ...clean({ ...d, name: '' }), photos: [p], id, createdAt: now, updatedAt: now }];
    }),
    tr('Saved {photos}', { photos: plural(d.photos.length, 'photo') }),
  );
  afterSave(d, false);
  go({ name: 'find' });
};
const addRoom = () => {
  const [a, b, c] = bounds(),
    empty = ![...S.rooms.values()].some(r => r.floor === floor),
    id = uid(),
    n = S.rooms.size + 1;
  commit(
    [
      [
        'rooms',
        id,
        {
          id,
          name: tr('Room {n}', { n }),
          x: empty ? 0 : snap(c),
          z: empty ? 0 : snap(b),
          w: 3,
          d: 3,
          color: Object.keys(FLOORS)[n % 5],
          floor,
        },
      ],
    ],
    tr('Room added'),
  );
  go({ name: 'room', id });
  if (G) fit();
};
const addRack = kind => {
  const k = KINDS[kind],
    [a, b, c, d] = bounds(),
    m = [...S.rooms.values()].find(r => r.floor === floor && r.id === view.id) || [...S.rooms.values()].find(r => r.floor === floor),
    id = uid();
  const t = G ? ctl().target : null,
    near = t && roomAt(t.x, t.z, floor),
    x = near ? t.x : m ? m.x + m.w / 2 : (a + c) / 2,
    z = near ? t.z : m ? m.z + m.d / 2 : (b + d) / 2;
  commit(
    [
      [
        'racks',
        id,
        wallSnap({
          id,
          kind,
          code: k.rows && !k.only ? nextCode() : '',
          name: tr(k.name),
          x: snap(x),
          z: snap(z),
          w: k.w,
          d: k.d,
          h: k.h,
          rows: k.rows,
          cols: k.cols,
          rot: 0,
          color: tr('oak'),
          floor,
        }),
      ],
    ],
    tr('{name} added. Drag it into place', { name: tr(k.name) }),
  );
  go({ name: 'rackedit', id });
};

const shrink = async file => {
  // phone photos are large: 1280 px is plenty to recognise a thing
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)),
      c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('no image'))), 'image/jpeg', 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
};
const addPhotos = async files => {
  const d = draft;
  if (!d || !assets) return;
  files = [...files].slice(0, 30);
  d.busy += files.length;
  d.found = null;
  if (view.name === 'form') render();
  for (const f of files) {
    let msg = '';
    try {
      const b = await shrink(f);
      let a;
      try {
        a = await assets.upload(b);
      } catch (e) {
        if (e?.code !== 'store_unavailable') throw e;
        await new Promise(r => setTimeout(r, 1200));
        a = await assets.upload(b);
      }
      blobs.set(a.id, { blob: b, url: URL.createObjectURL(b) });
      if (draft === d) {
        d.photos.push(a.id);
        d.added.push(a.id);
      } else assets.delete(a.id).catch(() => {});
    } catch (e) {
      msg = tr('This photo could not be saved');
    }
    d.busy--;
    if (msg) toast(msg);
    if (draft === d && view.name === 'form') render();
  }
};
for (const id of ['cam', 'pick'])
  $(id).addEventListener('change', e => {
    addPhotos(e.target.files);
    e.target.value = '';
  });

const saveFile = async (filename, data) => {
  try {
    await downloads.save({ filename, data });
  } catch (e) {
    if (e?.code !== 'cancelled' && e?.code !== 'declined') toast(tr('The file was not saved'));
  }
};
const exportCsv = () => {
  const c = v => {
    v = String(v ?? '');
    if (/^[=+\-@]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  };
  const rows = [
    [
      tr('Name'),
      tr('Quantity'),
      tr('Category'),
      tr('Room'),
      tr('Rack'),
      tr('Row'),
      tr('Column'),
      tr('Location'),
      tr('Notes'),
      tr('Expires'),
      tr('Updated'),
    ],
    ...[...S.items.values()].map(i => {
      const p = place(i),
        r = S.racks.get(i.rackId);
      return [
        i.name,
        i.qty,
        categoryName(i.category),
        p?.room,
        r ? rackName(r) : '',
        i.row,
        i.col,
        placeLine(i),
        i.notes,
        i.expires,
        i.updatedAt ? dateText(i.updatedAt) : '',
      ];
    }),
  ];
  saveFile('where-is-my-thing.csv', new Blob(['\ufeff' + rows.map(r => r.map(c).join(',')).join('\r\n')], { type: 'text/csv' }));
};
const toText = b =>
  new Promise((ok, no) => {
    const f = new FileReader();
    f.onload = () => ok(f.result);
    f.onerror = no;
    f.readAsDataURL(b);
  });
const exportJson = async () => {
  // rooms, racks, items and the photos themselves
  const out = Object.fromEntries(
    ['home', 'rooms', 'racks', 'items'].map(c => [c, [...S[c].values()].map(o => (c === 'home' ? { ...o, id: 'main' } : o))]),
  );
  out.photos = {};
  for (const id of usedPhotos())
    try {
      out.photos[id] = await toText(blobs.get(id)?.blob || (await (await fetch(blobUrl(id))).blob()));
    } catch (e) {}
  await saveFile('where-is-my-thing-backup.json', new Blob([JSON.stringify(out)], { type: 'application/json' }));
  remember.set('backup', Date.now());
};
const restore = async file => {
  let d;
  try {
    d = JSON.parse(await file.text());
  } catch (e) {
    d = null;
  }
  const list = c => (Array.isArray(d?.[c]) ? d[c].filter(o => o && typeof o === 'object' && /^[\w-]{1,80}$/.test(o.id)) : []);
  const N = (o, k, a, b, x) => clamp(num(o[k], x), a, b);
  const rooms = list('rooms').map(o => ({
    ...o,
    x: N(o, 'x', -200, 200, 0),
    z: N(o, 'z', -200, 200, 0),
    w: N(o, 'w', 1, 20, 3),
    d: N(o, 'd', 1, 20, 3),
  }));
  const racks = list('racks')
    .filter(o => KINDS[o.kind])
    .map(o => ({
      ...o,
      x: N(o, 'x', -200, 200, 0),
      z: N(o, 'z', -200, 200, 0),
      w: N(o, 'w', 0.1, 6, 1),
      d: N(o, 'd', 0.05, 4, 0.4),
      h: N(o, 'h', 0.1, 3, 1),
      rows: Math.round(N(o, 'rows', 0, 12, 1)),
      cols: Math.round(N(o, 'cols', 0, 12, 1)),
    }));
  if (!rooms.length && !racks.length) {
    toast(tr('This is not a backup from this app'));
    return;
  }
  const map = {};
  for (const [id, t] of Object.entries(d.photos || {})) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(t);
    if (!m || !assets) continue;
    try {
      const b = new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] });
      map[id] = (await assets.upload(b)).id;
    } catch (e) {}
  }
  const items = list('items').map(o => ({ ...o, photos: (Array.isArray(o.photos) ? o.photos : []).map(x => map[x]).filter(Boolean) }));
  const ops = [];
  for (const [c, l] of [
    ['rooms', rooms],
    ['racks', racks],
    ['items', items],
  ]) {
    const keep = new Set(l.map(o => o.id));
    for (const id of S[c].keys()) if (!keep.has(id)) ops.push([c, id, null]);
    for (const o of l) ops.push([c, o.id, o]);
  }
  const fl = list('home')[0]?.floors;
  ops.push([
    'home',
    'main',
    {
      floors:
        Array.isArray(fl) && fl.length
          ? fl.filter(f => f && f.id).map(f => ({ id: String(f.id), name: String(f.name || tr('Floor')) }))
          : [{ id: 'f1', name: tr('Ground floor') }],
    },
  ]);
  choosing = false;
  guide = null;
  commit(ops, tr('Backup restored'), false);
  go({ name: 'plan' });
  if (G) fit();
};
$('restore').addEventListener('change', e => {
  if (e.target.files[0]) restore(e.target.files[0]);
  e.target.value = '';
});
